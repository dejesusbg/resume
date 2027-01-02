import { ArchiveRow } from '@/components/sections/Projects';
import Link from '@/components/ui/Link';
import { CertificationProps } from '@/i18n/locale';
import { sortByDate, withIndex } from '@/lib/content';
import Wordmark from '@/components/ui/Wordmark';
import { getPageMetadata } from '@/lib/metadata';
import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta');
	return {
		...(await getPageMetadata({ path: '/certifications', title: t('certificationsTitle'), description: t('certificationsDescription') })),
		title: t('certificationsTabTitle'),
	};
}

export default function CertificationsPage() {
	const t = useTranslations('certificationsPage');
	const certifications = useTranslations().raw('certifications') as CertificationProps[];

	return (
		<>
			<Wordmark>{t('title')}</Wordmark>
			<ul className="divide-y-2 divide-misty">
				{sortByDate(withIndex(certifications)).map(({ link, index, ...certification }) => (
					<ArchiveRow key={index} edit={`certifications.${index}`} {...certification}>
						<Link href={link} type="out" small>{t('verify')}</Link>
					</ArchiveRow>
				))}
			</ul>
		</>
	);
}
