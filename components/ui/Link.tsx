import clsx from 'clsx';
import NextLink from 'next/link';
import { LuArrowDown, LuArrowLeft, LuArrowRight, LuArrowUp, LuArrowUpRight, LuGithub } from 'react-icons/lu';
import GlideAnchor from '@/components/ui/GlideAnchor';

type IconType = 'repo' | 'out' | 'next' | 'down' | 'back' | 'up';

const Icon = ({ type, size = 16 }: { type: IconType; size?: number }) => {
	switch (type) {
		case 'up': return <LuArrowUp className="inline-block ml-1 mb-[2px]" size={size} />;
		case 'down': return <LuArrowDown className="inline-block ml-1 mb-[1px]" size={size} />;
		case 'out': return <LuArrowUpRight className="inline-block ml-1 mb-[2px]" size={size} />;
		case 'next': return <LuArrowRight className="inline-block ml-1 mb-[1px]" size={size} />;
		case 'back': return <LuArrowLeft className="inline-block mr-1 mb-[1px]" size={size} />;
		case 'repo': return <LuGithub className="inline-block ml-1" size={14} />;
	}
};

// Text that can wrap, with an icon that never ends up alone on a line
const IconText = ({ children, type }: { children: string; type: IconType }) => {
	const lastWord = children.lastIndexOf(' ') + 1;

	return (
		<>
			{children.slice(0, lastWord)}
			<span className="whitespace-nowrap">{children.slice(lastWord)}<Icon type={type} /></span>
		</>
	);
};

const linkColors = 'cursor-pointer text-periw hocus:text-berry aria-[current]:text-berry';

// Pages of this site open in place, everything else in a new tab
const Anchor = ({ href = '', className, ...props }: React.ComponentProps<'a'>) => {
	const sharedClassName = clsx(linkColors, className);

	if (href.startsWith('/') && !href.endsWith('.pdf')) {
		return <NextLink href={href} className={sharedClassName} {...props} />;
	}

	const newTab = !href.startsWith('#') && !href.startsWith('mailto:');
	return <a href={href} className={sharedClassName} {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...props} />;
};

interface LinkProps {
	href?: string;
	children: string;
	className?: string;
	type?: IconType;
	small?: boolean;
}

const Link = ({ href, children, className, type = 'next', small }: LinkProps) => {
	const sharedClassName = clsx(
		// The row already centers the icon, and ↗ has more empty space around it than the others
		'font-semibold flex items-center w-fit whitespace-nowrap [&>svg]:mb-0',
		type === 'out' && '[&>svg]:ml-0.5',
		small && 'text-sm/[22px]',
		type === 'back' && 'flex-row-reverse',
		className
	);
	const icon = <Icon type={type} size={small ? 14 : 16} />;

	if (href?.startsWith('#')) return <GlideAnchor href={href} className={clsx(linkColors, sharedClassName)}>{children}{icon}</GlideAnchor>;
	return <Anchor href={href} className={sharedClassName}>{children}{icon}</Anchor>;
};

export default Link;
export { Anchor, IconText, linkColors };
