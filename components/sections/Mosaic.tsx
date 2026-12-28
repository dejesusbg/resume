import { Anchor, IconText } from '@/components/ui/Link';
import PixelO from '@/components/ui/PixelO';
import { EntryProps } from '@/i18n/locale';
import { getEntryText, toDateTime, toMonth } from '@/lib/content';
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

export const EntryDate = ({ date }: { date: string | null }) => {
	const t = useTranslations('mosaicPage');
	return date ? <time dateTime={toDateTime(date)}>{toMonth(date)}</time> : <span>{t('draft')}</span>;
};

const Entry = ({ entry, index }: { entry: EntryProps; index: number }) => {
	const { title, line } = getEntryText(entry, useLocale());

	return (
		<li className="py-6 first:pt-0 last:pb-0">
			<div className="relative flex gap-4 group" {...editable(`mosaic.${entry.slug}`)}>
				<div className="flex flex-col items-center w-28 sm:w-36 gap-1.5 shrink-0 text-xs/5 font-medium text-cloud/80">
					<Cover image={entry.image} index={index} className="w-full" iconClassName="size-7" />
					<EntryDate date={entry.date} />
				</div>
				<div className="flex flex-col min-w-0 gap-1.5">
					<h2 className="font-semibold">
						<Anchor href={entry.link ?? `/mosaic/${entry.slug}`} className="group-hover:text-berry after:absolute after:inset-0">
							<IconText type={entry.link ? 'out' : 'next'}>{title}</IconText>
						</Anchor>
					</h2>
					<p>{line}</p>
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
