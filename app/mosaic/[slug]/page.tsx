import { ArticleEditor } from '@/components/editor';
import { Cover, EntryInfo } from '@/components/sections/Mosaic';
import JsonLd from '@/components/ui/JsonLd';
import Link, { Anchor, IconText } from '@/components/ui/Link';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import { getEntries, getEntryText, toDateTime, toPlain } from '@/lib/content';
import { getPageMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

const siteUrl = 'https://dejesusbg.me';

interface ArticlePageProps {
	params: Promise<{ slug: string }>;
}

const getArticle = async ({ params }: ArticlePageProps) => {
	const { slug } = await params;
	const locale = await getLocale();
	const entries = getEntries();
	const index = entries.findIndex((entry) => entry.slug === slug && !entry.link);
	if (index < 0) notFound();

	const next = entries.slice(index + 1).find((entry) => !entry.link);
	const text = getEntryText(entries[index], locale);
	const [opening, ...rest] = (text.body ?? '').split('\n\n');
	// The line is short, so Google and shared links get how the article starts too, all in English
	const description = `${text.line} ${toPlain(opening)}`.trim().toLowerCase();
	return { ...entries[index], ...text, description, opening, rest: rest.join('\n\n'), entry: entries[index], index, next: next && { slug: next.slug, title: getEntryText(next, locale).title } };
};

export async function generateMetadata(props: ArticlePageProps): Promise<Metadata> {
	const { slug, title, description, date, image } = await getArticle(props);
	return {
		// The site shows its text in lowercase through CSS, which shared links and results don't have
		...(await getPageMetadata({ path: `/mosaic/${slug}`, title: title.toLowerCase(), description, image, type: 'article' })),
		title: title.toLowerCase(),
		...(date ? {} : { robots: { index: false } }),
	};
}

export default async function ArticlePage(props: ArticlePageProps) {
	const t = await getTranslations('mosaicPage');
	const { slug, title, description, opening, rest, date, image, index, next, entry } = await getArticle(props);
	const url = `${siteUrl}/mosaic/${slug}`;

	return (
		<>
			{/* Next focuses a page's first element when it opens. The div keeps that from being the link. */}
			<div>
				<Link href="/mosaic" type="back">{t('back')}</Link>
			</div>
			<article lang="en" data-motion-stagger className="flex flex-col gap-6 animate-none">
				<ArticleEditor slug={slug} index={index}>
					<div className="flex flex-col gap-2">
						<h1 className="font-semibold text-[30px]/[38px] tracking-tighter text-ebony text-balance">{title}</h1>
						<EntryInfo entry={entry} />
					</div>
					<MarkdownRaw>{opening}</MarkdownRaw>
					<Cover image={image} index={index} iconClassName="size-18" />
					<MarkdownRaw>{rest}</MarkdownRaw>
				</ArticleEditor>
			</article>
			{next && (
				<p>
					<Anchor href={`/mosaic/${next.slug}`} className="font-semibold">
						<IconText type="next">{t('next', { title: next.title })}</IconText>
					</Anchor>
				</p>
			)}
			{date && (
				<JsonLd
					data={{
						'@context': 'https://schema.org',
						'@type': 'BlogPosting',
						headline: title.toLowerCase(),
						description,
						datePublished: toDateTime(date),
						inLanguage: 'en',
						url,
						mainEntityOfPage: url,
						...(image && { image: new URL(image, siteUrl).href }),
						author: { '@type': 'Person', '@id': `${siteUrl}/#person`, name: 'Ricardo Barrios García', url: siteUrl },
					}}
				/>
			)}
		</>
	);
}
