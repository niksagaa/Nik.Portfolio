'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ExtendedProject, Skill, CVData, Testimonial } from '@/types';
import { CheckCircle, Menu, X, Sun, Moon } from 'lucide-react';
import PublicSidebar from '@/components/public/PublicSidebar';
import HeroSection from '@/components/public/HeroSection';
import ProjectsSection from '@/components/public/ProjectsSection';
import SkillsSection from '@/components/public/SkillsSection';
import CVSection from '@/components/public/CVSection';
import TestimonialsSection from '@/components/public/TestimonialsSection';
import ContactSection from '@/components/public/ContactSection';
import {
  getProfileFromDB,
  getSkills,
  getEducationFromDB,
  getExperienceFromDB,
  getProjectInfoFromDB,
} from '@/services/publicdata/personalinfo';
import { addNewcomment, getApprovedComments } from '@/services/publicdata/testimonials';

const DEFAULT_CV_DATA: CVData = {
  fullName: 'Dominic M. Saga',
  title: 'Jr Website Developer',
  email: '',
  phone: '',
  summary:
    'IT graduate with Honorable Mention building practical full-stack web applications and workflow automation tools with React, TypeScript, Tailwind CSS, Node.js, Python, and SQL.',
  githubUrl: '',
  linkedinUrl: '',
  experience: [],
  education: [],
};

function PortfolioLoadingState({ isDarkMode }: { isDarkMode: boolean }) {
  const skeletonSurface = isDarkMode ? 'bg-[#141414]' : 'bg-neutral-100';
  const skeletonBorder = isDarkMode ? 'border-[#242424]' : 'border-neutral-200';
  const skeletonBar = isDarkMode ? 'bg-[#222222]' : 'bg-neutral-200';
  const skeletonSubBar = isDarkMode ? 'bg-[#1e1e1e]' : 'bg-neutral-200/80';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading portfolio content"
      className="w-full max-w-5xl min-w-0 space-y-8 sm:space-y-12 py-2 sm:py-4 animate-pulse"
    >
      {/* Hero Skeleton */}
      <div
        className={`p-4 sm:p-6 md:p-8 rounded-2xl border ${skeletonSurface} ${skeletonBorder} space-y-3 sm:space-y-4`}
      >
        <div className="h-3.5 sm:h-4 w-28 sm:w-36 rounded bg-[#59B292]/25" />
        <div className={`h-7 sm:h-8 w-3/4 max-w-xs sm:max-w-sm rounded-lg ${skeletonBar}`} />
        <div className="space-y-2 pt-1">
          <div className={`h-3.5 sm:h-4 w-full max-w-2xl rounded ${skeletonSubBar}`} />
          <div className={`h-3.5 sm:h-4 w-11/12 sm:w-4/5 max-w-xl rounded ${skeletonSubBar}`} />
        </div>
        <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 pt-2">
          <div className="h-10 w-full sm:w-32 rounded-xl bg-[#59B292]/25" />
          <div className={`h-10 w-full sm:w-28 rounded-xl ${skeletonBar}`} />
        </div>
      </div>

      {/* Projects Skeleton */}
      <div className="space-y-3 sm:space-y-4">
        <div className={`h-5 sm:h-6 w-36 sm:w-44 rounded-md ${skeletonBar}`} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div
            className={`h-44 sm:h-52 rounded-2xl border ${skeletonSurface} ${skeletonBorder} p-4 sm:p-5 flex flex-col justify-between`}
          >
            <div className="space-y-2.5">
              <div className={`h-4 w-2/3 rounded ${skeletonBar}`} />
              <div className={`h-3 w-full rounded ${skeletonSubBar}`} />
              <div className={`h-3 w-4/5 rounded ${skeletonSubBar}`} />
            </div>
            <div className="flex gap-2">
              <div className="h-6 w-14 rounded-full bg-[#59B292]/20" />
              <div className={`h-6 w-16 rounded-full ${skeletonSubBar}`} />
            </div>
          </div>

          <div
            className={`h-44 sm:h-52 rounded-2xl border ${skeletonSurface} ${skeletonBorder} p-4 sm:p-5 flex flex-col justify-between`}
          >
            <div className="space-y-2.5">
              <div className={`h-4 w-3/5 rounded ${skeletonBar}`} />
              <div className={`h-3 w-full rounded ${skeletonSubBar}`} />
              <div className={`h-3 w-3/4 rounded ${skeletonSubBar}`} />
            </div>
            <div className="flex gap-2">
              <div className="h-6 w-14 rounded-full bg-[#59B292]/20" />
              <div className={`h-6 w-16 rounded-full ${skeletonSubBar}`} />
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <div
          className={`h-36 sm:h-40 rounded-2xl border ${skeletonSurface} ${skeletonBorder} p-4 sm:p-5 space-y-3`}
        >
          <div className={`h-4 w-1/3 rounded ${skeletonBar}`} />
          <div className="flex flex-wrap gap-2 pt-1">
            <div className={`h-7 w-16 rounded-lg ${skeletonSubBar}`} />
            <div className={`h-7 w-20 rounded-lg ${skeletonSubBar}`} />
            <div className={`h-7 w-14 rounded-lg ${skeletonSubBar}`} />
          </div>
        </div>
        <div
          className={`h-36 sm:h-40 rounded-2xl border ${skeletonSurface} ${skeletonBorder} p-4 sm:p-5 space-y-3`}
        >
          <div className={`h-4 w-2/5 rounded ${skeletonBar}`} />
          <div className={`h-3 w-full rounded ${skeletonSubBar}`} />
          <div className={`h-3 w-5/6 rounded ${skeletonSubBar}`} />
        </div>
      </div>
    </div>
  );
}

