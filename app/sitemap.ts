import type { MetadataRoute } from 'next';

const siteUrl = 'https://dejesusbg.netlify.app';

// Bump only when a page's content actually changes, so Google keeps trusting it.
const lastModified = new Date('2026-12-16');

export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{ url: siteUrl, lastModified, changeFrequency: 'monthly', priority: 1 },
		{ url: `${siteUrl}/archive`, lastModified, changeFrequency: 'monthly', priority: 0.7 },
		{ url: `${siteUrl}/certifications`, lastModified, changeFrequency: 'monthly', priority: 0.6 },
	];
}
