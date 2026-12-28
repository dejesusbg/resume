'use client';
import { Action } from '@/components/editor/Controls';
import { save, update, useEditor } from '@/components/editor/store';
import { EntryProps, ProjectProps } from '@/i18n/locale';
import { languages } from '@/lib/editor/ops';
import { useRouter } from 'next/navigation';

// "12/26" for projects, and "12/28/26" for mosaic
export const getToday = (withDay = false) => {
	const today = new Date();
	const parts = [today.getMonth() + 1, ...(withDay ? [today.getDate()] : []), today.getFullYear() % 100];
	return parts.map((part) => String(part).padStart(2, '0')).join('/');
};

const numbered = (name: string, taken: string[]) => {
	let result = name;
	for (let number = 2; taken.includes(result); number++) result = `${name} ${number}`;
	return result;
};

export const AddProject = ({ featured }: { featured?: boolean }) => {
	const { on, content } = useEditor();
	if (!on || !content) return null;

	const handleAdd = async () => {
		const title = numbered('new project', content.en.projects.map((project) => project.title));
		const value: ProjectProps = { title, description: '', tags: [], ...(featured ? { featured } : {}), date: getToday() };
		await save(languages.map((file) => ({ op: 'insert', file, path: ['projects'], index: 0, value })));
		update({ selected: 'projects.0', view: 'edit' });
	};

	return <Action icon="add" onClick={handleAdd}>add a project</Action>;
};

export const AddEntry = () => {
	const { on, content } = useEditor();
	const router = useRouter();
	if (!on || !content) return null;

	const handleAdd = async (type: 'article' | 'link') => {
		const slug = numbered(`new ${type}`, content.mosaic.map((entry) => entry.slug.replaceAll('-', ' '))).replaceAll(' ', '-');
		const text = { title: `new ${type}`, line: '' };
		const value: EntryProps = { slug, date: null, ...(type === 'link' ? { link: 'https://' } : {}), en: text, es: text };
		const saved = await save([{ op: 'insert', file: 'mosaic', path: [], index: 0, value }]);
		if (!saved) return;
		if (type === 'article') router.push(`/mosaic/${slug}`);
		else update({ selected: `mosaic.${slug}`, view: 'edit' });
	};

	return (
		<div className="flex flex-wrap gap-x-5">
			<Action icon="add" onClick={() => handleAdd('article')}>add an article</Action>
			<Action icon="add" onClick={() => handleAdd('link')}>add a link</Action>
		</div>
	);
};
