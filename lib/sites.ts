// "https://www.youtube.com/watch?v=..." -> "youtube.com". Pages of this site and emails don't have one.
export const getSite = (href = '') => {
	if (!/^https?:/i.test(href) || !URL.canParse(href)) return null;
	const site = new URL(href).hostname.replace(/^www\./, '');
	return site.includes('.') ? site : null;
};
