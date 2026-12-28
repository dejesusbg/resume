import LanguageToggle from '@/components/ui/LanguageToggle';
import Link from '@/components/ui/Link';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import { editable } from '@/lib/editable';
import { useTranslations } from 'next-intl';

const Footer = () => {
	const t = useTranslations('home');

	return (
		<footer className="flex flex-col gap-4 mt-8">
			<div {...editable('home.credits')}><MarkdownRaw>{t.raw('credits') as string}</MarkdownRaw></div>
			<div className="flex flex-wrap gap-x-5 gap-y-2">
				<Link href="https://github.com/dejesusbg" type="out">GitHub</Link>
				<Link href="https://www.linkedin.com/in/dejesusbg" type="out">LinkedIn</Link>
				<Link href="mailto:dejesusbg5@gmail.com" type="out">Email</Link>
			</div>
			<LanguageToggle />
		</footer>
	);
};

export default Footer;
