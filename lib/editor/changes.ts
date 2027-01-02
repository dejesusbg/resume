import { CertificationProps, EntryProps, ProjectProps } from '@/i18n/locale';
import { toPlain } from '@/lib/content';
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
	'projectsPage.body': 'my projects, intro',
	'mosaicPage.body': 'mosaic, intro',
	stat: 'highlight',
	imageSrc: 'icon',
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const describe = (value: unknown, other?: unknown): string => {
	if (Array.isArray(value)) return value.join(', ') || 'nothing';
	if (typeof value !== 'string' || !value) return 'nothing';
	if (typeof other !== 'string' || toPlain(value) !== toPlain(other)) return toPlain(value);
	// When only a link changed, show its address, and just the paragraph it's in
	const paragraphs = other.split('\n\n');
	return value.split('\n\n').filter((paragraph) => !paragraphs.includes(paragraph)).join('\n\n');
};

interface Paragraph {
	en: string;
	es: string;
}

// Where each paragraph was before, or -1 if it is new
const findOrigins = (before: Paragraph[], now: Paragraph[]) => {
	const origins = now.map(() => -1);
	const match = (isSame: (fresh: Paragraph, old: Paragraph, index: number, position: number) => boolean) => now.forEach((fresh, index) => {
		if (origins[index] < 0) origins[index] = before.findIndex((old, position) => !origins.includes(position) && isSame(fresh, old, index, position));
	});

	match((fresh, old) => fresh.en === old.en && fresh.es === old.es);
	match((fresh, old) => (!!fresh.en && fresh.en === old.en) || (!!fresh.es && fresh.es === old.es));
	// Rewritten in both languages, but still next to the same paragraph
	match((_, __, index, position) => (index ? origins[index - 1] >= 0 && origins[index - 1] === position - 1 : position === 0));
	match((_, __, index, position) => (index < now.length - 1 ? origins[index + 1] === position + 1 : position === before.length - 1));
	return origins;
};

// The most paragraphs that are still in the same order. The rest are the ones that moved.
const findKept = (origins: number[]) => {
	const runs: number[][] = [[]];
	for (const origin of origins) {
		if (origin < 0) continue;
		const longest = runs.filter((run) => !run.length || run[run.length - 1] < origin).reduce((a, b) => (b.length > a.length ? b : a));
		runs.push([...longest, origin]);
	}
	return runs.reduce((a, b) => (b.length > a.length ? b : a));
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
	for (const section of ['home', 'projectsPage', 'mosaicPage'] as const) {
		for (const key of Object.keys(current.en[section])) {
			if (key === 'paragraphs') continue;
			const read = (content: Content, language: 'en' | 'es') => (content[language][section] as Record<string, unknown>)[key];
			compareBoth(names[`${section}.${key}`] ?? `${section.replace('Page', '')}, ${key}`, (language) => ({ file: language, path: [section, key] }), (_, language) => [read(live, language), read(current, language)]);
		}
	}

	// Home paragraphs, which can also be added, moved and deleted
	const pairs = (content: Content): Paragraph[] => content.en.home.paragraphs.map((en, index) => ({ en, es: content.es.home.paragraphs[index] ?? '' }));
	const path = ['home', 'paragraphs'];
	const before = pairs(live);
	const now = pairs(current);
	const origins = findOrigins(before, now);
	const kept = findKept(origins);
	// Right after the closest paragraph that came before it and is still in its place
	const getPlace = (origin: number) => origins.indexOf(Math.max(...kept.filter((other) => other < origin))) + 1;

	now.forEach((fresh, index) => {
		const origin = origins[index];
		const old = before[origin];
		if (!old) {
			list.push({ title: 'new paragraph on home', now: describe(fresh.en || fresh.es), before: NOT_YET, undo: languages.map((file) => ({ op: 'remove', file, path, index })) });
			if (!fresh.es) untranslated.push('the new paragraph');
			return;
		}
		if (!kept.includes(origin)) {
			const place = getPlace(origin);
			list.push({
				title: 'moved paragraph on home',
				now: describe(fresh.en || fresh.es),
				before: `it was paragraph ${origin + 1}, now it's ${index + 1}.`,
				undo: languages.map((file) => ({ op: 'move', file, path, index, to: place > index ? place - 1 : place })),
			});
		}
		compareBoth(`home, paragraph ${index + 1}`, (language) => ({ file: language, path: [...path, index] }), (_, language) => [old[language], fresh[language]]);
	});
	before.forEach((old, origin) => {
		if (origins.includes(origin)) return;
		list.push({ title: 'deleted paragraph on home', now: describe(old.en), before: STILL, undo: languages.map((file) => ({ op: 'insert', file, path, index: getPlace(origin), value: old[file] })) });
	});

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
		const title = entry.en.title;

		if (!entry.date) {
			if (old?.date) list.push({ title: 'taken off mosaic', now: title, before: STILL, undo: [{ op: 'set', file: 'mosaic', path: [index, 'date'], value: old.date }] });
			else if (!same(old, entry)) drafts++;
			return;
		}
		if (!old?.date) {
			list.push({ title: 'new in mosaic', now: title, before: NOT_YET, undo: [{ op: 'set', file: 'mosaic', path: [index, 'date'], value: null }] });
			if (entry.en.category && !entry.es.category) untranslated.push(title);
			return;
		}
		for (const key of ['link', 'image'] as const) compare(`${title}, ${key}`, 'mosaic', [index, key], old[key], entry[key]);
		if (!same(old.en.title, entry.en.title)) {
			list.push({
				title: `${title}, title`,
				now: title,
				before: `before: ${old.en.title}`,
				undo: languages.map((language) => ({ op: 'set', file: 'mosaic', path: [index, language, 'title'], value: old[language].title })),
			});
		}
		compareBoth(`${title}, category`, (language) => ({ file: 'mosaic', path: [index, language, 'category'] }), (_, language) => [old[language].category, entry[language].category]);
		compare(`${title}, one line`, 'mosaic', [index, 'en', 'line'], old.en.line, entry.en.line);
		compare(`${title}, text`, 'mosaic', [index, 'en', 'body'], old.en.body, entry.en.body);
	});
	live.mosaic.forEach((old: EntryProps, index) => {
		if (!old.date || current.mosaic.some(({ slug }) => slug === old.slug)) return;
		list.push({ title: 'deleted from mosaic', now: old.en.title, before: STILL, undo: [{ op: 'insert', file: 'mosaic', path: [], index, value: old }] });
	});

	return { list, untranslated, drafts };
};
