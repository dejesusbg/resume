'use client';
import Link from '@/components/ui/Link';
import useLocaleChange from '@/components/ui/useLocaleChange';
import { useTranslations } from 'next-intl';

const LanguageToggle = () => {
	const t = useTranslations('home');
	const changeLocale = useLocaleChange();
	const newLocale = t('code');

	return (
		<div lang={newLocale}>
			<Link type="globe" onClick={() => changeLocale(newLocale)}>{t('language')}</Link>
		</div>
	);
};

export default LanguageToggle;
