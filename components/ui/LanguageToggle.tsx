'use client';
import { linkColors } from '@/components/ui/Link';
import useLocaleChange from '@/components/ui/useLocaleChange';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';

// Next to the edit button, in the upper right corner of every page
const LanguageToggle = () => {
	const t = useTranslations('nav');
	const changeLocale = useLocaleChange();
	const newLocale = t('code');
	const words = t('language').split(' ');
	const name = words.pop();

	return (
		<button type="button" lang={newLocale} onClick={() => changeLocale(newLocale)} className={clsx(linkColors, 'font-semibold lowercase whitespace-nowrap')}>
			{/* Next to the menu, the narrowest phones only have room for the name */}
			<span className="max-[24.375rem]:hidden">{words.join(' ')} </span>{name}
		</button>
	);
};

export default LanguageToggle;
