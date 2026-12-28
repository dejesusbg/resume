import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

interface PageMetadata {
	path: string;
	title: string;
	description: string;
	/** What shared links show when it isn't the description */
	short?: string;
	image?: string;
	type?: 'website' | 'article';
}

// Next.js replaces openGraph and twitter as a whole on each page, so every page has to carry
// the shared parts (image, site name, language) or its links lose them when shared.
export async function getPageMetadata({ path, title, description, short = description, image, type = 'website' }: PageMetadata): Promise<Metadata> {
	const locale = await getLocale();
	const t = await getTranslations('meta');
	const images = [image ? { url: image } : { url: t('thumbnail'), width: 1200, height: 630, alt: t('alt') }];

	return {
		description,
		alternates: { canonical: path },
		openGraph: {
			title,
			description: short,
			type,
			url: path,
			siteName: t('title'),
			locale: locale === 'es' ? 'es_CO' : 'en_US',
			alternateLocale: locale === 'es' ? 'en_US' : 'es_CO',
			images,
		},
		twitter: { card: 'summary_large_image', title, description: short, images },
	};
}