export default function PublicPortfolio() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('about');
  const [toast, setToast] = useState<string | null>(null);

  const [isDataLoading, setIsDataLoading] = useState<boolean>(true);
  const [projects, setProjects] = useState<ExtendedProject[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [cvData, setCvData] = useState<CVData>(DEFAULT_CV_DATA);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newRating, setNewRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);

  // Keep server & first client pass identical to avoid hydration errors
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [prefsLoaded, setPrefsLoaded] = useState<boolean>(false);
  const [userToggledSidebar, setUserToggledSidebar] = useState<boolean>(false);

  const handleToggleSidebar = useCallback(
    (nextState?: boolean | ((prev: boolean) => boolean)) => {
      setUserToggledSidebar(true);
      setSidebarCollapsed((prev) => {
        if (typeof nextState === 'function') return nextState(prev);
        if (typeof nextState === 'boolean') return nextState;
        return !prev;
      });
    },
    []
  );

  useEffect(() => {
    const savedTheme = window.localStorage.getItem('portfolio_theme');
    if (savedTheme !== null) {
      setIsDarkMode(Boolean(JSON.parse(savedTheme)));
    }

    try {
      const savedSidebar = window.localStorage.getItem('sidebar_collapsed');
      if (savedSidebar !== null) {
        setSidebarCollapsed(Boolean(JSON.parse(savedSidebar)));
      }
    } catch {

    }

    setPrefsLoaded(true);
  }, []);

  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      window.localStorage.setItem('portfolio_theme', JSON.stringify(isDarkMode));
    } catch {

    }
  }, [isDarkMode, prefsLoaded]);

  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      window.localStorage.setItem('sidebar_collapsed', JSON.stringify(sidebarCollapsed));
    } catch {

    }
  }, [sidebarCollapsed, prefsLoaded]);

  const loadCachedFallback = useCallback(() => {
    try {
      const savedProj = window.localStorage.getItem('app_projects');
      const savedSkills = window.localStorage.getItem('app_skills');
      const savedTestimonials = window.localStorage.getItem('app_testimonials');

      if (savedProj) {
        const parsedProj = JSON.parse(savedProj);
        if (Array.isArray(parsedProj) && parsedProj.length > 0) {
          setProjects(parsedProj);
        }
      }
      if (savedSkills) {
        const parsedSkills = JSON.parse(savedSkills);
        if (Array.isArray(parsedSkills) && parsedSkills.length > 0) {
          setSkills(parsedSkills);
        }
      }
      if (savedTestimonials) {
        const parsedTestimonials = JSON.parse(savedTestimonials);
        if (Array.isArray(parsedTestimonials) && parsedTestimonials.length > 0) {
          setTestimonials(parsedTestimonials);
        }
      }
    } catch {

    }
  }, []);

  useEffect(() => {
    let isCancelled = false;
    loadCachedFallback();

    async function loadPortfolioData() {
      try {
        const [
          profile,
          experienceList,
          educationList,
          fetchedSkills,
          fetchedProjects,
          fetchedTestimonials,
        ] = await Promise.all([
          getProfileFromDB(),
          getExperienceFromDB(),
          getEducationFromDB(),
          getSkills(),
          getProjectInfoFromDB(),
          getApprovedComments(),
        ]);

        if (isCancelled) return;

        if (profile) {
          setCvData({
            fullName: profile.full_name || DEFAULT_CV_DATA.fullName,
            title: profile.job_title || DEFAULT_CV_DATA.title,
            email: profile.email || '',
            phone: profile.phone || '',
            summary: profile.bio || DEFAULT_CV_DATA.summary,
            githubUrl: profile.github_url || '',
            linkedinUrl: profile.linkedin_url || '',
            experience: experienceList || [],
            education: educationList || [],
          });
        }

        if (fetchedSkills && fetchedSkills.length > 0) {
          setSkills(fetchedSkills);
          try {
            window.localStorage.setItem('app_skills', JSON.stringify(fetchedSkills));
          } catch {

          }
        }

        if (fetchedProjects && fetchedProjects.length > 0) {
          setProjects(fetchedProjects);
          try {
            window.localStorage.setItem('app_projects', JSON.stringify(fetchedProjects));
          } catch {

          }
        }

        if (fetchedTestimonials && fetchedTestimonials.length > 0) {
          setTestimonials(fetchedTestimonials);
          try {
            window.localStorage.setItem('app_testimonials', JSON.stringify(fetchedTestimonials));
          } catch {

          }
        }
      } catch (error: any) {
        if (!isCancelled) {
          console.error('Error loading portfolio data from DB:', error?.message || error);
          loadCachedFallback();
        }
      } finally {
        if (!isCancelled) {
          setIsDataLoading(false);
        }
      }
    }

    loadPortfolioData();

    return () => {
      isCancelled = true;
    };
  }, [loadCachedFallback]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

        e.preventDefault();
        router.push('/admin/login');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const copyEmailToClipboard = () => {
    if (cvData?.email) {
      navigator.clipboard.writeText(cvData.email);
      showToast('Email address copied to clipboard!');
    }
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newMessage.trim() || !newRole.trim()) return;
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const newEntry: Testimonial = {
      id: 't_' + Date.now(),
      name: newName,
      role: newRole || 'Client / Colleague',
      message: newMessage,
      rating: newRating,
      date: formattedDate,
    };

    try {
      await addNewcomment(newEntry);
      const updated = [newEntry, ...testimonials];
      setTestimonials(updated);
      try {
        window.localStorage.setItem('app_testimonials', JSON.stringify(updated));
      } catch {

      }
      setNewName('');
      setNewRole('');
      setNewMessage('');
      setNewRating(5);
      showToast('Testimonial submitted successfully!');
    } catch (error: any) {
      console.error('Error submitting testimonial:', error);
      showToast('Failed to submit testimonial.');
    }
  };

  const currentYear = new Date().getFullYear();
  const isReady = prefsLoaded && !isDataLoading;

  return (
    <div
      className={`min-h-screen relative ${isDarkMode ? 'bg-black text-white' : 'bg-white text-black'
        }`}
    >
      {!userToggledSidebar && (
        <style>{`
          [data-sidebar-locked="true"],
          [data-sidebar-locked="true"] * {
            transition-property: none !important;
            transition-duration: 0ms !important;
          }
        `}</style>
      )}

      {toast && (
        <div className="fixed top-5 right-5 z-50 bg-[#59B292] text-black font-semibold px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 text-sm max-w-[90vw]">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* MOBILE TOP BAR */}
      <header
        className={`lg:hidden fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-md flex items-center justify-between px-4 py-3 ${isDarkMode ? 'bg-black/80 border-[#222222]' : 'bg-white/80 border-gray-200'
          }`}
      >
        <div className="flex items-center gap-3 group cursor-pointer select-none">
          <div className="relative w-9 h-9 rounded-full overflow-hidden border border-gray-200 dark:border-[#333333] shadow-xs">
            <img
              src="/TFVC0547.JPG?v=2"
              alt="Profile"
              width={36}
              height={36}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#59B292] border-2 border-white dark:border-[#121212]" />
          </div>

          <div className="flex flex-col">
            <span className="font-bold text-xs tracking-tight">{cvData.fullName}</span>
            <span className="text-[10px] text-gray-500 dark:text-gray-400">{cvData.title}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`p-2.5 rounded-xl border transition flex items-center justify-center ${isDarkMode
                ? 'border-[#222222] text-yellow-400 hover:bg-white/5'
                : 'border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            title="Toggle Theme"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 stroke-[1.5]" />
            ) : (
              <Moon className="w-4 h-4 stroke-[1.5]" />
            )}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`p-2 rounded-lg transition ${isDarkMode ? 'bg-[#222222] text-white' : 'bg-gray-200 text-black'
              }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* MOBILE DROPDOWN MENU */}
      {mobileMenuOpen && (
        <div
          className={`lg:hidden fixed inset-x-0 top-14.25 z-40 border-b p-4 space-y-2 shadow-2xl ${isDarkMode ? 'bg-[#121212] border-[#222222]' : 'bg-gray-100 border-gray-200'
            }`}
        >
          <a
            href="#about"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
              }`}
          >
            About
          </a>
          <a
            href="#projects"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
              }`}
          >
            Projects
          </a>
          <a
            href="#skills"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
              }`}
          >
            Tech Stack
          </a>
          <a
            href="#cv"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
              }`}
          >
            Interactive Resume
          </a>
          <a
            href="#testimonials"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
              }`}
          >
            Testimonials
          </a>
          <a
            href="#contact"
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${isDarkMode ? 'text-gray-300' : 'text-gray-700'
              }`}
          >
            Contact
          </a>
        </div>
      )}

      {prefsLoaded && (
        <div
          data-sidebar-locked={!userToggledSidebar ? 'true' : 'false'}
          className="hidden lg:block fixed left-4 top-4 z-40"
        >
          <PublicSidebar
            sidebarCollapsed={sidebarCollapsed}
            setSidebarCollapsed={handleToggleSidebar}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
          />
        </div>
      )}

      {/* MAIN CONTAINER */}
      <main className="min-h-screen overflow-y-auto p-4 sm:p-8 pt-20 lg:pt-8 flex justify-center">
        {!isReady ? (
          <PortfolioLoadingState isDarkMode={isDarkMode} />
        ) : (
          <div className="w-full max-w-5xl space-y-16 sm:space-y-20">
            <HeroSection
              cvData={cvData}
              copyEmailToClipboard={copyEmailToClipboard}
              isDarkMode={isDarkMode}
            />

            <ProjectsSection projects={projects} isDarkMode={isDarkMode} />

            <SkillsSection skills={skills} isDarkMode={isDarkMode} />

            <CVSection cvData={cvData} isDarkMode={isDarkMode} />

            <TestimonialsSection
              testimonials={testimonials}
              newName={newName}
              setNewName={setNewName}
              newRole={newRole}
              setNewRole={setNewRole}
              newMessage={newMessage}
              setNewMessage={setNewMessage}
              newRating={newRating}
              setNewRating={setNewRating}
              hoverRating={hoverRating}
              setHoverRating={setHoverRating}
              handleAddTestimonial={handleAddTestimonial}
              isDarkMode={isDarkMode}
            />

            <ContactSection isDarkMode={isDarkMode} showToast={showToast} />

            <footer
              className={`py-8 border-t text-center text-xs ${isDarkMode ? 'border-[#222222] text-gray-500' : 'border-gray-200 text-gray-500'
                }`}
            >
              <p
                className="cursor-pointer select-none hover:opacity-80"
                onClick={(e) => {
                  if (e.detail === 3) {
                    router.push('/admin');
                  }
                }}
                title="Triple-click here to access Admin Studio"
              >
                © {currentYear} {cvData.fullName}. All rights reserved.
              </p>
            </footer>
          </div>
        )}
      </main>
    </div>
  );
}