import { CertificationProps, EntryProps, ProjectProps } from '@/i18n/locale';
import { Content, FileName, languages, Op, Path, Value } from '@/lib/editor/ops';

export interface Change {
	title: string;
	now: string;
	before: string;
	undo: Op[];
}

export interface Changes {
	list: Change[];
	// What changed in English only
	untranslated: string[];
	drafts: number;
}

const NOT_YET = "it isn't on the site yet.";
const STILL = "it's still on the site.";

const names: Record<string, string> = {
	'home.credits': 'home, credits',
	'home.contact': 'home, contact link',
	'home.cta': 'home, résumé link',
	'projectsPage.body': 'my projects, intro',
	'contactPage.body': 'contact, intro',
	'contactPage.postscript': 'contact, p.s.',
	'mosaicPage.body': 'mosaic, intro',
	stat: 'highlight',
	imageSrc: 'icon',
	line: 'one line',
	body: 'text',
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const plain = (text: string) => text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\\(.)/g, '$1');

const describe = (value: unknown, other?: unknown): string => {
	if (Array.isArray(value)) return value.join(', ') || 'nothing';
	if (typeof value !== 'string' || !value) return 'nothing';
	// When only a link's address changed, show the address
	return typeof other === 'string' && plain(value) === plain(other) ? value : plain(value);
};

