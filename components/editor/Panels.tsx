'use client';
import { getToday } from '@/components/editor/Add';
import { Action, checkDate, DeleteAction, Divider, Field, Hint, ImagePicker, Label } from '@/components/editor/Controls';
import { fromHref, toHref } from '@/components/editor/markdown';
import RichText from '@/components/editor/RichText';
import { Content, publish, save, set, setMosaicTitle, update, useEditor } from '@/components/editor/store';
import { Cover } from '@/components/sections/Mosaic';
import { fieldClassName } from '@/components/ui/field';
import Link from '@/components/ui/Link';
import { CertificationProps, EntryProps, ProjectProps } from '@/i18n/locale';
import { orderEntries } from '@/lib/content';
import { languages, Op } from '@/lib/editor/ops';
import { getSite } from '@/lib/sites';
import clsx from 'clsx';
import { usePathname, useRouter } from 'next/navigation';
import { Fragment, useState } from 'react';

interface PanelProps {
	content: Content;
	locale: 'en' | 'es';
}

const cleanHref = (text: string) => fromHref(toHref(text));
const toTags = (text: string) => text.split(',').map((tag) => tag.trim()).filter(Boolean);
const count = (number: number, one: string, many = `${one}s`) => `${number} ${number === 1 ? one : many}`;

const LinkField = () => {
	const { link, icons, saving } = useEditor();
	if (!link) return <Hint>select any words in the text to link them somewhere.</Hint>;
	const site = getSite(link.href);

	return (
		<>
			<Field key={link.text} label={`“${link.text}” links to`} exact value={fromHref(link.href)} normalize={cleanHref} placeholder="github.com/..." onChange={link.apply} />
			{site && <Action icon={link.icon ? 'hide' : 'show'} className="w-fit" onClick={() => link.setIcon(!link.icon)}>{link.icon ? "hide the site's icon" : "show the site's icon"}</Action>}
			{site && link.icon && !saving && !icons?.[site] && <Hint>{`there is no icon for ${site}, so it only shows the words.`}</Hint>}
		</>
	);
};

export const TextPanel = ({ content, locale, path }: PanelProps & { path: string }) => {
	const keys = path.split('.').map((key) => (/^\d+$/.test(key) ? Number(key) : key));
	const value = keys.reduce<any>((node, key) => node?.[key], content[locale]);
	if (typeof value !== 'string') return null;

	const list = keys.slice(0, -1);
	const index = Number(keys[keys.length - 1]);

	const move = (to: number) => {
		const selected = [...list, to].join('.');
		void save(languages.map((file) => ({ op: 'move', file, path: list, index, to })));
		update({ selected });
		// Keeps it on screen while it moves
		document.querySelector(`[data-edit="${selected}"]`)?.scrollIntoView({ block: 'nearest' });
	};

	return (
		<>
			<div className="flex flex-col gap-1.5">
				<Label>text</Label>
				<RichText key={`${path}.${locale}`} value={value} label="text" placeholder="write something" onChange={(text) => set(locale, keys, text)} focus={end} className={clsx(fieldClassName, 'min-h-13')} />
			</div>
			<LinkField />
			{list[1] === 'paragraphs' && (
				<>
					<div className="flex gap-5">
						<Action icon="up" disabled={index === 0} onClick={() => move(index - 1)}>move up</Action>
						<Action icon="down" disabled={index === content.en.home.paragraphs.length - 1} onClick={() => move(index + 1)}>move down</Action>
					</div>
					<div className="flex gap-5">
						<Action icon="add" onClick={() => {
							void save(languages.map((file) => ({ op: 'insert', file, path: list, index: index + 1, value: '' })));
							update({ selected: [...list, index + 1].join('.') });
						}}>
							add a paragraph
						</Action>
						<DeleteAction key={path} onDelete={() => {
							update({ selected: null });
							void save(languages.map((file) => ({ op: 'remove', file, path: list, index })));
						}}>
							delete
						</DeleteAction>
					</div>
				</>
			)}
		</>
	);
};

const end = { at: 'end' } as const;

