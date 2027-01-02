// What a page is about, in the format search engines read. Nothing shows on the page.
const JsonLd = ({ data }: { data: object }) => (
	<script
		type="application/ld+json"
		dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
	/>
);

export default JsonLd;
