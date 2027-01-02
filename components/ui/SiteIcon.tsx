import icons from '@/content/icons.json';
import { getSite } from '@/lib/sites';
import clsx from 'clsx';

// The editor saves the icons here, so nobody's browser has to ask another site for them
const SiteIcon = ({ href, className, showSelf }: { href?: string; className?: string; showSelf?: boolean }) => {
	const src = href ? (icons as Record<string, string>)[getSite(href) ?? ''] : showSelf ? '/icon.svg' : undefined;
	return src ? <img src={src} alt="" width={15} height={15} className={clsx('inline-block size-[15px] mr-[0.3em] mb-[3px] rounded-sm', className)} /> : null;
};

export default SiteIcon;
