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

// What it is and when, like "youtube video · dec 28, 2026". In the list, a phone only has room for one per line,
// and on its own page, an article says it's in English to whoever is reading the site in Spanish.
export const EntryInfo = ({ entry, inList }: { entry: EntryProps; inList?: boolean }) => {
	const t = useTranslations('mosaicPage');
	const locale = useLocale();
	const { category } = getEntryText(entry, locale);

	return (
		<div lang={locale} className="text-sm/[22px] text-cloud/80">
			<p>
				{category && (
					<>
						<span className={clsx('whitespace-nowrap', inList && 'max-sm:block')}><SiteIcon href={entry.link} />{category}</span>
						<span className={clsx(inList && 'max-sm:hidden')}> · </span>
					</>
				)}
				{entry.date ? <time dateTime={toDateTime(entry.date)} className="whitespace-nowrap">{toDay(entry.date, locale)}</time> : t('draft')}
			</p>
			{!inList && locale !== 'en' && <p>{t('english')}</p>}
		</div>
	);
};

const Entry = ({ entry, index }: { entry: EntryProps; index: number }) => {
	const { title, line } = getEntryText(entry, useLocale());

	return (
		<li className="py-6 first:pt-0 last:pb-0">
			<div className="relative flex gap-4 group" {...editable(`mosaic.${entry.slug}`)}>
				<Cover image={entry.image} index={index} className="self-start w-28 sm:w-36 shrink-0" iconClassName="size-7" />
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
