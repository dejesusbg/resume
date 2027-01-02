// The site keeps text as Markdown. The editor only shows words and links, so these go back and forth.
// [words](address "icon") is a link that shows the icon of its site.
// Words are saved in lowercase, as the site shows them. Addresses keep their capitals.
const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);
const escapeMarkdown = (text: string) => text.replace(/[\\`*_[\]<]/g, '\\$&');
const unescapeMarkdown = (text: string) => text.replace(/\\([\\`*_[\]<#>+\-.])/g, '$1');

export const toHtml = (markdown: string) => {
	const links = /\[((?:\\.|[^\]\\])+)\]\(([^)\s]+)( "icon")?\)/g;
	let html = '';
	let end = 0;
	for (const match of markdown.matchAll(links)) {
		html += escapeHtml(unescapeMarkdown(markdown.slice(end, match.index)));
		html += `<a data-href="${escapeHtml(match[2])}"${match[3] ? ' data-icon' : ''}>${escapeHtml(unescapeMarkdown(match[1]))}</a>`;
		end = match.index + match[0].length;
	}
	return html + escapeHtml(unescapeMarkdown(markdown.slice(end)));
};

const read = (node: Node): string => {
	if (node.nodeType === Node.TEXT_NODE) return escapeMarkdown((node.textContent ?? '').replace(/[\u00a0\n]/g, ' ').toLowerCase());
	if (node.nodeName === 'BR') return ' ';
	const inside = [...node.childNodes].map(read).join('');
	const { href, icon } = node instanceof HTMLElement && node.nodeName === 'A' ? node.dataset : {};
	return href && inside.trim() ? `[${inside}](${href}${icon === undefined ? '' : ' "icon"'})` : inside;
};

// A "#", ">" or "1." only means something in Markdown at the start of a line
export const toMarkdown = (node: Node) => read(node).trim().replace(/^(#|>|[-+](?= )|\d+(?=\. ))/, (start) => (/\d/.test(start) ? start : `\\${start}`)).replace(/^(\d+)\. /, '$1\\. ');

// What people type or paste as an address
export const toHref = (text: string) => {
	const href = text.trim().replace(/[\s()]/g, encodeURIComponent).replace(/\(/g, '%28').replace(/\)/g, '%29');
	if (!href || /^([a-z]+:|\/|#)/i.test(href)) return href;
	return /^[^/]+@[^/]+\.[^/]+$/.test(href) ? `mailto:${href}` : `https://${href}`;
};

export const fromHref = (href = '') => href.replace(/^(https:\/\/|mailto:)/, '');

export interface Block {
	id: number;
	type: 'p' | 'h2' | 'img' | 'li' | 'quote';
	text: string;
	src?: string;
	// Who said a quote
	source?: string;
}

let lastId = 0;
export const createBlock = (type: Block['type'], text = '', src?: string): Block => ({ id: ++lastId, type, text, src });

export const toBlocks = (body = ''): Block[] => {
	const blocks = body.split(/\n{2,}/).filter((text) => text.trim()).flatMap((text) => {
		const image = text.match(/^!\[.*?\]\((\S+?)(?: "(.*)")?\)$/);
		if (image) return createBlock('img', (image[2] ?? '').replace(/\\"/g, '"'), image[1]);
		if (text.startsWith('- ')) return text.split(/\n(?=- )/).map((item) => createBlock('li', item.slice(2)));
		if (text.startsWith('>')) {
			const [quote, source] = text.replace(/^> ?/gm, '').split(/\n{2,}/);
			return { ...createBlock('quote', quote), source };
		}
		return text.startsWith('## ') ? createBlock('h2', text.slice(3)) : createBlock('p', text);
	});
	return blocks.length ? blocks : [createBlock('p')];
};

const toText = ({ type, text, src, source }: Block) => {
	if (type === 'h2') return `## ${text}`;
	if (type === 'li') return `- ${text}`;
	if (type === 'quote') return `> ${text}${source ? `\n>\n> ${source}` : ''}`;
	if (type === 'p') return text;
	const caption = text.replace(/"/g, '\\"');
	return `![${text.replace(/[[\]]/g, '')}](${src}${caption ? ` "${caption}"` : ''})`;
};

export const toBody = (blocks: Block[]) => blocks
	.filter(({ type, text }) => type === 'img' || text)
	// The items of a list go together, everything else has a line in between
	.reduce((body, block, order, all) => {
		const gap = !order ? '' : block.type === 'li' && all[order - 1].type === 'li' ? '\n' : '\n\n';
		return body + gap + toText(block);
	}, '');
