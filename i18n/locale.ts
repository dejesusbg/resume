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
	// What it is, like "essay" or "youtube video"
	category?: string;
	line: string;
	// The article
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
	// The line and the article are only in English, whatever the language of the site
	es: Omit<EntryTextProps, 'line' | 'body'>;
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
		mosaic: string;
		missing: string;
		// The switch to the other language, in that language. Its name goes last.
		language: string;
		code: string;
	};
	home: {
		title: string;
		paragraphs: string[];
		contact: string;
		cta: string;
		resume: string;
		credits: string;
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
	contactForm: {
		message: string;
		placeholder: string;
		noContact: string;
		send: string;
		sendAnyway: string;
		sending: string;
		sent: string;
		failed: string;
	};
	mosaicPage: {
		title: string;
		body: string;
		empty: string;
		draft: string;
		back: string;
		english: string;
		next: string;
	};
	projects: ProjectProps[];
	certifications: CertificationProps[];
}
