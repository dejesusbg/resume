import { isAllowed, load, publish, save, saveImage } from '@/lib/editor/server';
import { NextRequest, NextResponse } from 'next/server';

// Next only picks up ".dev.ts" files while developing (see next.config.ts), so this never reaches the live site.
const handle = async (request: NextRequest, task: () => Promise<unknown>) => {
	if (!(await isAllowed(request.headers.get('x-editor-key')))) return NextResponse.json({ error: 'not allowed' }, { status: 403 });
	try {
		return NextResponse.json(await task());
	} catch (error) {
		return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 400 });
	}
};

export const GET = (request: NextRequest) => handle(request, load);

export const POST = (request: NextRequest) => handle(request, async () => {
	const { ops } = await request.json();
	return ops === 'publish' ? publish() : save(ops);
});

export const PUT = (request: NextRequest) => handle(request, async () => ({ src: await saveImage(new Uint8Array(await request.arrayBuffer())) }));
