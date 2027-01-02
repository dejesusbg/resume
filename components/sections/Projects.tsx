import Link, { Anchor, IconText } from '@/components/ui/Link';
import { StatTag, TechTag } from '@/components/ui/Tag';
import { ProjectProps } from '@/i18n/locale';
import { sortByDate, toDateTime, toYear, withIndex } from '@/lib/content';
import { editable } from '@/lib/editable';
import { useTranslations } from 'next-intl';
import Image from 'next/image';

const ProjectCard = ({ link, title, description, imageSrc, stat, tags, date, index }: ProjectProps & { index: number }) => {
	return (
		<li className="py-6 first:pt-0 last:pb-0">
			<div className="relative flex gap-4 group" {...editable(`projects.${index}`)}>
				<div className="flex flex-col items-center w-12 gap-1.5 shrink-0">
					{imageSrc && (
						<Image src={imageSrc} alt="" width={48} height={48} className="group-hover:brightness-105" unoptimized />
					)}
					<time dateTime={toDateTime(date)} className="text-xs/5 font-medium text-cloud/80">{date}</time>
				</div>
				<div className="flex flex-col min-w-0 gap-1.5">
					<h2 className="font-semibold">
						{link ? (
							<Anchor href={link} className="group-hover:text-berry after:absolute after:inset-0">
								<IconText type="out">{title}</IconText>
							</Anchor>
						) : title}
					</h2>
					<p>{description}</p>
					<ul className="flex flex-wrap gap-1.5 pt-1">
						{stat && <StatTag stat={stat} />}
						{tags.map((tag) => <TechTag key={tag} tech={tag} />)}
					</ul>
				</div>
			</div>
		</li>
	);
};

export const Featured = () => {
	const t = useTranslations('projectsPage');
	const projects = useTranslations().raw('projects') as ProjectProps[];

	return (
		<>
			<ul className="divide-y-2 divide-misty">
				{sortByDate(withIndex(projects).filter((project) => project.featured)).map((project) => (
					<ProjectCard key={project.index} {...project} />
				))}
			</ul>
			<Link href="/archive" type="down" className="mt-3">{t('open')}</Link>
		</>
	);
};

interface ArchiveRowProps {
	title: string;
	description: string;
	date: string;
	edit: string;
	children?: React.ReactNode;
}

export const ArchiveRow = ({ title, description, date, edit, children }: ArchiveRowProps) => {
	return (
		<li className="py-4 first:pt-0 last:pb-0">
			<div className="flex gap-4" {...editable(edit)}>
				<time dateTime={toDateTime(date)} className="w-12 pt-0.5 text-sm/[22px] shrink-0 text-cloud/80">{toYear(date)}</time>
				<div className="flex flex-col min-w-0 gap-1">
					<h2 className="font-semibold">{title}</h2>
					<p className="text-sm/[22px]">{description}</p>
					{children}
				</div>
			</div>
		</li>
	);
};

const ProjectLink = ({ href }: { href: string }) => {
	const t = useTranslations('archive');

	if (href.includes('github.com')) return <Link href={href} type="repo" small>{t('source')}</Link>;
	return <Link href={href} type="out" small>{href.includes('hdl.handle.net') ? t('thesis') : t('demo')}</Link>;
};

export const Archive = () => {
	const t = useTranslations('projectsPage');
	const projects = useTranslations().raw('projects') as ProjectProps[];

	return (
		<>
			<Link href="/projects" type="up">{t('close')}</Link>
			<ul className="divide-y-2 divide-misty">
				{sortByDate(withIndex(projects)).map(({ link, index, ...project }) => (
					<ArchiveRow key={index} edit={`projects.${index}`} {...project}>
						{link && <ProjectLink href={link} />}
					</ArchiveRow>
				))}
			</ul>
		</>
	);
};
