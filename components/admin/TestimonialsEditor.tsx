'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MessageSquare, Trash2, Star, Loader2, Check, X, RefreshCw } from 'lucide-react';
import { Testimonial } from '@/types';
import {
  deletecomment,
  setApprovalStatus,
  getAllCommentsForAdmin,
} from '@/services/publicdata/testimonials';

interface TestimonialsEditorProps {
  testimonials: Testimonial[];
  setTestimonials: React.Dispatch<React.SetStateAction<Testimonial[]>>;
  showToast: (msg: string) => void;
  isDarkMode: boolean;
}

export default function TestimonialsEditor({
  testimonials,
  setTestimonials,
  showToast,
  isDarkMode,
}: TestimonialsEditorProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingApprovalId, setTogglingApprovalId] = useState<string | null>(null);
  const [isLoadingAll, setIsLoadingAll] = useState(false);

  const showToastRef = useRef(showToast);
  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  const loadAllTestimonials = useCallback(
    async (silent = false) => {
      setIsLoadingAll(true);
      try {
        const allComments = await getAllCommentsForAdmin();
        setTestimonials(allComments);
        try {
          window.localStorage.setItem('app_testimonials', JSON.stringify(allComments));
        } catch {
          // Ignore storage quota or access errors
        }
        if (!silent) {
          showToastRef.current('Loaded all testimonials.');
        }
      } catch (error: any) {
        console.error('Error loading all testimonials:', error?.message || error);
        if (!silent) {
          showToastRef.current('Failed to load all testimonials.');
        }
      } finally {
        setIsLoadingAll(false);
      }
    },
    [setTestimonials]
  );

  useEffect(() => {
    loadAllTestimonials(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleApproval = async (id: string, nextApproved: boolean) => {
    if (togglingApprovalId || deletingId) return;
    setTogglingApprovalId(id);

    try {
      await setApprovalStatus(id, nextApproved);

      const updated = testimonials.map((t) =>
        t.id === id ? { ...t, is_approved: nextApproved } : t
      );
      setTestimonials(updated);

      try {
        window.localStorage.setItem('app_testimonials', JSON.stringify(updated));
      } catch {
        // Ignore storage quota or access errors
      }

      showToastRef.current(
        nextApproved
          ? 'Testimonial approved and visible on public portfolio.'
          : 'Testimonial unapproved and hidden from public portfolio.'
      );
    } catch (error: any) {
      console.error('Error updating testimonial approval:', error?.message || error);
      showToastRef.current('Failed to update testimonial approval.');
    } finally {
      setTogglingApprovalId(null);
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    if (deletingId || togglingApprovalId) return;
    setDeletingId(id);

    try {
      await deletecomment(id);

      const updated = testimonials.filter((t) => t.id !== id);
      setTestimonials(updated);

      try {
        window.localStorage.setItem('app_testimonials', JSON.stringify(updated));
      } catch {
        // Ignore storage quota or access errors
      }

      showToastRef.current('Testimonial removed.');
    } catch (error: any) {
      console.error('Error deleting testimonial:', error?.message || error);
      showToastRef.current('Failed to remove testimonial.');
    } finally {
      setDeletingId(null);
    }
  };

  const isBusy = Boolean(deletingId || togglingApprovalId || isLoadingAll);

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <MessageSquare className="text-[#59B292]" /> Testimonials Manager
        </h2>

        <button
          type="button"
          onClick={() => loadAllTestimonials(false)}
          disabled={isBusy}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition disabled:opacity-50 flex items-center gap-1.5 ${
            isDarkMode
              ? 'bg-[#121212] border-[#222222] text-gray-200 hover:bg-white/5'
              : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAll ? 'animate-spin' : ''}`} />
          <span>Refresh All</span>
        </button>
      </div>

      {isLoadingAll && testimonials.length === 0 ? (
        <div
          className={`p-6 rounded-xl border text-center text-sm flex items-center justify-center gap-2 ${
            isDarkMode
              ? 'bg-[#121212] border-[#222222] text-gray-400'
              : 'bg-gray-50 border-gray-200 text-gray-600'
          }`}
        >
          <Loader2 className="w-4 h-4 animate-spin text-[#59B292]" />
          <span>Loading testimonials...</span>
        </div>
      ) : testimonials.length === 0 ? (
        <div
          className={`p-6 rounded-xl border text-center text-sm ${
            isDarkMode
              ? 'bg-[#121212] border-[#222222] text-gray-400'
              : 'bg-gray-50 border-gray-200 text-gray-600'
          }`}
        >
          No testimonials available.
        </div>
      ) : (
        <div className="space-y-3">
          {testimonials.map((t) => {
            const isDeleting = deletingId === t.id;
            const isToggling = togglingApprovalId === t.id;
            const isApproved = Boolean(
              (t as Testimonial & { is_approved?: boolean }).is_approved
            );

            return (
              <div
                key={t.id}
                className={`p-4 rounded-xl border flex justify-between items-center gap-4 ${
                  isDarkMode
                    ? 'bg-[#121212] border-[#222222]'
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#59B292]">{t.name}</span>
                    <span className="text-xs text-gray-500">({t.role})</span>
                    <div className="flex text-[#59B292] gap-0.5">
                      {[...Array(t.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-current" />
                      ))}
                    </div>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                        isApproved
                          ? 'bg-[#59B292]/15 text-[#59B292]'
                          : 'bg-amber-500/15 text-amber-400'
                      }`}
                    >
                      {isApproved ? 'Approved' : 'Pending'}
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-1 italic wrap-break-words ${
                      isDarkMode ? 'text-gray-300' : 'text-gray-700'
                    }`}
                  >
                    &ldquo;{t.message}&rdquo;
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleApproval(t.id, !isApproved)}
                    disabled={isBusy}
                    aria-label={
                      isApproved
                        ? `Unapprove testimonial from ${t.name}`
                        : `Approve testimonial from ${t.name}`
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition disabled:opacity-50 flex items-center gap-1 ${
                      isApproved
                        ? isDarkMode
                          ? 'bg-white/10 text-gray-200 hover:bg-white/15'
                          : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                        : 'bg-[#59B292] text-black hover:opacity-90'
                    }`}
                  >
                    {isToggling ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isApproved ? (
                      <X className="w-3.5 h-3.5" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{isApproved ? 'Unapprove' : 'Approve'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteTestimonial(t.id)}
                    disabled={isBusy}
                    aria-label={`Delete testimonial from ${t.name}`}
                    className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}