import { EntryProps, MessagesProps } from '@/i18n/locale';

export type FileName = 'en' | 'es' | 'mosaic';
export type Path = (string | number)[];
export type Value = string | string[] | boolean | null | object;

// Every edit is a list of these. A "set" without a value removes the field.
export type Op =
	| { op: 'set'; file: FileName; path: Path; value?: Value }
	| { op: 'insert'; file: FileName; path: Path; index: number; value: Value }
	| { op: 'remove'; file: FileName; path: Path; index: number }
	| { op: 'move'; file: FileName; path: Path; index: number; to: number };

export interface Content {
	en: MessagesProps;
	es: MessagesProps;
	mosaic: EntryProps[];
}

export const languages = ['en', 'es'] as const;

const sections = ['home', 'projectsPage', 'contactPage', 'mosaicPage', 'projects', 'certifications'];

const walk = (root: any, path: Path) => path.reduce((node, key) => {
	if (node === null || typeof node !== 'object' || !Object.hasOwn(node, key)) throw new Error(`Nothing at ${path.join('.')}`);
	return node[key];
}, root);

export const applyOps = (content: Content, ops: Op[]): Content => {
	const next = structuredClone(content);

	for (const op of ops) {
		if (!Object.hasOwn(next, op.file) || !Array.isArray(op.path)) throw new Error('Unknown file');
		if (op.file !== 'mosaic' && !sections.includes(String(op.path[0]))) throw new Error(`${op.path[0]} can't be edited`);
		if (op.path.some((key) => key === '__proto__' || key === 'constructor')) throw new Error('Unknown path');

		if (op.op === 'set') {
			const parent = walk(next[op.file], op.path.slice(0, -1));
			const key = op.path[op.path.length - 1];
			if (Array.isArray(parent) && !(Number(key) < parent.length)) throw new Error(`Nothing at ${op.path.join('.')}`);
			if (op.value === undefined) delete parent[key];
			else parent[key] = op.value;
			continue;
		}

		const list = walk(next[op.file], op.path);
		if (!Array.isArray(list)) throw new Error(`${op.path.join('.')} is not a list`);
		if (op.op === 'insert') list.splice(op.index, 0, op.value);
		else if (op.index < list.length) {
			const [item] = list.splice(op.index, 1);
			if (op.op === 'move') list.splice(op.to, 0, item);
		}
	}

	return next;
};
