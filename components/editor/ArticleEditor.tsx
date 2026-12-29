'use client';
import { DeleteAction } from '@/components/editor/Controls';
import { Block, createBlock, toBlocks, toBody } from '@/components/editor/markdown';
import RichText from '@/components/editor/RichText';
import { set, setMosaicTitle, update, useEditor } from '@/components/editor/store';
import { Cover, EntryDate } from '@/components/sections/Mosaic';
import { listClassName, quoteClassName } from '@/components/ui/article';
import { EntryProps } from '@/i18n/locale';
import clsx from 'clsx';
import { useLocale } from 'next-intl';
import { Fragment, useEffect, useRef, useState } from 'react';

const outline = 'rounded-lg outline-offset-10 focus:outline-2 focus:outline-periw';

const names = { p: 'paragraph', h2: 'subheading', li: 'list item', quote: 'quote' };

// Where the cursor is in the text being typed
const getCursor = () => {
	const selection = getSelection();
	const element = document.activeElement;
	if (!element || !selection?.focusNode || !element.contains(selection.focusNode)) return 0;
	const range = document.createRange();
	range.selectNodeContents(element);
	range.setEnd(selection.focusNode, selection.focusOffset);
	return range.toString().length;
};

interface EditableArticleProps {
	entry: EntryProps;
	position: number;
	index: number;
	locale: 'en' | 'es';
}

