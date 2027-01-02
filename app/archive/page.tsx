import { AddProject } from '@/components/editor';
import { Archive } from '@/components/sections/Projects';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import Wordmark from '@/components/ui/Wordmark';
import { editable } from '@/lib/editable';
import { getPageMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta');
	return {
		...(await getPageMetadata({ path: '/archive', title: t('archiveTitle'), description: t('archiveDescription') })),
		title: t('archiveTabTitle'),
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
