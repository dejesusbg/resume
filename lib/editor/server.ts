import { Changes, getChanges } from '@/lib/editor/changes';
import { getDates } from '@/lib/editor/dates';
import { applyOps, Content, FileName, Op } from '@/lib/editor/ops';
import { getSite } from '@/lib/sites';
import { execFile } from 'node:child_process';
import { createHash, timingSafeEqual } from 'node:crypto';
import { access, mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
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
// When each page last changed, for the sitemap
const datesFile = 'content/updated.json';
// The icon of each site that shows one
const iconsFile = 'content/icons.json';
const isPicture = (file: string) => /\.(webp|png|jpe?g|gif|svg|avif)$/i.test(file);

const run = async (command: string, ...args: string[]) => (await promisify(execFile)(command, args, { cwd: root, maxBuffer: 1 << 26 })).stdout;
const git = (...args: string[]) => run('git', ...args);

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

// The browser already resized the pictures and turned them into one of these. Icons are always PNG.
const signatures = { webp: 'RIFF', png: '\x89PNG' };

const getExtension = (data: Uint8Array) => {
	const start = Buffer.from(data.subarray(0, 4)).toString('latin1');
	return Object.entries(signatures).find(([, signature]) => signature === start)?.[0];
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

const readIcons = async (): Promise<Record<string, string>> => JSON.parse(await readFile(path.join(root, iconsFile), 'utf8'));

export interface EditorState {
	content: Content;
	icons: Record<string, string>;
	changes: Changes;
	// Why publishing isn't possible, if it isn't
	blocked: string | null;
	// Commits that were never pushed and would go out too
	waiting: number;
}

const countCommits = async (range: string) => Number(await git('rev-list', '--count', range).catch(() => 0));

const getState = async (content: Content): Promise<EditorState> => {
	const [live, icons, branch, waiting] = await Promise.all([readLive(content), readIcons(), git('branch', '--show-current'), countCommits(`${LIVE}..HEAD`)]);
	const isLiveBranch = branch.trim() === LIVE_BRANCH;
	return {
		content,
		icons,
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

// Every link in mosaic shows the icon of its site, and so do the links in a text that have it on
const getSites = (content: Content) => {
	const inTexts = [...JSON.stringify(content).matchAll(/\]\(([^)\s]+) \\"icon\\"\)/g)].map(([, href]) => href);
	const sites = [...content.mosaic.map(({ link }) => link), ...inTexts].map(getSite).filter((site): site is string => !!site);
	return [...new Set(sites)].sort();
};

const withoutIcon = new Set<string>();

// Asks Google for the icon once, and keeps it in the project
const findIcon = async (site: string) => {
	const src = `/icons/${site}.png`;
	if (await access(path.join(root, 'public', src)).then(() => true, () => false)) return src;
	if (withoutIcon.has(site)) return null;
	try {
		const response = await fetch(`https://www.google.com/s2/favicons?domain=${site}&sz=64`, { signal: AbortSignal.timeout(4000) });
		if (response.status === 404) withoutIcon.add(site);
		const data = new Uint8Array(await response.arrayBuffer());
		if (!response.ok || getExtension(data) !== 'png') return null;
		await replaceFile(`public${src}`, data);
		return src;
	} catch {
		// No internet, or too slow. The next save tries again.
		return null;
	}
};

const updateIcons = async (content: Content) => {
	const found = await Promise.all(getSites(content).map(async (site) => [site, await findIcon(site)] as const));
	const next = Object.fromEntries(found.filter(([, src]) => src));
	if (JSON.stringify(next) !== JSON.stringify(await readIcons())) await replaceFile(iconsFile, `${JSON.stringify(next, null, 2)}\n`);

	const directory = path.join(root, 'public/icons');
	const files = await readdir(directory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
		if (error.code === 'ENOENT') return [];
		throw error;
	});
	const used = new Set(Object.values(next));
	await Promise.all(files
		.filter((file) => file.isFile() && file.name.endsWith('.png') && !used.has(`/icons/${file.name}`))
		.map((file) => unlink(path.join(directory, file.name))));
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
	await updateIcons(next);
	return getState(next);
});

