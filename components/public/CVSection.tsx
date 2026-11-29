'use client';

import { useState, useEffect, useRef } from 'react';
import {
    FileText,
    ArrowUpRight,
    X,
    ExternalLink,
    Download,
    Loader2,
} from 'lucide-react';
import { CVData } from '@/types';
import { createClient } from '@/utils/supabase/client';
import { downloadDocument } from '@/services/profileServices/document';

interface CVSectionProps {
    cvData: CVData;
    isDarkMode: boolean;
}

interface StoredCVDocument {
    path: string;
    fileName: string;
    publicUrl?: string;
}

const BUCKET_NAME = 'documents';
const CV_FOLDER = 'cv-files';

function formatDisplayFileName(rawName: string): string {
    const withoutTimestamp = rawName.replace(/^\d+[_-]/, '');
    return withoutTimestamp.replace(/_/g, ' ') || rawName;
}

export default function CVSection({ cvData, isDarkMode }: CVSectionProps) {
    const [uploadedDoc, setUploadedDoc] = useState<StoredCVDocument | null>(null);
    const [isViewerOpen, setIsViewerOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isLoadingPreview, setIsLoadingPreview] = useState(false);
    const [previewBlobUrl, setPreviewBlobUrl] = useState<string>('');
    const [previewError, setPreviewError] = useState<string>('');
    const [pageCount, setPageCount] = useState<number>(0);

    const canvasContainerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        let active = true;

        async function resolveDocument() {
            try {
                const saved = window.localStorage.getItem('app_cv_document');
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (parsed?.path) {
                        if (active) setUploadedDoc(parsed);
                        return;
                    }
                }
            } catch {
                // Ignore storage read errors
            }

            try {
                const supabase = createClient();
                const { data: files, error } = await supabase.storage
                    .from(BUCKET_NAME)
                    .list(CV_FOLDER, {
                        limit: 20,
                        sortBy: { column: 'created_at', order: 'desc' },
                    });

                if (error || !files || !active) return;

                const validDocs = files.filter((item) => {
                    const lower = item.name.toLowerCase();
                    return (
                        item.name &&
                        !item.name.startsWith('.') &&
                        (lower.endsWith('.pdf') || lower.endsWith('.docx'))
                    );
                });

                if (validDocs.length === 0) return;

                const latest = [...validDocs].sort((a, b) => {
                    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
                    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
                    if (timeB !== timeA) return timeB - timeA;
                    return b.name.localeCompare(a.name);
                })[0];

                if (active && latest) {
                    setUploadedDoc({
                        path: `${CV_FOLDER}/${latest.name}`,
                        fileName: formatDisplayFileName(latest.name),
                    });
                }
            } catch {
                // Ignore bucket list errors
            }
        }

        resolveDocument();

        return () => {
            active = false;
        };
    }, []);

    const rawFileName =
        uploadedDoc?.fileName || uploadedDoc?.path?.split('/').pop() || 'Curriculum Vitae';
    const lowerName = rawFileName.toLowerCase();
    const lowerPath = uploadedDoc?.path?.toLowerCase() || '';

    const isPdf = lowerName.endsWith('.pdf') || lowerPath.endsWith('.pdf');
    const isDocx = lowerName.endsWith('.docx') || lowerPath.endsWith('.docx');

    const saveFileName = isPdf
        ? rawFileName.toLowerCase().endsWith('.pdf')
            ? rawFileName
            : `${rawFileName}.pdf`
        : rawFileName;

    useEffect(() => {
        let objectUrl = '';
        let active = true;

        async function renderPdfToCanvas() {
            if (!isViewerOpen || !uploadedDoc?.path || !isPdf) {
                setPreviewBlobUrl('');
                setPreviewError('');
                setPageCount(0);
                if (canvasContainerRef.current) {
                    canvasContainerRef.current.innerHTML = '';
                }
                return;
            }

            setIsLoadingPreview(true);
            setPreviewError('');
            setPageCount(0);

            try {
                const supabase = createClient();
                const { data, error } = await supabase.storage
                    .from(BUCKET_NAME)
                    .download(uploadedDoc.path);

                if (error || !data) {
                    throw new Error(error?.message || 'Unable to load PDF document.');
                }

                const pdfBlob = new Blob([data], { type: 'application/pdf' });
                objectUrl = window.URL.createObjectURL(pdfBlob);

                if (!active) return;
                setPreviewBlobUrl(objectUrl);

                const pdfjsLib = await import('pdfjs-dist');
                if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
                }

                const arrayBuffer = await data.arrayBuffer();
                const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
                const pdfDoc = await loadingTask.promise;

                if (!active) return;
                setPageCount(pdfDoc.numPages);

                if (canvasContainerRef.current) {
                    canvasContainerRef.current.innerHTML = '';

                    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
                        if (!active) return;

                        const page = await pdfDoc.getPage(pageNum);
                        const containerWidth = canvasContainerRef.current.clientWidth || 760;
                        const unscaledViewport = page.getViewport({ scale: 1 });
                        const targetWidth = Math.min(containerWidth - 16, 860);
                        const scale = Math.max(targetWidth / unscaledViewport.width, 0.8);
                        const viewport = page.getViewport({ scale });

                        const dpr = Math.min(window.devicePixelRatio || 1, 2);
                        const canvas = document.createElement('canvas');
                        const context = canvas.getContext('2d');

                        if (!context) continue;

                        canvas.width = Math.floor(viewport.width * dpr);
                        canvas.height = Math.floor(viewport.height * dpr);
                        canvas.style.width = `${Math.floor(viewport.width)}px`;
                        canvas.style.height = `${Math.floor(viewport.height)}px`;
                        canvas.className =
                            'rounded-xl border border-[#262626] bg-white shadow-md mx-auto block select-none';

                        context.setTransform(dpr, 0, 0, dpr, 0, 0);

                        await page.render({
                            canvasContext: context,
                            viewport,
                            canvas,
                        }).promise;

                        if (!active || !canvasContainerRef.current) return;
                        canvasContainerRef.current.appendChild(canvas);
                    }
                }
            } catch (err: any) {
                if (active) {
                    setPreviewError(err?.message || 'Failed to render PDF preview.');
                }
            } finally {
                if (active) {
                    setIsLoadingPreview(false);
                }
            }
        }

        renderPdfToCanvas();

        return () => {
            active = false;
            if (objectUrl) {
                window.URL.revokeObjectURL(objectUrl);
            }
        };
    }, [isViewerOpen, uploadedDoc?.path, isPdf]);

    const handleSaveDocument = async () => {
        if (!uploadedDoc?.path || isSaving) return;
        setIsSaving(true);
        try {
            await downloadDocument(uploadedDoc.path, saveFileName);
        } catch (err) {
            console.error('Error saving CV document:', err);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <section id="cv" className="space-y-6 sm:space-y-8 pt-6 sm:pt-10">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-3">
                        <FileText className="text-[#59B292] shrink-0" /> Curriculum Vitae
                    </h2>
                    <p
                        className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                            } text-sm mt-1`}
                    >
                        Quantifiable work history, education, and credentials.
                    </p>
                </div>

                {/* CLEAN MINIMAL BUTTON */}
                <button
                    type="button"
                    onClick={() => setIsViewerOpen(true)}
                    className={`group w-full sm:w-auto justify-center px-4 py-2 rounded-lg border text-sm font-medium flex items-center gap-2 transition-colors duration-150 cursor-pointer shrink-0 ${isDarkMode
                            ? 'bg-[#161616] border-[#2a2a2a] text-gray-100 hover:border-[#59B292]/60 hover:text-[#6EE7B7]'
                            : 'bg-white border-gray-300 text-gray-800 hover:border-[#59B292] hover:text-[#166534]'
                        }`}
                >
                    <span>Inspect Resume</span>
                    <ArrowUpRight className="w-4 h-4 text-[#59B292] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
            </div>

            <div
                className={`p-5 sm:p-8 rounded-2xl border space-y-8 ${isDarkMode
                        ? 'bg-[#121212] border-[#222222]'
                        : 'bg-gray-50 border-gray-200 shadow-sm'
                    }`}
            >
                <div
                    className={`border-b pb-6 flex flex-col sm:flex-row justify-between items-start gap-4 ${isDarkMode ? 'border-[#222222]' : 'border-gray-200'
                        }`}
                >
                    <div>
                        <h3 className="text-xl sm:text-2xl font-bold">{cvData.fullName}</h3>
                        <p className="text-[#59B292] font-semibold text-sm">{cvData.title}</p>
                    </div>
                    <div
                        className={`text-left sm:text-right text-xs space-y-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                            }`}
                    >
                        <p>{cvData.email}</p>
                        <p>{cvData.phone}</p>
                    </div>
                </div>

                <div className="space-y-6">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-[#59B292]">
                        Quantified Experience
                    </h4>
                    {cvData.experience.map((exp, idx) => (
                        <div key={idx} className="space-y-2">
                            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1 text-sm">
                                <span className="font-bold">
                                    {exp.role} —{' '}
                                    <span className={isDarkMode ? 'text-gray-400' : 'text-gray-600'}>
                                        {exp.company}
                                    </span>
                                </span>
                                <span className="text-xs text-[#59B292] font-mono font-semibold">
                                    {exp.period}
                                </span>
                            </div>
                            <p
                                className={`text-xs leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
                                    }`}
                            >
                                {exp.details}
                            </p>
                        </div>
                    ))}
                </div>

                <div
                    className={`space-y-4 pt-6 border-t ${isDarkMode ? 'border-[#222222]' : 'border-gray-200'
                        }`}
                >
                    <h4 className="text-xs font-bold uppercase tracking-widest text-[#59B292]">
                        Education
                    </h4>
                    {cvData.education.map((edu, idx) => (
                        <div
                            key={idx}
                            className="flex flex-col sm:flex-row justify-between sm:items-center gap-1 text-sm"
                        >
                            <div>
                                <p className="font-bold">{edu.degree}</p>
                                <p
                                    className={`text-xs ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                        }`}
                                >
                                    {edu.school}
                                </p>
                            </div>
                            <span className="text-xs text-[#59B292] font-mono font-semibold">
                                {edu.period}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* CV VIEWER MODAL */}
            {isViewerOpen && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
                    <div
                        className={`w-full max-w-5xl rounded-2xl border overflow-hidden flex flex-col h-[88vh] shadow-2xl ${isDarkMode
                                ? 'bg-[#121212] border-[#262626] text-white'
                                : 'bg-white border-gray-200 text-black'
                            }`}
                    >
                        {/* Modal Header */}
                        <div
                            className={`px-4 sm:px-6 py-4 border-b flex items-center justify-between gap-3 ${isDarkMode ? 'border-[#222222]' : 'border-gray-200'
                                }`}
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="p-2 rounded-xl bg-[#59B292]/15 text-[#59B292] shrink-0">
                                    <FileText className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-bold truncate">
                                            {uploadedDoc ? rawFileName : `${cvData.fullName} — Curriculum Vitae`}
                                        </p>
                                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold bg-[#59B292]/15 text-[#59B292] shrink-0">
                                            View Only
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-gray-400 truncate">
                                        {uploadedDoc
                                            ? isPdf
                                                ? pageCount > 0
                                                    ? `PDF Preview • ${pageCount} ${pageCount === 1 ? 'page' : 'pages'
                                                    }`
                                                    : 'PDF Preview'
                                                : isDocx
                                                    ? 'Word (.docx) Document'
                                                    : 'Uploaded CV Document'
                                            : 'Profile Curriculum Vitae Summary'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                {uploadedDoc?.path && (
                                    <button
                                        type="button"
                                        onClick={handleSaveDocument}
                                        disabled={isSaving}
                                        className="px-3.5 py-2 rounded-xl bg-[#59B292] text-black text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
                                    >
                                        {isSaving ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <Download className="w-3.5 h-3.5 stroke-[2.2]" />
                                        )}
                                        <span>{isSaving ? 'Saving...' : isPdf ? 'Save PDF' : 'Save'}</span>
                                    </button>
                                )}

                                {previewBlobUrl && (
                                    <a
                                        href={previewBlobUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${isDarkMode
                                                ? 'border-[#2a2a2a] text-gray-200 hover:bg-white/5'
                                                : 'border-gray-300 text-gray-800 hover:bg-gray-100'
                                            }`}
                                    >
                                        <ExternalLink className="w-3.5 h-3.5 text-[#59B292]" />
                                        <span className="hidden sm:inline">Open Tab</span>
                                    </a>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setIsViewerOpen(false)}
                                    aria-label="Close CV viewer"
                                    className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className="flex-1 overflow-auto p-4 sm:p-6">
                            {uploadedDoc && isPdf ? (
                                previewError ? (
                                    <div
                                        className={`max-w-xl mx-auto p-6 rounded-2xl border text-center space-y-3 ${isDarkMode
                                                ? 'bg-black/50 border-[#222222]'
                                                : 'bg-gray-50 border-gray-200'
                                            }`}
                                    >
                                        <p className="text-sm font-bold text-red-400">Preview Unavailable</p>
                                        <p className="text-xs text-gray-400">{previewError}</p>
                                    </div>
                                ) : (
                                    <div className="relative min-h-[65vh] space-y-4">
                                        {isLoadingPreview && (
                                            <div className="py-12 flex flex-col items-center justify-center gap-3 text-gray-400">
                                                <Loader2 className="w-6 h-6 animate-spin text-[#59B292]" />
                                                <p className="text-xs font-medium">Rendering PDF pages...</p>
                                            </div>
                                        )}
                                        <div
                                            ref={canvasContainerRef}
                                            className="space-y-4 w-full"
                                        />
                                    </div>
                                )
                            ) : uploadedDoc ? (
                                <div
                                    className={`max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl border text-center space-y-5 ${isDarkMode
                                            ? 'bg-black/50 border-[#222222]'
                                            : 'bg-gray-50 border-gray-200'
                                        }`}
                                >
                                    <div className="w-12 h-12 rounded-2xl bg-[#59B292]/15 text-[#59B292] flex items-center justify-center mx-auto">
                                        <FileText className="w-6 h-6" />
                                    </div>

                                    <div className="space-y-1.5">
                                        <p className="text-sm font-bold">{rawFileName}</p>
                                        <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                                            {isDocx
                                                ? 'Word (.docx) files keep their exact layout and formatting when saved directly.'
                                                : 'Use the save button below to save a copy of this document.'}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                                        <button
                                            type="button"
                                            onClick={handleSaveDocument}
                                            disabled={isSaving}
                                            className="px-4 py-2 rounded-xl bg-[#59B292] text-black text-xs font-bold flex items-center gap-2 hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
                                        >
                                            {isSaving ? (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                                <Download className="w-3.5 h-3.5" />
                                            )}
                                            <span>{isSaving ? 'Saving...' : `Save ${rawFileName}`}</span>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div
                                    className={`max-w-3xl mx-auto p-6 sm:p-8 rounded-2xl border space-y-6 ${isDarkMode
                                            ? 'bg-black/50 border-[#222222]'
                                            : 'bg-gray-50 border-gray-200'
                                        }`}
                                >
                                    <div className="border-b border-[#222222] pb-4">
                                        <h3 className="text-xl font-bold">{cvData.fullName}</h3>
                                        <p className="text-xs font-semibold text-[#59B292]">{cvData.title}</p>
                                        <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                                            {cvData.summary}
                                        </p>
                                    </div>

                                    <div className="space-y-4">
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-[#59B292]">
                                            Experience
                                        </h4>
                                        {cvData.experience.length === 0 ? (
                                            <p className="text-xs text-gray-400">No experience entries listed.</p>
                                        ) : (
                                            cvData.experience.map((exp, idx) => (
                                                <div key={idx} className="space-y-1">
                                                    <div className="flex flex-wrap justify-between gap-2 text-xs font-bold">
                                                        <span>
                                                            {exp.role} —{' '}
                                                            <span className="text-gray-400 font-normal">
                                                                {exp.company}
                                                            </span>
                                                        </span>
                                                        <span className="text-[#59B292] font-mono">{exp.period}</span>
                                                    </div>
                                                    <p className="text-xs text-gray-300 leading-relaxed">
                                                        {exp.details}
                                                    </p>
                                                </div>
                                            ))
                                        )}
                                    </div>

                                    <div className="space-y-3 border-t border-[#222222] pt-4">
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-[#59B292]">
                                            Education
                                        </h4>
                                        {cvData.education.length === 0 ? (
                                            <p className="text-xs text-gray-400">No education entries listed.</p>
                                        ) : (
                                            cvData.education.map((edu, idx) => (
                                                <div
                                                    key={idx}
                                                    className="flex flex-wrap justify-between gap-2 text-xs"
                                                >
                                                    <div>
                                                        <p className="font-bold">{edu.degree}</p>
                                                        <p className="text-gray-400">{edu.school}</p>
                                                    </div>
                                                    <span className="text-[#59B292] font-mono">{edu.period}</span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}