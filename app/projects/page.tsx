import { AddProject } from '@/components/editor';
import { Featured } from '@/components/sections/Projects';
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
		...(await getPageMetadata({ path: '/projects', title: t('projectsTitle'), description: t('projectsDescription') })),
		title: t('projectsTabTitle'),
	};
}

export default function ProjectsPage() {
	const t = useTranslations('projectsPage');

	return (
		<>
			<Wordmark>{t('title')}</Wordmark>
			<div {...editable('projectsPage.body')}><MarkdownRaw>{t.raw('body') as string}</MarkdownRaw></div>
			<AddProject featured />
			<Featured />
		</>
	);
}
