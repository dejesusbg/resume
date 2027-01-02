'use client';
import { Action, Hint } from '@/components/editor/Controls';
import { EntryPanel, ItemPanel, PublishPanel, Status, TextPanel } from '@/components/editor/Panels';
import { onSaved, reload, saveBeforeLeaving, setOn, start, update, useEditor, watchScreen } from '@/components/editor/store';
import useLocaleChange from '@/components/ui/useLocaleChange';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export const EditButton = () => {
	const { canEdit, on } = useEditor();
	if (!canEdit || on) return null;
	return <Action className="absolute top-6 right-6 sm:top-[50px] sm:right-[50px]" onClick={() => setOn(true)}>edit</Action>;
};

const Editor = () => {
	const { canEdit, on, content, selected, view } = useEditor();
	const locale = useLocale() as 'en' | 'es';
	const changeLocale = useLocaleChange();
	const pathname = usePathname();
	const router = useRouter();

	useEffect(() => {
		start();
		const stopWatching = watchScreen();
		window.addEventListener('hashchange', start);
		window.addEventListener('focus', reload);
		window.addEventListener('pagehide', saveBeforeLeaving);
		return () => {
			stopWatching();
			window.removeEventListener('hashchange', start);
			window.removeEventListener('focus', reload);
			window.removeEventListener('pagehide', saveBeforeLeaving);
		};
	}, []);

	useEffect(() => onSaved(() => router.refresh()), [router]);

	// An article is always open for editing on its own page
	useEffect(() => {
		const slug = pathname.match(/^\/mosaic\/(.+)$/)?.[1];
		update({ selected: slug ? `mosaic.${slug}` : null, link: null });
	}, [pathname, on]);

	useEffect(() => update({ link: null }), [selected, locale]);

	// Clicking something on the page opens it here instead of following its link
	useEffect(() => {
		if (!on) return;
		const handleClick = (event: MouseEvent) => {
			const key = (event.target as Element).closest<HTMLElement>('[data-edit]')?.dataset.edit;
			if (!key) return;
			event.preventDefault();
			event.stopPropagation();
			update({ selected: key, view: 'edit' });
		};
		window.addEventListener('click', handleClick, true);
		return () => window.removeEventListener('click', handleClick, true);
	}, [on]);

	if (!canEdit || !on) return null;

	const [kind, ...rest] = selected?.split('.') ?? [];

	return (
		<>
			<style>{`
				[data-edit] { border-radius: 8px; cursor: pointer; outline-offset: 10px; scroll-margin: 50px; }
				li > [data-edit] { outline: 2px solid var(--color-misty); }
				li:has(> [data-edit]) { border-color: transparent; }
				li:has(> [data-edit]):not(:first-child) { padding-top: 16px; }
				li:has(> [data-edit]):not(:last-child) { padding-bottom: 16px; }
				[role=textbox] a[style]::before { content: ''; display: inline-block; width: 15px; height: 15px; margin: 0 0.3em 3px; vertical-align: middle; border-radius: 4px; background: var(--icon) center / contain no-repeat; }
				[data-edit]:hover { outline: 2px solid color-mix(in srgb, var(--color-periw) 40%, transparent); }
				${selected ? `[data-edit=${JSON.stringify(selected)}] { outline: 2px solid var(--color-periw) !important; }` : ''}
			`}</style>
			<aside aria-label="editor" className="fixed inset-y-0 right-0 z-20 flex flex-col gap-5 *:shrink-0 w-[540px] p-[50px] overflow-y-auto overscroll-contain [scrollbar-width:none] border-l-2 border-misty bg-frost">
				{view === 'publish' ? <PublishPanel /> : (
					<>
						<div className="flex gap-5">
							<Action selected={locale === 'en'} onClick={() => changeLocale('en')}>english</Action>
							<Action selected={locale === 'es'} onClick={() => changeLocale('es')}>español</Action>
							<Action className="ml-auto" onClick={() => setOn(false)}>close</Action>
						</div>
						{content && (
							kind === 'projects' || kind === 'certifications' ? <ItemPanel content={content} locale={locale} section={kind} index={Number(rest[0])} />
								: kind === 'mosaic' ? <EntryPanel content={content} locale={locale} slug={rest.join('.')} />
									: selected ? <TextPanel content={content} locale={locale} path={selected} />
										: <Hint>click any text on the page to change it.</Hint>
						)}
						<Status />
					</>
				)}
			</aside>
		</>
	);
};

export default Editor;
