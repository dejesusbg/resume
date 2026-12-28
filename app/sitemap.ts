import { getEntries, toDateTime } from '@/lib/content';
import type { MetadataRoute } from 'next';

const siteUrl = 'https://dejesusbg.me';

// Bump only when a page's content actually changes, so Google keeps trusting it.
const lastModified = new Date('2026-12-27');

export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{ url: siteUrl, lastModified, changeFrequency: 'monthly', priority: 1 },
		{ url: `${siteUrl}/projects`, lastModified, changeFrequency: 'monthly', priority: 0.9 },
		{ url: `${siteUrl}/contact`, lastModified, changeFrequency: 'yearly', priority: 0.5 },
		{ url: `${siteUrl}/mosaic`, lastModified, changeFrequency: 'monthly', priority: 0.7 },
		...getEntries()
			.filter((entry) => entry.date && !entry.link)
			.map((entry) => ({ url: `${siteUrl}/mosaic/${entry.slug}`, lastModified: new Date(toDateTime(entry.date!)), priority: 0.6 })),
		{ url: `${siteUrl}/archive`, lastModified, changeFrequency: 'monthly', priority: 0.7 },
		{ url: `${siteUrl}/certifications`, lastModified, changeFrequency: 'monthly', priority: 0.6 },
	];
}
