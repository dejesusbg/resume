import { AddProject } from '@/components/editor';
import { Archive } from '@/components/sections/Projects';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import Wordmark from '@/components/ui/Wordmark';
import { editable } from '@/lib/editable';
import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta');
	return {
		description: t('archiveDescription'),
		alternates: { canonical: '/archive' },
		openGraph: { title: t('archiveTitle'), description: t('archiveDescription'), url: '/archive' },
		twitter: { title: t('archiveTitle'), description: t('archiveDescription') },
	};
}

export default function ArchivePage() {
	const t = useTranslations('projectsPage');
	const tArchive = useTranslations('archive');

	return (
		<>
			<Wordmark label={tArchive('heading')}>{t('title')}</Wordmark>
			<div {...editable('projectsPage.body')}><MarkdownRaw>{t.raw('body') as string}</MarkdownRaw></div>
			<AddProject />
			<Archive />
		</>
	);
}
