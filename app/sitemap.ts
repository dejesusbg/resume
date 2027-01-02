import updated from '@/content/updated.json';
import { getEntries } from '@/lib/content';
import type { MetadataRoute } from 'next';

const siteUrl = 'https://dejesusbg.me';

// The day each page last changed. Publishing from the editor keeps these right.
// After changing a page's text any other way, bump its date by hand, so Google keeps trusting them.
const getPage = (page: string) => ({
	url: page === '/' ? siteUrl : `${siteUrl}${page}`,
	lastModified: (updated as Record<string, string>)[page],
});

export default function sitemap(): MetadataRoute.Sitemap {
	const articles = getEntries().filter((entry) => entry.date && !entry.link);

	return [
		{ ...getPage('/'), changeFrequency: 'monthly', priority: 1 },
		{ ...getPage('/projects'), changeFrequency: 'monthly', priority: 0.9 },
		{ ...getPage('/contact'), changeFrequency: 'yearly', priority: 0.5 },
		{ ...getPage('/mosaic'), changeFrequency: 'monthly', priority: 0.7 },
		...articles.map(({ slug }) => ({ ...getPage(`/mosaic/${slug}`), priority: 0.6 })),
		{ ...getPage('/archive'), changeFrequency: 'monthly', priority: 0.7 },
		{ ...getPage('/certifications'), changeFrequency: 'monthly', priority: 0.6 },
	];
}
