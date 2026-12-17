'use client';
import clsx from 'clsx';
import { motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

interface MotionProps extends React.ComponentProps<typeof motion.div> {
	focus?: boolean;
}

const reveal = { duration: 0.6, ease: [0.34, 1.35, 0.5, 1] as [number, number, number, number] };
const intentEvents = ['wheel', 'touchstart', 'keydown', 'pointerdown', 'scroll'] as const;

const Motion = ({ children, className, focus, ...props }: MotionProps) => {
	const ref = useRef<HTMLDivElement>(null);
	const inView = useInView(ref, { once: true, amount: 0.2 });
	const [deferred, setDeferred] = useState(false);

	// Everything reveals on load, so crawlers (which never scroll) see the full page.
	// Once a visitor starts scrolling, blocks still below the fold are hidden again
	// and revealed as they scroll into view.
	useEffect(() => {
		const arm = () => {
			intentEvents.forEach((event) => window.removeEventListener(event, arm));
			const element = ref.current;
			if (element && element.getBoundingClientRect().top > window.innerHeight) setDeferred(true);
		};

		intentEvents.forEach((event) => window.addEventListener(event, arm, { passive: true }));
		return () => intentEvents.forEach((event) => window.removeEventListener(event, arm));
	}, []);

	const hidden = { opacity: focus ? 0.5 : 0, filter: 'blur(4px)', y: 32 };
	const shown = { opacity: 1, filter: 'blur(0px)', y: 0 };
	const show = !deferred || inView;

	return (
		<motion.div
			ref={ref}
			initial={hidden}
			animate={show ? shown : hidden}
			transition={show ? reveal : { duration: 0 }}
			className={clsx('flex', className)}
			{...props}>
			{children}
		</motion.div>
	);
};

export default Motion;
