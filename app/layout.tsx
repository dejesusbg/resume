import { Editor } from '@/components/editor';
import Background from '@/components/ui/Background';
import { Anchor } from '@/components/ui/Link';
import Nav from '@/components/ui/Nav';
import { getPageMetadata } from '@/lib/metadata';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import localFont from 'next/font/local';
import './globals.css';

const inter = localFont({ src: '../fonts/InterVariable.ttf' });
const etBook = localFont({ src: '../fonts/ETBook-SemiBold.ttf', variable: '--font-et-book' });

const siteUrl = 'https://dejesusbg.me';

export const viewport: Viewport = {
	themeColor: '#f0e6fb',
};

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta');

	return {
		...(await getPageMetadata({ path: '/', title: t('title'), description: t('description'), short: t('short') })),
		metadataBase: new URL(siteUrl),
		// The same short title on every tab. Google picks its headline from this, the heading and the shared-link title
		title: (await getTranslations('home'))('title'),
		keywords: t.raw('keywords') as string[],
		authors: [{ name: 'Ricardo Barrios', url: siteUrl }],
		creator: 'Ricardo Barrios',
		robots: { index: true, follow: true },
		verification: { google: 'vqx-Wti_1o3syLsn9gCEvCMAQoDXVuNF9b60hPtMiZc' },
	};
}

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const locale = await getLocale();
	const t = await getTranslations('meta');
	const tNav = await getTranslations('nav');
	const jsonLd = {
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: 'Ricardo de Jesús Barrios García',
		givenName: 'Ricardo de Jesús',
		familyName: 'Barrios García',
		alternateName: ['Ricardo Barrios', 'Ricardo Barrios García', 'dejesusbg'],
		url: siteUrl,
		image: new URL(t('thumbnail'), siteUrl).href,
		jobTitle: t('jobTitle'),
		description: t('short'),
		email: 'mailto:dejesusbg5@gmail.com',
		nationality: 'Colombian',
		alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidad del Magdalena' },
		knowsAbout: ['UX research', 'Machine learning', 'Software engineering', 'Web development'],
		sameAs: [
			'https://www.linkedin.com/in/dejesusbg',
			'https://github.com/dejesusbg',
			'https://repositorio.unimagdalena.edu.co/browse/author?value=Barrios%20Garc%C3%ADa,%20Ricardo%20de%20Jes%C3%BAs',
			'https://www.instagram.com/dejesusbg',
			'https://www.pinterest.com/dejesusbg',
		],
	};

	return (
		<html lang={locale}>
			<body className={`${inter.className} ${etBook.variable} antialiased`}>
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
				/>
				<NextIntlClientProvider>
					<Background />
					<Anchor href="#content" className="absolute z-40 font-semibold transition -translate-y-16 left-6 top-2 focus:translate-y-0">
						{tNav('skip')}
					</Anchor>
					<div className="flex flex-col gap-6 p-6 max-w-[548px] sm:max-w-[600px] sm:p-[50px]">
						<Nav />
						<main id="content" tabIndex={-1} data-motion-stagger className="flex flex-col gap-6 focus-visible:ring-0">
							{children}
						</main>
					</div>
					<Editor />
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
