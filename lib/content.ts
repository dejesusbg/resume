import entries from '@/content/mosaic.json';
import { EntryProps, EntryTextProps } from '@/i18n/locale';

const toTime = (date: string) => {
	const [month, year] = date.split('/');
	return Date.UTC(2000 + Number(year), Number(month) - 1);
};

export const toYear = (date: string) => `20${date.split('/')[1]}`;

// "12/26" -> "2026-12", the format <time> expects
export const toDateTime = (date: string) => `${toYear(date)}-${date.split('/')[0].padStart(2, '0')}`;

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

// What isn't translated yet shows in English
export const getEntryText = (entry: EntryProps, locale: string): EntryTextProps => {
	const text = entry[locale as 'en' | 'es'];
	return { title: text.title || entry.en.title, line: text.line || entry.en.line, body: text.body || entry.en.body };
};
