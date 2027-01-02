import dynamic from 'next/dynamic';

// The editor only exists while developing ("npm run edit"). On the live site these are all empty.
const isDev = process.env.NODE_ENV === 'development';
const Nothing = (_: { featured?: boolean }) => null;
const Unchanged = ({ children }: { slug: string; index: number; children: React.ReactNode }) => children;

export const Editor = isDev ? dynamic(() => import('@/components/editor/Editor')) : Nothing;
export const EditButton = isDev ? dynamic(() => import('@/components/editor/Editor').then((module) => module.EditButton)) : Nothing;
export const AddProject = isDev ? dynamic(() => import('@/components/editor/Add').then((module) => module.AddProject)) : Nothing;
export const AddEntry = isDev ? dynamic(() => import('@/components/editor/Add').then((module) => module.AddEntry)) : Nothing;
export const ArticleEditor = isDev ? dynamic(() => import('@/components/editor/ArticleEditor')) : Unchanged;
