import ContactForm from '@/components/sections/ContactForm';
import Footer from '@/components/sections/Footer';
import Link from '@/components/ui/Link';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import Wordmark from '@/components/ui/Wordmark';
import { editable } from '@/lib/editable';
import { useTranslations } from 'next-intl';

export default function Home() {
	const t = useTranslations('home');
	const tMeta = useTranslations('meta');
	const paragraphs = t.raw('paragraphs') as string[];

	return (
		<>
			<Wordmark label={`${tMeta('title')} — ${tMeta('jobTitle')}`}>{t('title')}</Wordmark>
			<div className="flex flex-wrap gap-x-5">
				<Link href="#contact" type="down">{t('contact')}</Link>
				<Link href={t('resume')} type="out">{t('cta')}</Link>
			</div>
			{paragraphs.map((paragraph, index) => (paragraph || process.env.NODE_ENV === 'development') && (
				<div key={index} className="min-h-[26px]" {...editable(`home.paragraphs.${index}`)}>
					<MarkdownRaw>{paragraph}</MarkdownRaw>
				</div>
			))}
			<ContactForm />
			<Footer />
		</>
	);
}
