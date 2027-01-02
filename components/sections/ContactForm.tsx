'use client';
import MarkdownRaw from '@/components/ui/MarkdownRaw';
import { fieldClassName } from '@/components/ui/field';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { FormEvent, useState } from 'react';

const emailPattern = /[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/i;
// An email, a @username, a link or a phone number
const contactPattern = /@\w|https?:|www\.|\w\.[a-z]{2,}\/|\d(?:[\s().+-]?\d){6,}/i;

const ContactForm = () => {
	const t = useTranslations('contactForm');
	const [status, setStatus] = useState<'idle' | 'noContact' | 'sending' | 'sent' | 'failed'>('idle');

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (status === 'sending') return;
		const data = new FormData(event.currentTarget);
		const message = String(data.get('message'));
		// Asks for a way to write back once. The second time, it goes as it is.
		if (status !== 'noContact' && !contactPattern.test(message)) return setStatus('noContact');

		// Lets me answer with "reply" in my inbox
		data.set('email', message.match(emailPattern)?.[0] ?? '');
		setStatus('sending');

		try {
			const response = await fetch('/__forms.html', {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
				body: new URLSearchParams(data as unknown as Record<string, string>).toString(),
			});
			setStatus(response.ok ? 'sent' : 'failed');
		} catch {
			setStatus('failed');
		}
	};

	if (status === 'sent') {
		return <p id="contact" role="status" tabIndex={-1} ref={(element) => element?.focus()} className="focus-visible:ring-0">{t('sent')}</p>;
	}

	return (
		<form id="contact" name="contact" method="POST" action="/__forms.html" onSubmit={handleSubmit} className="flex flex-col gap-4 scroll-mt-24">
			<input type="hidden" name="form-name" value="contact" />
			{/* Only bots fill this one in */}
			<input name="bot-field" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
			<textarea
				name="message"
				required
				rows={3}
				aria-label={t('message')}
				placeholder={t('placeholder')}
				onChange={({ target }) => status === 'noContact' && contactPattern.test(target.value) && setStatus('idle')}
				className={clsx(fieldClassName, 'block resize-none')}
			/>
			{status === 'noContact' && <p role="alert">{t('noContact')}</p>}
			<button
				type="submit"
				aria-disabled={status === 'sending'}
				className="w-full font-semibold lowercase transition-colors rounded-lg cursor-pointer h-13 bg-ebony text-frost hocus:bg-periw">
				{t(status === 'sending' ? 'sending' : status === 'noContact' ? 'sendAnyway' : 'send')}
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
