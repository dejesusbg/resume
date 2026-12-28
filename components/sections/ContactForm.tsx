'use client';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import { fieldClassName } from '@/components/ui/field';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { FormEvent, useState } from 'react';

const ContactForm = () => {
	const t = useTranslations('contactPage');
	const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (status === 'sending') return;
		const data = new FormData(event.currentTarget) as unknown as Record<string, string>;
		setStatus('sending');

		try {
			const response = await fetch('/__forms.html', {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: new URLSearchParams(data).toString(),
			});
			setStatus(response.ok ? 'sent' : 'failed');
		} catch {
			setStatus('failed');
		}
	};

	if (status === 'sent') {
		return <p role="status" tabIndex={-1} ref={(element) => element?.focus()} className="focus-visible:ring-0">{t('sent')}</p>;
	}

	return (
		<form name="contact" method="POST" action="/__forms.html" onSubmit={handleSubmit} className="flex flex-col gap-4">
			<input type="hidden" name="form-name" value="contact" />
			{/* Only bots fill this one in */}
			<input name="bot-field" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
			<label className="flex flex-col gap-1.5">
				<span className="font-semibold">{t('email')}</span>
				<input type="email" name="email" required autoComplete="email" placeholder={t('emailPlaceholder')} className={fieldClassName} />
			</label>
			<label className="flex flex-col gap-1.5">
				<span className="font-semibold">{t('message')}</span>
				<textarea name="message" required rows={5} placeholder={t('messagePlaceholder')} className={clsx(fieldClassName, 'block resize-y min-h-[156px]')} />
			</label>
			<button
				type="submit"
				aria-disabled={status === 'sending'}
				className="w-full font-semibold lowercase transition-colors rounded-lg cursor-pointer h-13 bg-ebony text-frost hocus:bg-periw">
				{t(status === 'sending' ? 'sending' : 'send')}
			</button>
			{status === 'failed' && (
				<div role="alert">
					<MarkdownRaw>{t.raw('failed') as string}</MarkdownRaw>
				</div>
			)}
		</form>
	);
};

export default ContactForm;
