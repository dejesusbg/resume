'use client';
import { upload } from '@/components/editor/store';
import { fieldClassName } from '@/components/ui/field';
import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { LuArchive, LuArrowDown, LuArrowLeft, LuArrowUp, LuEye, LuEyeOff, LuPlus, LuStar, LuTrash2, LuUndo2 } from 'react-icons/lu';

const icons = { add: LuPlus, delete: LuTrash2, undo: LuUndo2, star: LuStar, archive: LuArchive, show: LuEye, hide: LuEyeOff, back: LuArrowLeft, up: LuArrowUp, down: LuArrowDown };

interface ActionProps extends React.ComponentProps<'button'> {
	children: string;
	icon?: keyof typeof icons;
	selected?: boolean;
}

// A link-styled button. It never takes the focus away from the text being edited.
export const Action = ({ children, icon, selected, className, ...props }: ActionProps) => {
	const Icon = icon && icons[icon];
	return (
		<button
			type="button"
			onMouseDown={(event) => event.preventDefault()}
			aria-pressed={selected}
			className={clsx('flex items-center gap-1.5 font-semibold lowercase cursor-pointer whitespace-nowrap hocus:text-berry disabled:opacity-50', selected ? 'text-berry' : 'text-periw', className)}
			{...props}>
			{Icon && <Icon size={icon === 'back' ? 16 : 14} />}
			{children}
		</button>
	);
};

// Deleting takes two clicks
export const DeleteAction = ({ children, onDelete }: { children: string; onDelete: () => void }) => {
	const [sure, setSure] = useState(false);
	return <Action icon="delete" onBlur={() => setSure(false)} onMouseLeave={() => setSure(false)} onClick={() => (sure ? onDelete() : setSure(true))}>{sure ? 'yes, delete it' : children}</Action>;
};

export const Label = ({ children }: { children: React.ReactNode }) => <span className="font-semibold">{children}</span>;

export const Divider = () => <hr className="border-t-2 border-misty" />;

export const Hint = ({ children }: { children: React.ReactNode }) => <p className="text-sm/[22px]">{children}</p>;

interface FieldProps {
	id?: string;
	label: string;
	value: string;
	onChange: (value: string) => void;
	multiline?: boolean;
	// Links keep their capitals, everything else is saved in lowercase, as the site shows it
	exact?: boolean;
	placeholder?: string;
	// Returns what is wrong with the value, which then isn't saved
	check?: (value: string) => string | null;
	// How the value comes back after saving, when that isn't exactly what was typed
	normalize?: (value: string) => string;
	autoFocus?: boolean;
	className?: string;
}

export const Field = ({ id, label, value, onChange, multiline, exact, placeholder, check, normalize = (text) => text, autoFocus, className }: FieldProps) => {
	const [draft, setDraft] = useState(value);
	const typed = useRef(value);
	const wasFocused = useRef(false);
	const problem = check?.(draft) ?? null;

	// Someone else changed it: another language, an undo
	useEffect(() => {
		if (value === typed.current) return;
		typed.current = value;
		setDraft(value);
	}, [value]);

	const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		setDraft(event.target.value);
		const next = exact ? event.target.value : event.target.value.toLowerCase();
		if (check?.(next)) return;
		typed.current = normalize(next);
		onChange(next);
	};

	// Starts at the end of the text, ready to keep writing
	const handleFocus = ({ target }: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		if (autoFocus && !wasFocused.current) target.setSelectionRange(target.value.length, target.value.length);
		wasFocused.current = true;
	};

	const props = { id, value: draft, onChange: handleChange, placeholder, autoFocus, onFocus: handleFocus, 'aria-invalid': !!problem, className: clsx(fieldClassName, !exact && 'lowercase', multiline && 'block resize-none field-sizing-content') };

	return (
		<label className={clsx('flex flex-col gap-1.5', className)}>
			<Label>{label}</Label>
			{multiline ? <textarea {...props} /> : <input type="text" spellCheck={!exact} {...props} />}
			{problem && <span role="alert" className="text-sm/[22px] text-berry">{problem}</span>}
		</label>
	);
};

export const checkDate = (value: string) => (/^(0[1-9]|1[0-2])\/\d{2}$/.test(value) ? null : 'like 12/26');

interface ImagePickerProps {
	children: string;
	width: number;
	square?: boolean;
	icon?: keyof typeof icons;
	onPick: (src: string) => void;
}

export const ImagePicker = ({ children, width, square, icon, onPick }: ImagePickerProps) => {
	const input = useRef<HTMLInputElement>(null);

	const handleChange = async () => {
		const file = input.current?.files?.[0];
		if (!file) return;
		const src = await upload(file, { width, square });
		input.current!.value = '';
		if (src) onPick(src);
	};

	return (
		<>
			<input ref={input} type="file" accept="image/*" onChange={handleChange} className="hidden" aria-label={children} />
			<Action icon={icon} onClick={() => input.current?.click()}>{children}</Action>
		</>
	);
};
