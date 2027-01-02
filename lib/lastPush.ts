const date = new Date(process.env.LAST_PUSH ?? Date.now());
const suffixes: Record<string, string> = { one: 'st', two: 'nd', few: 'rd', other: 'th' };

// "january 2nd" or "2 de enero"
export const getLastPush = (locale: string) => {
	const text = date.toLocaleDateString(locale, { timeZone: 'America/Bogota', month: 'long', day: 'numeric' });
	return locale === 'en' ? text.replace(/\d+/, (day) => day + suffixes[new Intl.PluralRules('en', { type: 'ordinal' }).select(Number(day))]) : text;
};
