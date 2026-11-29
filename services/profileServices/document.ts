import { createClient } from '@/utils/supabase/client';

const BUCKET_NAME = 'documents';
const ALLOWED_MIME_TYPES: Record<string, string> = {
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.pdf': 'application/pdf',
};

function getSupabase() {
    return createClient();
}

export function getDocumentExtension(file: File): '.docx' | '.pdf' | null {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.docx')) return '.docx';
    if (lower.endsWith('.pdf')) return '.pdf';
    if (file.type === ALLOWED_MIME_TYPES['.docx']) return '.docx';
    if (file.type === ALLOWED_MIME_TYPES['.pdf']) return '.pdf';
    return null;
}

export async function uploadDocument(file: File, folder = 'cv-files'): Promise<{
    path: string;
    fileName: string;
    publicUrl: string;
}> {
    const ext = getDocumentExtension(file);
    if (!ext) {
        throw new Error('Only .docx and .pdf files are allowed.');
    }

    const supabase = getSupabase();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${folder}/${Date.now()}_${safeName}`;

    const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, file, {
            contentType: ALLOWED_MIME_TYPES[ext],
            upsert: false,
        });

    if (error) {
        throw new Error('Failed to upload document: ' + error.message);
    }

    const { data: urlData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(data.path);

    return {
        path: data.path,
        fileName: file.name,
        publicUrl: urlData.publicUrl,
    };
}

export async function downloadDocument(filePath: string, downloadName?: string): Promise<void> {
    const supabase = getSupabase();
    const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .download(filePath);

    if (error || !data) {
        throw new Error('Failed to download document: ' + (error?.message || 'File not found'));
    }

    const isPdf = filePath.toLowerCase().endsWith('.pdf');
    const mime = isPdf ? ALLOWED_MIME_TYPES['.pdf'] : ALLOWED_MIME_TYPES['.docx'];
    const blob = new Blob([data], { type: mime });

    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = downloadName || filePath.split('/').pop() || (isPdf ? 'resume.pdf' : 'resume.docx');
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(url);
}

export async function deleteDocument(filePath: string): Promise<void> {
    const supabase = getSupabase();
    const { error } = await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    if (error) {
        throw new Error('Failed to delete document: ' + error.message);
    }
}