export const ItemPanel = ({ content, locale, section, index }: PanelProps & { section: 'projects' | 'certifications'; index: number }) => {
	const item = content[locale][section][index] as (ProjectProps & CertificationProps) | undefined;
	if (!item) return null;

	const isProject = section === 'projects';
	const setText = (key: string, value?: string | string[]) => set(locale, [section, index, key], value);
	const setBoth = (key: string, value?: string | boolean, now?: boolean) => set('both', [section, index, key], value, now);

	return (
		<Fragment key={`${section}.${index}.${locale}`}>
			<Field label="description" multiline autoFocus value={item.description} onChange={(text) => setText('description', text)} />
			{isProject && (
				<>
					<Field label="highlight" value={item.stat ?? ''} placeholder="the tag with the star, if it has one" onChange={(text) => setText('stat', text || undefined)} />
					<Field label="tags" value={item.tags.join(', ')} normalize={(text) => toTags(text).join(', ')} placeholder="separated, by, commas" onChange={(text) => setText('tags', toTags(text))} />
				</>
			)}
			<Divider />
			<Hint>the rest is the same in both languages, so you only set it once.</Hint>
			<Field label="title" value={item.title} check={(text) => (text.trim() ? null : 'it needs a title')} onChange={(text) => setBoth('title', text)} />
			<div className="flex gap-4">
				<Field className="grow" label="link" exact value={fromHref(item.link)} normalize={cleanHref} onChange={(text) => setBoth('link', toHref(text) || undefined)} />
				<Field className="w-26 shrink-0" label="date" value={item.date} check={checkDate} onChange={(text) => setBoth('date', text)} />
			</div>
			{isProject && (
				<div className="flex flex-col gap-1.5">
					<Label>icon</Label>
					<div className="flex items-center gap-3">
						{item.imageSrc && <img src={item.imageSrc} alt="" className="size-12" />}
						<ImagePicker width={512} square onPick={(src) => setBoth('imageSrc', src, true)}>{item.imageSrc ? 'change' : 'choose an image'}</ImagePicker>
					</div>
				</div>
			)}
			<div className="flex gap-5">
				{isProject && (
					<Action icon={item.featured ? 'archive' : 'star'} onClick={() => setBoth('featured', item.featured ? undefined : true, true)}>
						{item.featured ? 'move to archive' : 'make featured'}
					</Action>
				)}
				<DeleteAction key={index} onDelete={() => {
					update({ selected: null });
					void save(languages.map((file) => ({ op: 'remove', file, path: [section], index })));
				}}>
					{isProject ? 'delete project' : 'delete certification'}
				</DeleteAction>
			</div>
		</Fragment>
	);
};

const toSlug = (title: string) => title.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export const EntryPanel = ({ content, locale, slug }: PanelProps & { slug: string }) => {
	const { article, link } = useEditor();
	const router = useRouter();
	const pathname = usePathname();
	const [hint, setHint] = useState<string | null>(null);
	const position = content.mosaic.findIndex((entry) => entry.slug === slug);
	const entry: EntryProps | undefined = content.mosaic[position];
	if (!entry) return null;

	const isArticle = entry.link === undefined;
	// On its own page, the title and the text are edited in place
	const isOpen = pathname === `/mosaic/${slug}`;
	const text = entry[locale];
	const show = async () => {
		const { title, line, body } = entry.en;
		if (!title || !line || (isArticle ? !body : entry.link === 'https://')) {
			setHint(`it needs a title, one line for mosaic and ${isArticle ? 'some text' : 'a link'} first.`);
			return;
		}
		setHint(null);

		// Once it has been on the site, its address and its date stay the same
		const taken = content.mosaic.filter((other) => other !== entry).map((other) => other.slug);
		let address = entry.published ? slug : toSlug(title) || slug;
		for (let number = 2; taken.includes(address); number++) address = `${toSlug(title)}-${number}`;

		const ops: Op[] = [
			{ op: 'set', file: 'mosaic', path: [position, 'slug'], value: address },
			{ op: 'set', file: 'mosaic', path: [position, 'date'], value: entry.published ?? getToday(true) },
			{ op: 'set', file: 'mosaic', path: [position, 'published'] },
			// The last one published goes first in its day. One that was already on the site keeps its place too.
			...(entry.published ? [] : [{ op: 'move' as const, file: 'mosaic' as const, path: [], index: position, to: 0 }]),
		];
		const saved = await save(ops, true);
		if (!saved || address === slug) return;
		if (isOpen) router.replace(`/mosaic/${address}`);
		else update({ selected: `mosaic.${address}` });
	};

	const hide = () => save([
		{ op: 'set', file: 'mosaic', path: [position, 'published'], value: entry.date },
		{ op: 'set', file: 'mosaic', path: [position, 'date'], value: null },
	], true);

	return (
		<Fragment key={`${slug}.${locale}`}>
			{isOpen ? (
				<>
					<p>click anywhere in the article and type, the title too. articles are only in english, so there is nothing to translate.</p>
					<div className="flex flex-col gap-1.5">
						<Label>add to the article</Label>
						<div className="flex flex-wrap gap-x-5 gap-y-1.5">
							<Action icon="add" onClick={() => article?.add('h2')}>subheading</Action>
							<Action icon="add" onClick={() => article?.add('quote')}>quote</Action>
							<Action icon="add" onClick={() => article?.add('li')}>list</Action>
							<ImagePicker icon="add" width={1600} onPick={(src) => article?.add('img', src)}>image</ImagePicker>
						</div>
					</div>
					<LinkField />
					<Divider />
				</>
			) : isArticle && <Link href={`/mosaic/${slug}`}>open the article</Link>}
			<Field label="category" value={text.category ?? ''} placeholder="essay, youtube video..." onChange={(value) => set('mosaic', [position, locale, 'category'], value)} />
			<Divider />
			<Hint>the rest is the same in both languages, so you only set it once.</Hint>
			{!isOpen && <Field label="title" value={text.title} check={(value) => (value.trim() ? null : 'it needs a title')} onChange={(value) => setMosaicTitle(position, value)} />}
			<Field label="one line for mosaic" multiline autoFocus={!isOpen} value={entry.en.line} onChange={(value) => set('mosaic', [position, 'en', 'line'], value)} />
			{!isOpen && !isArticle && (
				<Field label="link" exact value={fromHref(entry.link)} normalize={cleanHref} onChange={(value) => set('mosaic', [position, 'link'], toHref(value) || 'https://')} />
			)}
			<div className="flex flex-col gap-1.5">
				<Label>image</Label>
				<div className="flex items-center gap-3">
					<Cover image={entry.image} index={orderEntries(content.mosaic).indexOf(entry)} className="w-36" iconClassName="size-7" />
					<ImagePicker width={1600} onPick={(src) => set('mosaic', [position, 'image'], src, true)}>change</ImagePicker>
				</div>
			</div>
			<div className="flex gap-5">
				{entry.date ? <Action icon="hide" onClick={hide}>back to draft</Action> : <Action icon="show" onClick={show}>show on the site</Action>}
				<DeleteAction key={slug} onDelete={async () => {
					const saved = await save([{ op: 'remove', file: 'mosaic', path: [], index: position }]);
					if (!saved) return;
					update({ selected: null });
					if (isOpen) router.replace('/mosaic');
				}}>
					{isArticle ? 'delete article' : 'delete link'}
				</DeleteAction>
			</div>
			{hint && <Hint>{hint}</Hint>}
		</Fragment>
	);
};

