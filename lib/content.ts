import entries from '@/content/mosaic.json';
import { EntryProps, EntryTextProps } from '@/i18n/locale';

// Projects and certifications save their month, "12/26". Mosaic saves the day too, "12/28/26".
const toParts = (date: string) => {
	const parts = date.split('/');
	return { month: parts[0].padStart(2, '0'), day: parts.length > 2 ? parts[1].padStart(2, '0') : null, year: parts[parts.length - 1] };
};

const toTime = (date: string) => {
	const { month, day, year } = toParts(date);
	return Date.UTC(2000 + Number(year), Number(month) - 1, Number(day ?? 1));
};

export const toYear = (date: string) => `20${toParts(date).year}`;

// "12/28/26" -> "dec 28, 2026" or "28 dic 2026"
export const toDay = (date: string, locale: string) =>
	new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(toTime(date));

// "12/28/26" -> "2026-12-28" and "12/26" -> "2026-12", the formats <time> expects
export const toDateTime = (date: string) => {
	const { month, day } = toParts(date);
	return [toYear(date), month, day].filter(Boolean).join('-');
};

// Remembers where each item is in the content files
export const withIndex = <T>(items: T[]) => items.map((item, index) => ({ ...item, index }));

export const sortByDate = <T extends { date: string }>(items: T[]) =>
	[...items].sort((a, b) => toTime(b.date) - toTime(a.date));

// Drafts have no date yet. They only show up while developing, before everything else.
export const orderEntries = (all: EntryProps[]): EntryProps[] => {
	const published = all.filter((entry): entry is EntryProps & { date: string } => entry.date !== null);
	const drafts = process.env.NODE_ENV === 'development' ? all.filter((entry) => entry.date === null) : [];
	return [...drafts, ...sortByDate(published)];
};

export const getEntries = () => orderEntries(entries as EntryProps[]);

// Only the words, without links or the signs Markdown uses
export const toPlain = (text: string) => text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\\(.)/g, '$1');

// What isn't translated yet shows in English. The line and the article always do.
export const getEntryText = (entry: EntryProps, locale: string): EntryTextProps => {
	const text = entry[locale as 'en' | 'es'];
	return { title: text.title || entry.en.title, category: text.category || entry.en.category, line: entry.en.line, body: entry.en.body };
};
