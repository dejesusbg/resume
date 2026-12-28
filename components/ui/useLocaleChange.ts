'use client';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

const useLocaleChange = () => {
	const router = useRouter();
	const [_, startTransition] = useTransition();

	return (locale: string) => startTransition(() => {
		document.cookie = `locale=${locale}; path=/; max-age=${60 * 60 * 24 * 365}`;
		router.refresh();
	});
};

export default useLocaleChange;
