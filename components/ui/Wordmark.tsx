import PixelO from '@/components/ui/PixelO';

interface WordmarkProps {
	children: string;
	// What screen readers and search engines get, when the drawn word is not enough
	label?: string;
}

// The page title, with its first "o" drawn in pixels
const Wordmark = ({ children, label = children }: WordmarkProps) => {
	const index = children.indexOf('o');

	return (
		<h1 className="font-wordmark text-ebony text-[min(55.6px,13.5vw)] leading-none tracking-[-0.015em] whitespace-nowrap">
			<span className="sr-only">{label}</span>
			<span aria-hidden="true">
				{children.slice(0, index)}
				<PixelO className="inline-block size-[0.452em] ml-[0.022em] mr-[0.012em] align-[-0.014em] text-periw" />
				{children.slice(index + 1)}
			</span>
		</h1>
	);
};

export default Wordmark;
