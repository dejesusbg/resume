import ContactForm from '@/components/sections/ContactForm';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import Wordmark from '@/components/ui/Wordmark';
import { editable } from '@/lib/editable';
import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta');
	return {
		description: t('contactDescription'),
		alternates: { canonical: '/contact' },
		openGraph: { title: t('contactTitle'), description: t('contactDescription'), url: '/contact' },
		twitter: { title: t('contactTitle'), description: t('contactDescription') },
	};
}

export default function ContactPage() {
	const t = useTranslations('contactPage');

	return (
		<>
			<Wordmark label={useTranslations('meta')('contactTitle')}>{t('title')}</Wordmark>
			<div {...editable('contactPage.body')}><MarkdownRaw>{t.raw('body') as string}</MarkdownRaw></div>
			<ContactForm />
			<div {...editable('contactPage.postscript')}><MarkdownRaw>{t.raw('postscript') as string}</MarkdownRaw></div>
		</>
	);
}
