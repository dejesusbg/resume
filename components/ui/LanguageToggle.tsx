'use client';
import { linkColors } from '@/components/ui/Link';
import useLocaleChange from '@/components/ui/useLocaleChange';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';

// Next to the socials, in the footer
const LanguageToggle = () => {
	const t = useTranslations('nav');
	const changeLocale = useLocaleChange();
	const newLocale = t('code');

	return (
		<button type="button" lang={newLocale} onClick={() => changeLocale(newLocale)} className={clsx(linkColors, 'font-semibold lowercase')}>
			{t('language')}
		</button>
	);
};

export default LanguageToggle;
