'use client';
import { Anchor } from '@/components/ui/Link';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';

const tabs = [
	{ key: 'home', href: '/', paths: [] },
	{ key: 'projects', href: '/projects', paths: ['/archive'] },
	{ key: 'mosaic', href: '/mosaic', paths: ['/mosaic/'] },
];

const Nav = () => {
	const pathname = usePathname();
	const t = useTranslations('nav');

	return (
		<nav aria-label={t('label')} className="max-sm:pr-32 max-[24.375rem]:pr-16">
			<ul className="flex flex-wrap gap-x-3.5 sm:gap-x-5">
				{tabs.map(({ key, href, paths }) => {
					const isPage = pathname === href;
					const isSelected = isPage || paths.some((path) => pathname.startsWith(path));
					return (
						<li key={key}>
							<Anchor
								href={href}
								aria-current={isPage ? 'page' : isSelected ? 'true' : undefined}
								className="font-semibold">
								{t(key)}
							</Anchor>
						</li>
					);
				})}
			</ul>
		</nav>
	);
};

export default Nav;
