export const locales = ['en', 'es'];
export const defaultLocale = 'en';

export interface ProjectProps {
	title: string;
	description: string;
	stat?: string;
	link?: string;
	imageSrc?: string;
	tags: string[];
	featured?: boolean;
	date: string;
}

export interface CertificationProps {
	title: string;
	description: string;
	issuer: string;
	tags: string[];
	link: string;
	date: string;
}

export interface EntryTextProps {
	title: string;
	line: string;
	body?: string;
}

export interface EntryProps {
	slug: string;
	date: string | null;
	// The date it had before it went back to being a draft
	published?: string;
	link?: string;
	image?: string;
	en: EntryTextProps;
	es: EntryTextProps;
}

export interface MetaProps {
	title: string;
	description: string;
	short: string;
	jobTitle: string;
	alt: string;
	projectsTitle: string;
	projectsDescription: string;
	archiveTitle: string;
	archiveDescription: string;
	certificationsTitle: string;
	certificationsDescription: string;
	contactTitle: string;
	contactDescription: string;
	mosaicTitle: string;
	mosaicDescription: string;
	keywords: string[];
	thumbnail: string;
}

export interface MessagesProps {
	meta: MetaProps;
	nav: {
		label: string;
		skip: string;
		home: string;
		projects: string;
		contact: string;
		mosaic: string;
		missing: string;
	};
	home: {
		title: string;
		paragraphs: string[];
		contact: string;
		cta: string;
		resume: string;
		credits: string;
		language: string;
		code: string;
	};
	projectsPage: {
		title: string;
		body: string;
		open: string;
		close: string;
	};
	archive: {
		heading: string;
		source: string;
		demo: string;
		thesis: string;
	};
	certificationsPage: {
		title: string;
		verify: string;
	};
	contactPage: {
		title: string;
		body: string;
		email: string;
		emailPlaceholder: string;
		message: string;
		messagePlaceholder: string;
		send: string;
		sending: string;
		sent: string;
		failed: string;
		postscript: string;
	};
	mosaicPage: {
		title: string;
		body: string;
		empty: string;
		draft: string;
		back: string;
		next: string;
	};
	badge: {
		alt: string;
		texture: string;
		model: string;
		loading: string;
	};
	projects: ProjectProps[];
	certifications: CertificationProps[];
}
