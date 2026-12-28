import { AddProject } from '@/components/editor';
import { Featured } from '@/components/sections/Projects';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import Wordmark from '@/components/ui/Wordmark';
import { editable } from '@/lib/editable';
import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta');
	return {
		description: t('projectsDescription'),
		alternates: { canonical: '/projects' },
		openGraph: { title: t('projectsTitle'), description: t('projectsDescription'), url: '/projects' },
		twitter: { title: t('projectsTitle'), description: t('projectsDescription') },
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
