'use client';
import { Content, applyOps, languages, Op, Path, Value } from '@/lib/editor/ops';
import type { EditorState } from '@/lib/editor/server';
import { useSyncExternalStore } from 'react';

// Words that are linked, or about to be
export interface LinkTarget {
	text: string;
	href: string;
	icon: boolean;
	apply: (href: string) => void;
	setIcon: (on: boolean) => void;
}

export interface ArticleTools {
	add: (type: 'h2' | 'quote' | 'li' | 'img', src?: string) => void;
}

interface Store extends Partial<EditorState> {
	canEdit: boolean;
	on: boolean;
	selected: string | null;
	view: 'edit' | 'publish';
	saving: boolean;
	error: string | null;
	link: LinkTarget | null;
	article: ArticleTools | null;
}

const initial: Store = { canEdit: false, on: false, selected: null, view: 'edit', saving: false, error: null, link: null, article: null };
const listeners = new Set<() => void>();
let state = initial;

export const update = (changes: Partial<Store>) => {
	state = { ...state, ...changes };
	listeners.forEach((listener) => listener());
};

export const useEditor = () => useSyncExternalStore(
	(listener) => {
		listeners.add(listener);
		return () => listeners.delete(listener);
	},
	() => state,
	() => initial,
);

const KEY = 'editor-key';
const ON = 'editor-on';

// Desktop only: wide enough for the page and the panel side by side
const DESKTOP = '(min-width: 1100px)';

// Turns the editor on or off to match the screen and what was chosen last
const sync = () => {
	const canEdit = window.matchMedia(DESKTOP).matches && !!localStorage.getItem(KEY);
	const on = canEdit && localStorage.getItem(ON) === 'true';
	if (canEdit === state.canEdit && on === state.on) return;
	update({ canEdit, on, selected: null, view: 'edit' });
	if (on) void request('GET');
};

export const watchScreen = () => {
	const screen = window.matchMedia(DESKTOP);
	screen.addEventListener('change', sync);
	return () => screen.removeEventListener('change', sync);
};

export const setOn = (on: boolean) => {
	localStorage.setItem(ON, String(on));
	sync();
};

// "npm run edit" opens the site with #edit=key
export const start = () => {
	const key = window.location.hash.match(/^#edit=(.+)$/)?.[1];
	if (key) {
		localStorage.setItem(KEY, key);
		localStorage.setItem(ON, 'true');
		// Next takes over the address once the page has started
		setTimeout(() => window.history.replaceState(null, '', window.location.pathname));
	}
	sync();
};

let refreshPage = () => { };
export const onSaved = (refresh: () => void) => { refreshPage = refresh; };

const send = async (method: string, body?: BodyInit, keepalive = false) => {
	const response = await fetch('/api/edit', { method, body, keepalive, headers: { 'x-editor-key': localStorage.getItem(KEY) ?? '' } });
	const data = await response.json();
	if (!response.ok) throw new Error(data.error);
	return data;
};

const request = async (method: string, body?: BodyInit) => {
	try {
		const data = (await send(method, body)) as EditorState;
		// Newer typing that isn't saved yet stays on screen
		update({ ...data, content: pending.length ? state.content : data.content, saving: pending.length > 0, error: null });
		refreshPage();
		return true;
	} catch (error) {
		update({ saving: false, error: error instanceof Error ? error.message : String(error) });
		return false;
	}
};

let pending: Op[] = [];
let timer: ReturnType<typeof setTimeout>;
let sending: Promise<unknown> = Promise.resolve();

const flush = () => {
	clearTimeout(timer);
	const result = sending.then(async () => {
		if (!pending.length) return true;
		const ops = pending;
		pending = [];
		const saved = await request('POST', JSON.stringify({ ops }));
		// Kept, so the next save tries again
		if (!saved) pending = [...ops, ...pending];
		return saved;
	});
	sending = result;
	return result;
};

const isSame = (a: Op, b: Op) => a.op === 'set' && b.op === 'set' && a.file === b.file && a.path.join() === b.path.join();

// Typing waits for a short pause. Everything else is saved right away.
export const save = (ops: Op[], now = false) => {
	if (!state.content) return Promise.resolve(false);
	const typing = [...pending, ...ops].every(({ op }) => op === 'set');
	pending = [...(typing ? pending.filter((old) => !ops.some((op) => isSame(op, old))) : pending), ...ops];
	update({ content: applyOps(state.content, ops), saving: true });
	clearTimeout(timer);
	if (now || !typing) return flush();
	timer = setTimeout(flush, 400);
	return Promise.resolve(true);
};

export const set = (file: 'en' | 'es' | 'mosaic' | 'both', path: Path, value?: Value, now?: boolean) =>
	save((file === 'both' ? (['en', 'es'] as const) : [file]).map((name) => ({ op: 'set', file: name, path, value })), now);

// A title in mosaic is the same in both languages
export const setMosaicTitle = (position: number, title: string) =>
	save(languages.map((language) => ({ op: 'set', file: 'mosaic', path: [position, language, 'title'], value: title })));

// The content may have changed in another tab or by hand
export const reload = () => {
	if (state.on && !pending.length) void request('GET');
};

export const saveBeforeLeaving = () => {
	if (!pending.length) return;
	void send('POST', JSON.stringify({ ops: pending }), true).catch(() => { });
	pending = [];
};

export const publish = async () => {
	update({ saving: true, error: null });
	await flush();
	return request('POST', JSON.stringify({ ops: 'publish' }));
};

// Fits the picture inside (or, for icons, crops it to) a size, as WebP
export const upload = async (file: File, { width, square = false }: { width: number; square?: boolean }) => {
	try {
		const image = await createImageBitmap(file);
		const side = Math.min(image.width, image.height);
		const [sourceWidth, sourceHeight] = square ? [side, side] : [image.width, image.height];
		const scale = Math.min(1, width / sourceWidth);
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(sourceWidth * scale);
		canvas.height = Math.round(sourceHeight * scale);
		canvas.getContext('2d')!.drawImage(image, (image.width - sourceWidth) / 2, (image.height - sourceHeight) / 2, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
		const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
		if (!blob) throw new Error("that image couldn't be read");
		update({ error: null });
		return ((await send('PUT', blob)) as { src: string }).src;
	} catch (error) {
		update({ error: error instanceof Error ? error.message : String(error) });
		return null;
	}
};

export type { Content };
