import { ArticleEditor } from '@/components/editor';
import { Cover, EntryDate } from '@/components/sections/Mosaic';
import JsonLd from '@/components/ui/JsonLd';
import Link, { Anchor, IconText } from '@/components/ui/Link';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import { getEntries, getEntryText, toDateTime } from '@/lib/content';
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
	return { ...entries[index], ...getEntryText(entries[index], locale), index, next: next && { slug: next.slug, title: getEntryText(next, locale).title } };
};

export async function generateMetadata(props: ArticlePageProps): Promise<Metadata> {
	const { slug, title, line, date, image } = await getArticle(props);
	return {
		// The site shows its text in lowercase through CSS, which shared links and results don't have
		...(await getPageMetadata({ path: `/mosaic/${slug}`, title: title.toLowerCase(), description: line.toLowerCase(), image, type: 'article' })),
		...(date ? {} : { robots: { index: false } }),
	};
}

export default async function ArticlePage(props: ArticlePageProps) {
	const t = await getTranslations('mosaicPage');
	const locale = await getLocale();
	const { slug, title, line, body = '', date, image, index, next } = await getArticle(props);
	const [opening, ...rest] = body.split('\n\n');
	const url = `${siteUrl}/mosaic/${slug}`;

	return (
		<>
			{/* Next focuses a page's first element when it opens. The div keeps that from being the link. */}
			<div>
				<Link href="/mosaic" type="back">{t('back')}</Link>
			</div>
			<ArticleEditor slug={slug} index={index}>
				<div className="flex flex-col gap-2">
					<h1 className="font-semibold text-[30px]/[38px] tracking-tighter text-ebony text-balance">{title}</h1>
					<p className="text-sm/[22px] text-cloud/80"><EntryDate date={date} /></p>
				</div>
				<MarkdownRaw>{opening}</MarkdownRaw>
				<Cover image={image} index={index} iconClassName="size-18" />
				<MarkdownRaw>{rest.join('\n\n')}</MarkdownRaw>
			</ArticleEditor>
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
						description: line.toLowerCase(),
						datePublished: toDateTime(date),
						inLanguage: locale,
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
