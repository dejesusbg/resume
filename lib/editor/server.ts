import { Changes, getChanges } from '@/lib/editor/changes';
import { applyOps, Content, FileName, Op } from '@/lib/editor/ops';
import { execFile } from 'node:child_process';
import { createHash, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

// The branch Netlify puts on dejesusbg.me
const LIVE_BRANCH = 'main';
const LIVE = `origin/${LIVE_BRANCH}`;

const root = process.cwd();
const cache = path.join(root, 'node_modules/.cache/portfolio-editor');
const files: Record<FileName, string> = { en: 'messages/en.json', es: 'messages/es.json', mosaic: 'content/mosaic.json' };
const names = Object.keys(files) as FileName[];
const images = 'public/images';

const git = async (...args: string[]) => (await promisify(execFile)('git', args, { cwd: root, maxBuffer: 1 << 26 })).stdout;

// scripts/edit.mjs writes this key. Without it, the editor answers nobody.
export const isAllowed = async (key: string | null) => {
	const expected = await readFile(path.join(cache, 'key'), 'utf8').catch(() => '');
	const digest = (text: string) => createHash('sha256').update(text).digest();
	return !!expected && !!key && timingSafeEqual(digest(key), digest(expected));
};

const read = async (load: (file: string) => Promise<string>): Promise<Content> => {
	const [en, es, mosaic] = await Promise.all(names.map(async (name) => JSON.parse(await load(files[name]))));
	return { en, es, mosaic };
};

const readCurrent = () => read((file) => readFile(path.join(root, file), 'utf8'));

// Writes elsewhere first, so the site never reads half a file
const replaceFile = async (file: string, data: string | Uint8Array) => {
	const temporary = path.join(cache, `${path.basename(file)}.tmp`);
	await mkdir(cache, { recursive: true });
	await mkdir(path.dirname(path.join(root, file)), { recursive: true });
	await writeFile(temporary, data);
	await rename(temporary, path.join(root, file));
};

// What visitors see now. Until this version of the site is live there is nothing
// to compare with, so changes count from the first time the editor was opened.
const readLive = async (current: Content): Promise<Content> => {
	const live = await read((file) => git('show', `${LIVE}:${file}`)).catch(() => null);
	if (live?.en.home) return live;

	const start = path.join(cache, 'start.json');
	const saved = await readFile(start, 'utf8').catch(() => null);
	if (saved) return JSON.parse(saved);
	await mkdir(cache, { recursive: true });
	await writeFile(start, JSON.stringify(current));
	return current;
};

export interface EditorState {
	content: Content;
	changes: Changes;
	// Why publishing isn't possible, if it isn't
	blocked: string | null;
	// Commits that were never pushed and would go out too
	waiting: number;
}

const countCommits = async (range: string) => Number(await git('rev-list', '--count', range).catch(() => 0));

const getState = async (content: Content): Promise<EditorState> => {
	const [live, branch, waiting] = await Promise.all([readLive(content), git('branch', '--show-current'), countCommits(`${LIVE}..HEAD`)]);
	const isLiveBranch = branch.trim() === LIVE_BRANCH;
	return {
		content,
		changes: getChanges(live, content),
		blocked: isLiveBranch ? null : `publishing works once the new site is on ${LIVE_BRANCH}. until then, everything stays saved on your mac.`,
		waiting: isLiveBranch ? waiting : 0,
	};
};

// One thing at a time, so two saves never write over each other
let queue: Promise<unknown> = Promise.resolve();
const inOrder = <T>(task: () => Promise<T>): Promise<T> => {
	const result = queue.then(task);
	queue = result.catch(() => { });
	return result;
};

export const load = () => inOrder(async () => getState(await readCurrent()));

export const save = (ops: Op[]) => inOrder(async () => {
	const current = await readCurrent();
	const next = applyOps(current, ops);

	for (const name of names) {
		if (JSON.stringify(next[name]) === JSON.stringify(current[name])) continue;
		const text = await readFile(path.join(root, files[name]), 'utf8');
		const indent = text.match(/^ +/m)?.[0].length ?? 2;
		await replaceFile(files[name], JSON.stringify(next[name], null, indent) + (text.endsWith('\n') ? '\n' : ''));
	}
	return getState(next);
});

// The browser already resized the picture and turned it into one of these
const signatures = { webp: 'RIFF', png: '\x89PNG' };

export const saveImage = async (data: Uint8Array) => {
	const start = Buffer.from(data.subarray(0, 4)).toString('latin1');
	const extension = Object.entries(signatures).find(([, signature]) => signature === start)?.[0];
	if (!extension) throw new Error("that file isn't an image");
	const name = `${createHash('sha256').update(data).digest('hex').slice(0, 12)}.${extension}`;
	await inOrder(() => replaceFile(`${images}/${name}`, data));
	return `/images/${name}`;
};

export const publish = () => inOrder(async () => {
	const content = await readCurrent();
	const { blocked, changes } = await getState(content);
	if (blocked) throw new Error(blocked);

	await git('fetch', 'origin', LIVE_BRANCH);
	if (await countCommits(`HEAD..${LIVE}`)) throw new Error('github has newer changes than this mac. bring those in first, then publish.');

	// Only content. Anything else that is half done in the project stays out.
	const status = await git('status', '--porcelain', '-z', '--no-renames', '--untracked-files=all', '--', ...Object.values(files), images);
	// Pictures that were tried and then replaced are not used anywhere, so they stay on this mac
	const text = JSON.stringify(content);
	const changed = status.split('\0').filter(Boolean).map((line) => line.slice(3))
		.filter((file) => !file.startsWith(images) || text.includes(file.replace('public', '')));
	if (changed.length) {
		const titles = [...new Set(changes.list.map(({ title }) => title.split(',')[0]))].join(', ') || 'drafts';
		await git('add', '-A', '--', ...changed);
		await git('commit', '-m', `content: update ${titles}`.slice(0, 72), '--', ...changed);
	}
	await git('push', 'origin', `HEAD:${LIVE_BRANCH}`);
	return getState(content);
});