// The article itself, with every piece of text ready to type in
const EditableArticle = ({ entry, position, index, locale }: EditableArticleProps) => {
	const { title, body = '' } = entry[locale];
	const [blocks, setBlocks] = useState(() => toBlocks(body));
	const [focus, setFocus] = useState<{ id: number; at: number | 'end' } | null>(null);
	const saved = useRef(body);
	const current = useRef<number | null>(null);
	const latest = useRef(blocks);
	latest.current = blocks;

	// Someone else changed it, like an undo
	useEffect(() => {
		if (body === saved.current) return;
		saved.current = body;
		setBlocks(toBlocks(body));
	}, [body]);

	const change = (next: Block[], nextFocus?: { id: number; at: number | 'end' }) => {
		latest.current = next;
		setBlocks(next);
		if (nextFocus) setFocus(nextFocus);
		const markdown = toBody(next);
		if (markdown === saved.current) return;
		saved.current = markdown;
		set('mosaic', [position, locale, 'body'], markdown);
	};

	const replace = (id: number, ...next: Block[]) => latest.current.flatMap((block) => (block.id === id ? next : [block]));

	const add = useRef((type: Exclude<Block['type'], 'p'>, src?: string) => { });
	add.current = (type, src) => {
		const target = latest.current.find(({ id }) => id === current.current) ?? latest.current[latest.current.length - 1];
		const block = createBlock(type, '', src);
		const isEmpty = target.type !== 'img' && !target.text && !target.source;
		const isLast = latest.current[latest.current.length - 1].id === target.id;
		// Pictures need somewhere to keep writing after them
		change(replace(target.id, ...(isEmpty ? [] : [target]), block, ...(type === 'img' && isLast ? [createBlock('p')] : [])), { id: block.id, at: 0 });
	};

	useEffect(() => {
		update({ article: { add: (type, src) => add.current(type, src) } });
		return () => update({ article: null });
	}, []);

	const handleChange = (block: Block, text: string) => {
		// Starting a paragraph with "- " or "> " makes it a list or a quote
		const start = block.type === 'p' && text.match(/^\\([->]) /);
		if (!start) return change(latest.current.map((other) => (other.id === block.id ? { ...other, text } : other)));
		change(replace(block.id, { ...block, type: start[1] === '-' ? 'li' : 'quote', text: text.slice(3) }), { id: block.id, at: Math.max(0, getCursor() - 2) });
	};

	const handleEnter = (block: Block, before: string, after: string) => {
		// An empty list item ends the list
		if (block.type === 'li' && !before && !after) return change(replace(block.id, { ...block, type: 'p' }), { id: block.id, at: 0 });
		const next = createBlock(block.type === 'li' ? 'li' : 'p', after);
		change(replace(block.id, { ...block, text: before }, next), { id: next.id, at: 0 });
	};

	const handleBackspace = (block: Block, text: string) => {
		if (block.type !== 'p') return change(replace(block.id, { ...block, type: 'p', text, source: undefined }), { id: block.id, at: 0 });
		const previous = latest.current[latest.current.findIndex(({ id }) => id === block.id) - 1];
		if (!previous) return;
		if (previous.type === 'img') {
			if (!text) change(replace(block.id));
			return;
		}
		const at = document.querySelector(`[data-block="${previous.id}"] [role="textbox"]`)?.textContent?.length ?? 'end';
		change(replace(block.id).map((other) => (other.id === previous.id ? { ...previous, text: previous.text + text } : other)), { id: previous.id, at });
	};

	const renderBlock = (block: Block) => {
		const shared = {
			value: block.text,
			onFocus: () => { current.current = block.id; },
			onChange: (text: string) => handleChange(block, text),
			focus: focus?.id === block.id ? focus : null,
		};

		if (block.type === 'img') {
			return (
				<figure className="flex flex-col gap-6">
					<img src={block.src} alt="" className="w-full rounded-lg" />
					<figcaption className="flex items-start justify-between gap-5">
						<RichText {...shared} plain label="caption" placeholder="a caption, if it needs one" className={clsx(outline, 'grow text-sm/[22px]')} />
						<DeleteAction onDelete={() => change(replace(block.id))}>delete image</DeleteAction>
					</figcaption>
				</figure>
			);
		}

		const text = (
			<RichText
				{...shared}
				as={block.type === 'h2' ? 'h2' : 'p'}
				label={names[block.type]}
				placeholder={block.type === 'p' ? 'write something' : names[block.type]}
				className={clsx(outline, block.type === 'h2' && 'font-semibold')}
				onEnter={(before, after) => handleEnter(block, before, after)}
				onBackspace={(value) => handleBackspace(block, value)}
			/>
		);

		if (block.type === 'li') return <li data-block={block.id}>{text}</li>;
		if (block.type !== 'quote') return <div data-block={block.id}>{text}</div>;
		return (
			<blockquote data-block={block.id} className={quoteClassName}>
				{text}
				<RichText
					value={block.source ?? ''}
					as="p"
					label="who said it"
					placeholder="who said it, if you want"
					className={outline}
					onFocus={shared.onFocus}
					onChange={(source) => change(latest.current.map((other) => (other.id === block.id ? { ...other, source } : other)))}
				/>
			</blockquote>
		);
	};

	// The items of a list go together, everything else goes on its own
	const groups = blocks.reduce<Block[][]>((all, block) => {
		const last = all[all.length - 1];
		if (block.type === 'li' && last?.[0].type === 'li') last.push(block);
		else all.push([block]);
		return all;
	}, []);

	return (
		<>
			<div className="flex flex-col gap-2">
				<RichText
					as="h1"
					plain
					label="title"
					placeholder="title"
					value={title}
					onChange={(text) => setMosaicTitle(position, text)}
					onEnter={(before) => {
						void setMosaicTitle(position, before);
						setFocus({ id: latest.current[0].id, at: 0 });
					}}
					className={clsx(outline, 'font-semibold text-[30px]/[38px] tracking-tighter text-ebony text-balance')}
				/>
				<p className="text-sm/[22px] text-cloud/80"><EntryDate date={entry.date} /></p>
			</div>
			{groups.map((group, order) => (
				<Fragment key={`${group[0].id}.${group[0].type}`}>
					{group[0].type === 'li' ? (
						<ul className={listClassName}>
							{group.map((block) => <Fragment key={block.id}>{renderBlock(block)}</Fragment>)}
						</ul>
					) : renderBlock(group[0])}
					{order === 0 && <Cover image={entry.image} index={index} iconClassName="size-18" />}
				</Fragment>
			))}
		</>
	);
};

const ArticleEditor = ({ slug, index, children }: { slug: string; index: number; children: React.ReactNode }) => {
	const { on, content } = useEditor();
	const locale = useLocale() as 'en' | 'es';
	const position = content?.mosaic.findIndex((entry) => entry.slug === slug) ?? -1;
	if (!on || !content || position < 0) return children;

	return <EditableArticle key={`${slug}.${locale}`} entry={content.mosaic[position]} position={position} index={index} locale={locale} />;
};

export default ArticleEditor;
