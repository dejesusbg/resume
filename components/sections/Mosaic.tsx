import { Anchor, IconText } from '@/components/ui/Link';
import PixelO from '@/components/ui/PixelO';
import SiteIcon from '@/components/ui/SiteIcon';
import { EntryProps } from '@/i18n/locale';
import { getEntryText, toDateTime, toDay } from '@/lib/content';
import { editable } from '@/lib/editable';
import clsx from 'clsx';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';

const covers = [
	'bg-blush text-berry',
	'bg-periw text-frost',
	'bg-lilac text-periw',
	'bg-lovie text-berry',
	'bg-ebony text-lovie',
	'bg-berry text-blush',
];

interface CoverProps {
	image?: string;
	index: number;
	className?: string;
	iconClassName: string;
}

// The entry's picture or, until it has one, a pixel "o" on a colour from the palette
export const Cover = ({ image, index, className, iconClassName }: CoverProps) => {
	return (
		<div className={clsx('relative flex items-center justify-center overflow-hidden rounded-lg aspect-video', covers[index % covers.length], className)}>
			{image ? <Image src={image} alt="" fill sizes="500px" className="object-cover" /> : <PixelO className={iconClassName} />}
		</div>
	);
};

const EntryDate = ({ date }: { date: string | null }) => {
	const t = useTranslations('mosaicPage');
	const locale = useLocale();
	return date ? <time dateTime={toDateTime(date)} className="whitespace-nowrap">{toDay(date, locale)}</time> : t('draft');
};

// What it is and when, like "youtube video · dec 28, 2026". On phones, the list only shows the date under the thumbnail.
// On its own page, an article also says it's in English to whoever is reading the site in Spanish.
export const EntryInfo = ({ entry, inList }: { entry: EntryProps; inList?: boolean }) => {
	const t = useTranslations('mosaicPage');
	const locale = useLocale();
	const { category } = getEntryText(entry, locale);

	return (
		<div lang={locale} className={clsx('text-sm/[22px] text-cloud/80', inList && 'max-sm:hidden')}>
			<p>
				{category && (
					<>
						<span className="whitespace-nowrap"><SiteIcon href={entry.link} />{category}</span>
						{' · '}
					</>
				)}
				<EntryDate date={entry.date} />
			</p>
			{!inList && locale !== 'en' && <p>{t('english')}</p>}
		</div>
	);
};

const Entry = ({ entry, index }: { entry: EntryProps; index: number }) => {
	const locale = useLocale();
	const { title, line } = getEntryText(entry, locale);

	return (
		<li className="py-6 first:pt-0 last:pb-0">
			<div className="relative flex gap-4 group" {...editable(`mosaic.${entry.slug}`)}>
				<div className="flex flex-col items-center w-28 sm:w-36 sm:self-center gap-1.5 shrink-0 text-xs/5 font-medium text-cloud/80">
					<Cover image={entry.image} index={index} className="w-full" iconClassName="size-7" />
					<span lang={locale} className="sm:hidden"><EntryDate date={entry.date} /></span>
				</div>
				<div className="flex flex-col min-w-0 gap-1.5">
					<h2 className="font-semibold">
						<Anchor href={entry.link ?? `/mosaic/${entry.slug}`} className="group-hover:text-berry after:absolute after:inset-0">
							<IconText type={entry.link ? 'out' : 'next'}>{title}</IconText>
						</Anchor>
					</h2>
					<p lang="en">{line}</p>
					<EntryInfo entry={entry} inList />
				</div>
			</div>
		</li>
	);
};

const Mosaic = ({ entries }: { entries: EntryProps[] }) => {
	const t = useTranslations('mosaicPage');
	if (!entries.length) return <p>{t('empty')}</p>;

	return (
		<ul className="divide-y-2 divide-misty">
			{entries.map((entry, index) => <Entry key={entry.slug} entry={entry} index={index} />)}
		</ul>
	);
};

export default Mosaic;
