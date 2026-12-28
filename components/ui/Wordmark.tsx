import letters from '@/components/ui/letters';
import PixelO from '@/components/ui/PixelO';

interface WordmarkProps {
	children: string;
	// What screen readers, search engines and copied text get, when the drawn word is not enough
	label?: string;
}

// Measures of the wordmark in figma, in the units of the letters
const height = 2048;
const baseline = 1658.5;
const spacing = -30.7;
const pixelO = { x: 45.5, y: 764.6, size: 926.3, width: 996.4 };

// One drawing with the whole word: ET Book, and the first o in Fairfax Italic
const Wordmark = ({ children, label = children }: WordmarkProps) => {
	const word = children.toLowerCase();
	const index = word.indexOf('o');
	const widths = [...word].map((letter, position) => {
		if (position === index) return pixelO.width;
		return letters[letter].width + (position + 1 === index ? 0 : spacing);
	});
	const getX = (position: number) => widths.slice(0, position).reduce((total, width) => total + width, 0);

	return (
		<h1 className="text-ebony text-[min(55.6px,13.5vw)] leading-none">
			<span className="sr-only">{label}</span>
			<svg viewBox={`0 0 ${getX(word.length)} ${height}`} fill="currentColor" aria-hidden="true" className="h-[1em] overflow-visible">
				{[...word].map((letter, position) => position === index ? (
					<PixelO key={position} x={getX(position) + pixelO.x} y={pixelO.y} width={pixelO.size} height={pixelO.size} className="text-periw forced-colors:text-inherit" />
				) : (
					<path key={position} d={letters[letter].path} transform={`translate(${getX(position)} ${baseline})`} />
				))}
			</svg>
		</h1>
	);
};

export default Wordmark;
