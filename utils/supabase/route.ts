import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

const BUCKET_NAME = 'documents';
const DOCX_MIME =
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const PDF_MIME = 'application/pdf';

export async function GET(req: NextRequest) {
    const filePath = req.nextUrl.searchParams.get('path')?.trim();

    if (!filePath || filePath.includes('..')) {
        return NextResponse.json({ error: 'Invalid document path.' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .download(filePath);

    if (error || !data) {
        return NextResponse.json(
            { error: error?.message || 'Document not found.' },
            { status: 404 }
        );
    }

    const lowerPath = filePath.toLowerCase();
    const isPdf = lowerPath.endsWith('.pdf');
    const contentType = isPdf ? PDF_MIME : DOCX_MIME;
    const fileName = filePath.split('/').pop() || (isPdf ? 'cv.pdf' : 'cv.docx');
    const arrayBuffer = await data.arrayBuffer();

    return new NextResponse(arrayBuffer, {
        status: 200,
        headers: {
            'Content-Type': contentType,
            'Content-Disposition': `inline; filename="${fileName.replace(/"/g, '')}"`,
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'private, no-store',
        },
    });
}