export const saveImage = async (data: Uint8Array) => {
	const extension = getExtension(data);
	if (!extension) throw new Error("that file isn't an image");
	const name = `${createHash('sha256').update(data).digest('hex').slice(0, 12)}.${extension}`;
	await inOrder(() => replaceFile(`${images}/${name}`, data));
	return `/images/${name}`;
};

const isMentioned = (name: string, ...where: string[]) => git('grep', '-I', '-q', '-F', '-e', name, '-e', encodeURI(name), ...where).then(() => true, ({ code }) => {
	// 1 means it looked and found nothing. Anything else means it couldn't look.
	if (code !== 1) throw new Error("the project couldn't be searched for unused pictures");
	return false;
});

// Pictures that were replaced, or only tried, go to the Mac's trash. One is used if any text or code here has its name,
// or if the code on the site still does because the change to it isn't finished.
const trashUnused = async () => {
	const pictures = (await readdir(path.join(root, 'public'), { recursive: true })).filter(isPicture);
	const used = await Promise.all(pictures.map(async (file) => {
		const name = path.basename(file);
		return await isMentioned(name, '--untracked') || await isMentioned(name, 'HEAD', '--', '.', ...[...Object.values(files), iconsFile].map((content) => `:!${content}`));
	}));
	const unused = pictures.filter((_, index) => !used[index]);
	if (unused.length) await run('trash', ...unused.map((file) => path.join(root, 'public', file)));
};

export const publish = () => inOrder(async () => {
	const content = await readCurrent();
	const { blocked, changes } = await getState(content);
	if (blocked) throw new Error(blocked);

	await git('fetch', 'origin', LIVE_BRANCH);
	if (await countCommits(`HEAD..${LIVE}`)) throw new Error('github has newer changes than this mac. bring those in first, then publish.');

	const dates = JSON.parse(await readFile(path.join(root, datesFile), 'utf8'));
	// "en-CA" writes dates like "2026-12-30"
	const nextDates = getDates(dates, await readLive(content), content, new Date().toLocaleDateString('en-CA'));
	if (JSON.stringify(nextDates) !== JSON.stringify(dates)) await replaceFile(datesFile, `${JSON.stringify(nextDates, null, 2)}\n`);

	// Something may have changed by hand since the last save
	await updateIcons(content);
	// Once this is live, no undo brings an old picture back
	await trashUnused();

	const text = JSON.stringify([content, await readIcons()]);
	const isInContent = (src: string) => text.includes(src) || text.includes(encodeURI(src));

	// Only content and its pictures. Anything else that is half done in the project stays out.
	const status = await git('status', '--porcelain', '-z', '--no-renames', '--untracked-files=all', '--', ...Object.values(files), datesFile, iconsFile, 'public');
	const changed = status.split('\0').filter(Boolean).map((line) => ({ file: line.slice(3), isGone: line.slice(0, 2).includes('D') }))
		.filter(({ file, isGone }) => !file.startsWith('public/') || (isPicture(file) && (isGone || isInContent(file.replace('public', '')))));
	const before = (await git('rev-parse', 'HEAD')).trim();
	try {
		if (changed.length) {
			const paths = changed.map(({ file }) => file);
			const titles = [...new Set(changes.list.map(({ title }) => title.split(',')[0]))].join(', ') || 'drafts';
			await git('add', '-A', '--', ...paths);
			await git('commit', '-m', `content: update ${titles}`.slice(0, 72), '--', ...paths);
		}
		await git('push', 'origin', `HEAD:${LIVE_BRANCH}`);
	} catch (error) {
		// The site still has the old pictures, so undoing needs them
		const gone = changed.filter(({ isGone }) => isGone).map(({ file }) => file);
		if (gone.length) await git('restore', `--source=${before}`, '--', ...gone);
		throw error;
	}
	return getState(content);
});