const buttonClassName = 'w-full h-13 rounded-lg font-semibold lowercase cursor-pointer bg-ebony text-frost hocus:bg-periw disabled:opacity-50 disabled:pointer-events-none';

export const Status = () => {
	const { changes, saving, error } = useEditor();
	const total = changes?.list.length ?? 0;
	const drafts = changes?.drafts ?? 0;
	const news = total ? `${count(total, 'change')} ${total === 1 ? "isn't" : "aren't"} live yet.` : drafts ? 'only drafts changed.' : 'nothing new to publish.';

	return (
		<div className="flex flex-col gap-4">
			<Divider />
			<p role="status" className={clsx('text-sm/[22px]', error && 'text-berry')}>{error ? `that wasn't saved: ${error}` : saving ? 'saving...' : `saved on your mac. ${news}`}</p>
			{total + drafts > 0 && <button type="button" className={buttonClassName} onClick={() => update({ view: 'publish', error: null })}>see changes</button>}
		</div>
	);
};

export const PublishPanel = () => {
	const { changes, blocked, waiting = 0, saving, error } = useEditor();
	const [done, setDone] = useState(false);
	if (!changes) return null;

	const { list, untranslated, drafts } = changes;
	const isEmpty = !list.length && !drafts && !waiting;

	return (
		<>
			<Action icon="back" className="w-fit" onClick={() => update({ view: 'edit', error: null })}>keep editing</Action>
			<h2 className="font-semibold">{list.length ? `${count(list.length, 'change')} to publish` : 'nothing new to publish'}</h2>
			{list.map(({ title, now, before, undo }, index) => (
				<Fragment key={`${title}.${index}`}>
					<div className="flex flex-col gap-1.5">
						<div className="flex justify-between gap-3">
							<h3 className="font-semibold">{title}</h3>
							<Action icon="undo" disabled={saving} onClick={() => save(undo, true)}>undo</Action>
						</div>
						<p className="wrap-anywhere">{now}</p>
						<p className="text-sm/[22px] wrap-anywhere">{before}</p>
					</div>
					<Divider />
				</Fragment>
			))}
			{untranslated.length > 0 && <Hint>español still needs {untranslated.join('; ')}. you can publish anyway.</Hint>}
			{drafts > 0 && <Hint>{count(drafts, 'draft')} will be on github too, where anyone can find {drafts === 1 ? 'it' : 'them'}, but not on the site.</Hint>}
			{waiting > 0 && <Hint>{count(waiting, 'earlier commit')} on this mac will go out too.</Hint>}
			<button type="button" className={buttonClassName} disabled={!!blocked || saving || isEmpty} onClick={async () => setDone(await publish())}>
				{saving ? 'publishing...' : 'publish'}
			</button>
			<p role="status" className={clsx('text-sm/[22px]', error && 'text-berry')}>
				{error ? `that didn't work: ${error}` : blocked ?? (done && isEmpty ? 'published. dejesusbg.me updates in a minute or two.' : 'this goes to github, then netlify updates dejesusbg.me.')}
			</p>
		</>
	);
};