export const getChanges = (live: Content, current: Content): Changes => {
	const list: Change[] = [];
	const untranslated: string[] = [];

	const compare = (title: string, file: FileName, path: Path, before: unknown, now: unknown) => {
		if (same(before, now)) return false;
		list.push({
			title: file === 'es' ? `${title}, español` : title,
			now: describe(now, before),
			before: `before: ${describe(before, now)}`,
			undo: [{ op: 'set', file, path, value: before as Value | undefined }],
		});
		return true;
	};

	// The same field in both languages
	const compareBoth = (title: string, getPath: (language: 'en' | 'es') => { file: FileName; path: Path }, get: (content: Content, language: 'en' | 'es') => [unknown, unknown]) => {
		const [english, spanish] = languages.map((language) => {
			const { file, path } = getPath(language);
			const [before, now] = get(current, language);
			const name = file === 'mosaic' && language === 'es' ? `${title}, español` : title;
			return compare(name, file, path, before, now);
		});
		if (english && !spanish) untranslated.push(title);
	};

	// Single texts
	for (const section of ['home', 'projectsPage', 'contactPage', 'mosaicPage'] as const) {
		for (const key of Object.keys(current.en[section])) {
			if (key === 'paragraphs') continue;
			const read = (content: Content, language: 'en' | 'es') => (content[language][section] as Record<string, unknown>)[key];
			compareBoth(names[`${section}.${key}`] ?? `${section.replace('Page', '')}, ${key}`, (language) => ({ file: language, path: [section, key] }), (_, language) => [read(live, language), read(current, language)]);
		}
	}

	// Home paragraphs, which can also be added and deleted
	const pairs = (content: Content) => content.en.home.paragraphs.map((en, index) => ({ en, es: content.es.home.paragraphs[index] ?? '' }));
	const before = pairs(live);
	const now = pairs(current);
	for (let i = 0, j = 0; i < before.length || j < now.length;) {
		const [old, fresh] = [before[i], now[j]];
		const sameLength = before.length - i === now.length - j;
		if (old && fresh && (sameLength || old.en === fresh.en || old.es === fresh.es)) {
			const index = j;
			compareBoth(`home, paragraph ${index + 1}`, (language) => ({ file: language, path: ['home', 'paragraphs', index] }), (_, language) => [old[language], fresh[language]]);
			i++;
			j++;
		} else if (now.length - j > before.length - i) {
			const index = j;
			list.push({ title: 'new paragraph on home', now: describe(fresh.en || fresh.es), before: NOT_YET, undo: languages.map((file) => ({ op: 'remove', file, path: ['home', 'paragraphs'], index })) });
			if (!fresh.es) untranslated.push('the new paragraph');
			j++;
		} else {
			const index = j;
			list.push({ title: 'deleted paragraph on home', now: describe(old.en), before: STILL, undo: languages.map((file) => ({ op: 'insert', file, path: ['home', 'paragraphs'], index, value: old[file] })) });
			i++;
		}
	}

	// Projects and certifications
	for (const [section, noun] of [['projects', 'project'], ['certifications', 'certification']] as const) {
		type Item = ProjectProps & CertificationProps;
		const items = (content: Content, language: 'en' | 'es') => content[language][section] as Item[];
		const matched = new Set<number>();

		items(current, 'en').forEach((item, index) => {
			const position = items(live, 'en').findIndex((old, i) => !matched.has(i) && (old.title === item.title || (!!old.link && old.link === item.link)));
			const title = item.title;

			if (position < 0) {
				list.push({ title: `new ${noun}`, now: title, before: NOT_YET, undo: languages.map((file) => ({ op: 'remove', file, path: [section], index })) });
				if (!items(current, 'es')[index]?.description) untranslated.push(`${title}, description`);
				return;
			}

			matched.add(position);
			const old = items(live, 'en')[position];
			for (const key of ['title', 'link', 'date', 'imageSrc', 'featured'] as const) {
				if (same(old[key], item[key])) continue;
				const show = (value: unknown) => (key === 'featured' ? (value ? 'featured' : 'in the archive') : describe(value));
				list.push({
					title: key === 'featured' ? title : `${title}, ${names[key] ?? key}`,
					now: show(item[key]),
					before: `before: ${show(old[key])}`,
					undo: languages.map((file) => ({ op: 'set', file, path: [section, index, key], value: items(live, file)[position][key] })),
				});
			}
			for (const key of ['description', 'stat', 'tags'] as const) {
				compareBoth(`${title}, ${names[key] ?? key}`, (language) => ({ file: language, path: [section, index, key] }), (_, language) => [items(live, language)[position][key], items(current, language)[index][key]]);
			}
		});

		items(live, 'en').forEach((old, index) => {
			if (matched.has(index)) return;
			list.push({ title: `deleted ${noun}`, now: old.title, before: STILL, undo: languages.map((file) => ({ op: 'insert', file, path: [section], index, value: items(live, file)[index] })) });
		});
	}

	// Mosaic. Drafts are not on the site, so they are only counted.
	let drafts = 0;
	current.mosaic.forEach((entry, index) => {
		const old = live.mosaic.find(({ slug }) => slug === entry.slug);
		const title = entry.en.title || entry.es.title;

		if (!entry.date) {
			if (old?.date) list.push({ title: 'taken off mosaic', now: title, before: STILL, undo: [{ op: 'set', file: 'mosaic', path: [index, 'date'], value: old.date }] });
			else if (!same(old, entry)) drafts++;
			return;
		}
		if (!old?.date) {
			list.push({ title: 'new in mosaic', now: title, before: NOT_YET, undo: [{ op: 'set', file: 'mosaic', path: [index, 'date'], value: null }] });
			if (!entry.es.title || !entry.es.line || (!entry.link && !entry.es.body)) untranslated.push(title);
			return;
		}
		for (const key of ['link', 'image'] as const) compare(`${title}, ${key}`, 'mosaic', [index, key], old[key], entry[key]);
		for (const key of ['title', 'line', 'body'] as const) {
			compareBoth(`${title}, ${names[key] ?? key}`, (language) => ({ file: 'mosaic', path: [index, language, key] }), (_, language) => [old[language][key], entry[language][key]]);
		}
	});
	live.mosaic.forEach((old: EntryProps, index) => {
		if (!old.date || current.mosaic.some(({ slug }) => slug === old.slug)) return;
		list.push({ title: 'deleted from mosaic', now: old.en.title, before: STILL, undo: [{ op: 'insert', file: 'mosaic', path: [], index, value: old }] });
	});

	return { list, untranslated, drafts };
};
