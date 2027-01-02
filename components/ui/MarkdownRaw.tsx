import { listClassName, quoteClassName } from '@/components/ui/article';
import { Anchor } from '@/components/ui/Link';
import SiteIcon from '@/components/ui/SiteIcon';
import Markdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';

const MarkdownRaw = ({ children }: { children: string }) => {
	return (
		<Markdown
			rehypePlugins={[rehypeRaw]}
			components={{
				p: ({ node, ...props }) => {
					// An image on its own line becomes a figure, which can't live inside a paragraph
					const [only, ...others] = node?.children ?? [];
					const isImage = !others.length && only?.type === 'element' && only.tagName === 'img';
					return isImage ? <>{props.children}</> : <p {...props} />;
				},
				// [words](address "icon") shows the icon of that site, next to the first word
				a: ({ node, title, children, ...props }) => {
					const [first, ...words] = typeof children === 'string' ? children.split(' ') : [];
					const hasIcon = title === 'icon' && first;
					return (
						<Anchor {...props} className="font-medium">
							{hasIcon ? <><span className="whitespace-nowrap"><SiteIcon href={props.href} className="ml-[0.3em]" />{first}</span>{words.map((word) => ` ${word}`).join('')}</> : children}
						</Anchor>
					);
				},
				h2: ({ node, ...props }) => <h2 {...props} className="font-semibold" />,
				ul: ({ node, ...props }) => <ul {...props} className={listClassName} />,
				// The first paragraph is the quote. If there is another one, it says who said it.
				blockquote: ({ node, ...props }) => <blockquote {...props} className={quoteClassName} />,
				img: ({ node, src, alt, title }) => (
					<figure className="flex flex-col gap-6">
						<img src={src} alt={alt ?? ''} loading="lazy" className="w-full rounded-lg" />
						{title && <figcaption className="text-sm/[22px]">{title}</figcaption>}
					</figure>
				),
			}}>
			{children}
		</Markdown>
	);
};

export default MarkdownRaw;
