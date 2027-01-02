import LanguageToggle from '@/components/ui/LanguageToggle';
import { Anchor } from '@/components/ui/Link';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import { editable } from '@/lib/editable';
import { getLastPush } from '@/lib/lastPush';
import { useLocale, useTranslations } from 'next-intl';
import { LuGithub, LuLinkedin, LuMail } from 'react-icons/lu';

const socials = [
	{ name: 'LinkedIn', href: 'https://www.linkedin.com/in/dejesusbg', Icon: LuLinkedin },
	{ name: 'Email', href: 'mailto:dejesusbg5@gmail.com', Icon: LuMail },
	{ name: 'GitHub', href: 'https://github.com/dejesusbg', Icon: LuGithub },
];

const Footer = () => {
	const t = useTranslations('home');
	const credits = (t.raw('credits') as string).replace('{date}', getLastPush(useLocale()));

	return (
		<footer className="flex flex-col gap-4 mt-8">
			<div {...editable('home.credits')}><MarkdownRaw>{credits}</MarkdownRaw></div>
			<div className="flex flex-wrap items-center gap-x-5 gap-y-2">
				{socials.map(({ name, href, Icon }) => (
					<Anchor key={name} href={href} aria-label={name} className="p-1 -m-1"><Icon size={20} aria-hidden /></Anchor>
				))}
				<LanguageToggle />
			</div>
		</footer>
	);
};

export default Footer;
