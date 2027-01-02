'use client';

// Glides down to a part of the same page. It only lasts for that click, so going back is still instant
const GlideAnchor = (props: React.ComponentProps<'a'>) => {
	const handleClick = () => {
		const { style } = document.documentElement;
		style.scrollBehavior = 'smooth';
		setTimeout(() => { style.scrollBehavior = ''; }, 1000);
	};

	return <a onClick={handleClick} {...props} />;
};

export default GlideAnchor;
