import { AddEntry } from '@/components/editor';
import Mosaic from '@/components/sections/Mosaic';
import { getEntries } from '@/lib/content';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import Wordmark from '@/components/ui/Wordmark';
import { editable } from '@/lib/editable';
import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta');
	return {
		description: t('mosaicDescription'),
		alternates: { canonical: '/mosaic' },
		openGraph: { title: t('mosaicTitle'), description: t('mosaicDescription'), url: '/mosaic' },
		twitter: { title: t('mosaicTitle'), description: t('mosaicDescription') },
	};
}

export default function MosaicPage() {
	const t = useTranslations('mosaicPage');

	return (
		<>
			<Wordmark>{t('title')}</Wordmark>
			<div {...editable('mosaicPage.body')}><MarkdownRaw>{t.raw('body') as string}</MarkdownRaw></div>
			<AddEntry />
			<Mosaic entries={getEntries()} />
		</>
	);
}
