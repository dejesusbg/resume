import { useTranslations } from 'next-intl';

export default function NotFoundPage() {
	return (
		<>
			<h1 className="font-semibold text-[30px]/[38px] tracking-tighter text-ebony">404</h1>
			<p>{useTranslations('nav')('missing')}</p>
		</>
	);
}
