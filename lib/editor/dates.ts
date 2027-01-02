import { Content } from '@/lib/editor/ops';

// What each page shows to Google, which only sees the site in English
const getPages = ({ en, mosaic }: Content): Record<string, unknown> => {
	const published = mosaic.filter(({ date }) => date);
	return {
		'/': en.home,
		'/projects': [en.projectsPage, en.projects.filter(({ featured }) => featured)],
		'/archive': [en.projectsPage, en.projects],
		'/contact': en.contactPage,
		'/mosaic': [en.mosaicPage, published.map(({ date, link, image, en: { title, line } }) => [date, link, image, title, line])],
		'/certifications': en.certifications,
		...Object.fromEntries(published.filter(({ link }) => !link).map(({ slug, date, image, en: text }) => [`/mosaic/${slug}`, [date, image, text]])),
	};
};

// The day each page last changed, for the sitemap. Pages that look the same as on the site keep theirs.
export const getDates = (dates: Record<string, string>, live: Content, current: Content, today: string) => {
	const before = getPages(live);
	return Object.fromEntries(Object.entries(getPages(current)).map(([page, now]) => {
		const isSame = JSON.stringify(now) === JSON.stringify(before[page]);
		return [page, isSame && dates[page] ? dates[page] : today];
	}));
};
