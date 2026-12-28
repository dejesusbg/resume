'use client';
import { toHref, toHtml, toMarkdown } from '@/components/editor/markdown';
import { LinkTarget, update } from '@/components/editor/store';
import clsx from 'clsx';
import { useEffect, useRef } from 'react';

interface RichTextProps {
	value: string;
	onChange: (value: string) => void;
	label: string;
	as?: 'div' | 'p' | 'h1' | 'h2';
	className?: string;
	placeholder?: string;
	// Just words: titles and captions
	plain?: boolean;
	// Moves the cursor here every time this changes
	focus?: { at: number | 'end' } | null;
	onFocus?: () => void;
	onEnter?: (before: string, after: string) => void;
	onBackspace?: (value: string) => void;
}

const isAtStart = (element: HTMLElement) => {
	const selection = getSelection();
	if (!selection?.isCollapsed || !selection.rangeCount) return false;
	const range = selection.getRangeAt(0).cloneRange();
	range.setStart(element, 0);
	return !range.toString();
};

const placeCursor = (element: HTMLElement, at: number | 'end') => {
	const range = document.createRange();
	range.selectNodeContents(element);
	range.collapse(false);
	if (at !== 'end') {
		const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
		for (let left = at; texts.nextNode();) {
			const { length } = texts.currentNode.textContent!;
			if (left <= length) {
				range.setStart(texts.currentNode, left);
				range.collapse(true);
				break;
			}
			left -= length;
		}
	}
	element.focus();
	getSelection()?.removeAllRanges();
	getSelection()?.addRange(range);
};

// Text you can type in, where the only formatting is links
const RichText = ({ value, onChange, label, as: Tag = 'div', className, placeholder, plain, focus, onFocus, onEnter, onBackspace }: RichTextProps) => {
	const ref = useRef<HTMLElement>(null);
	const last = useRef<string | null>(null);
	const latest = useRef(onChange);
	latest.current = onChange;

	const read = (node: Node) => (plain ? node.textContent!.replace(/\s+/g, ' ').trim().toLowerCase() : toMarkdown(node));

	const emit = () => {
		const markdown = read(ref.current!);
		if (markdown === last.current) return;
		last.current = markdown;
		latest.current(markdown);
	};

	// React leaves the text alone, so typing never fights with a re-render
	useEffect(() => {
		if (value === last.current) return;
		last.current = value;
		if (plain) ref.current!.textContent = value;
		else ref.current!.innerHTML = toHtml(value);
	}, [value, plain]);

	useEffect(() => {
		if (focus) placeCursor(ref.current!, focus.at);
	}, [focus]);

	useEffect(() => {
		if (plain) return;
		const handleSelection = () => {
			const element = ref.current;
			const selection = getSelection();
			if (!element || !selection?.rangeCount || !element.contains(selection.anchorNode) || !element.contains(selection.focusNode)) return;

			const start = selection.anchorNode instanceof Element ? selection.anchorNode : selection.anchorNode?.parentElement;
			let link = start?.closest('a') as HTMLAnchorElement | null;
			const range = selection.getRangeAt(0).cloneRange();
			const text = link?.textContent ?? selection.toString().trim();

			const target: LinkTarget | null = text ? {
				text,
				href: link?.dataset.href ?? '',
				apply: (address) => {
					if (!link) {
						if (!address) return;
						link = document.createElement('a');
						link.textContent = range.extractContents().textContent;
						range.insertNode(link);
					}
					if (address) link.dataset.href = toHref(address);
					else delete link.dataset.href;
					emit();
				},
			} : null;
			update({ link: target });
		};
		document.addEventListener('selectionchange', handleSelection);
		return () => document.removeEventListener('selectionchange', handleSelection);
	}, [plain]);

	const handleKeyDown = (event: React.KeyboardEvent) => {
		if (event.nativeEvent.isComposing) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			const selection = getSelection();
			if (!onEnter || !selection?.rangeCount) return;
			const range = selection.getRangeAt(0);
			range.deleteContents();
			range.setEndAfter(ref.current!.lastChild ?? ref.current!);
			const rest = document.createElement('div');
			rest.append(range.extractContents());
			last.current = read(ref.current!);
			onEnter(last.current, read(rest));
		}
		if (event.key === 'Backspace' && onBackspace && isAtStart(ref.current!)) {
			event.preventDefault();
			onBackspace(read(ref.current!));
		}
	};

	return (
		<Tag
			ref={ref as React.Ref<any>}
			contentEditable="plaintext-only"
			role="textbox"
			aria-label={label}
			data-placeholder={placeholder}
			onInput={emit}
			onKeyDown={handleKeyDown}
			onFocus={onFocus}
			className={clsx('cursor-text focus-visible:ring-0 [&_a[data-href]]:font-medium [&_a[data-href]]:text-periw empty:before:content-[attr(data-placeholder)] empty:before:text-cloud/80', className)}
		/>
	);
};

export default RichText;
