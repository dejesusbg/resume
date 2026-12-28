// npm run edit: opens the site with the editor on, starting it first if it isn't running yet.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const cache = path.join(root, 'node_modules/.cache/portfolio-editor');
const file = path.join(cache, 'key');

let key;
try {
	key = readFileSync(file, 'utf8');
} catch {
	key = randomUUID();
	mkdirSync(cache, { recursive: true });
	writeFileSync(file, key, { mode: 0o600 });
}

const site = spawn('npx', ['next', 'dev', '--turbopack', '-H', 'localhost'], { cwd: root, stdio: ['inherit', 'pipe', 'pipe'] });
let output = '';
let opened = false;

const read = (chunk) => {
	output += chunk;
	const running = output.includes('already running');
	if (!running) process.stdout.write(chunk);
	const url = output.match(/Local:\s+(http:\/\/\S+)/g)?.at(-1).split(/\s+/)[1];
	if (opened || !url || !(running || output.includes('Ready'))) return;
	opened = true;
	console.log(`\nopening the editor at ${url}\n`);
	spawn('open', [`${url}/#edit=${key}`]);
};

site.stdout.on('data', read);
site.stderr.on('data', read);
site.on('exit', (code) => process.exit(opened ? 0 : code ?? 1));
