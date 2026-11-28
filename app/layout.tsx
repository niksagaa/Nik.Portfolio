import type { Metadata } from 'next';
import React from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dominic Saga | Full-Stack Web Developer Portfolio',
  description:
    'Production-ready web applications, UI/UX systems, and developer portfolio built with Next.js, TypeScript, and Tailwind CSS.',
  keywords: [
    'Frontend Developer',
    'Full Stack',
    'Next.js',
    'React',
    'TypeScript',
    'Tailwind CSS',
    'Portfolio',
    'NodeJS',
    'MySQL',
  ],
  authors: [{ name: 'Dominic Saga' }],
  icons: {
    icon: [
      {
        url: '/TFVC0547.JPG?v=2',
        type: 'image/jpeg',
      },
    ],
    shortcut: [
      {
        url: '/TFVC0547.JPG?v=2',
        type: 'image/jpeg',
      },
    ],
    apple: [
      {
        url: '/TFVC0547.JPG?v=2',
        type: 'image/jpeg',
      },
    ],
  },
  openGraph: {
    title: 'Dominic Saga | Full-Stack Web Developer',
    description:
      'Explore my featured projects, technical skills, professional work experience, and downloadable CV.',
    url: 'https://sgnickk-dev.vercel.app',
    siteName: 'Dominic Saga Portfolio',
    images: [
      {
        url: '',
        width: 1200,
        height: 630,
        alt: 'Dominic Saga | Portfolio Preview',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dominic Saga | Frontend & Full-Stack Web Developer',
    description: 'Explore my featured projects, technical skills, and professional portfolio.',
    images: ['https://yourportfolio.com/og-banner.png'],
  },
};

const prePaintScript = `
(function() {
  try {
    var collapsedRaw = window.localStorage.getItem('sidebar_collapsed');
    var isCollapsed = collapsedRaw !== null ? Boolean(JSON.parse(collapsedRaw)) : false;
    document.documentElement.setAttribute('data-sidebar-collapsed', String(isCollapsed));

    var themeRaw = window.localStorage.getItem('portfolio_theme');
    var isDark = themeRaw !== null ? Boolean(JSON.parse(themeRaw)) : true;
    var bg = isDark ? '#000000' : '#ffffff';
    var fg = isDark ? '#ffffff' : '#000000';

    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.backgroundColor = bg;
    document.documentElement.style.color = fg;
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.classList.add('dark');
    document.documentElement.style.backgroundColor = '#000000';
    document.documentElement.style.color = '#ffffff';
  }
})();
`;

const globalThemeRuntimeScript = `
(function() {
  if (typeof window === 'undefined') return;

  var root = document.documentElement;
  var syncing = false;

  function paintRootAndBody(isDark) {
    if (syncing) return;
    syncing = true;
    try {
      var dark = Boolean(isDark);
      var bg = dark ? '#000000' : '#ffffff';
      var fg = dark ? '#ffffff' : '#000000';

      root.setAttribute('data-theme', dark ? 'dark' : 'light');
      root.classList.toggle('dark', dark);
      root.style.backgroundColor = bg;
      root.style.color = fg;

      if (document.body) {
        document.body.setAttribute('data-theme', dark ? 'dark' : 'light');
        document.body.classList.toggle('dark', dark);
        document.body.style.backgroundColor = bg;
        document.body.style.color = fg;
      }
    } finally {
      syncing = false;
    }
  }

  function resolveIsDark() {
    try {
      var raw = window.localStorage.getItem('portfolio_theme');
      if (raw !== null) return Boolean(JSON.parse(raw));
    } catch (e) {}
    return root.getAttribute('data-theme') !== 'light';
  }

  paintRootAndBody(resolveIsDark());

  window.addEventListener('storage', function(e) {
    if (e.key === 'portfolio_theme') {
      paintRootAndBody(resolveIsDark());
    }
    if (e.key === 'sidebar_collapsed' && e.newValue !== null) {
      try {
        root.setAttribute('data-sidebar-collapsed', String(Boolean(JSON.parse(e.newValue))));
      } catch (err) {}
    }
  });

  window.addEventListener('portfolio:theme-change', function(e) {
    if (e && e.detail && typeof e.detail.isDark === 'boolean') {
      try {
        window.localStorage.setItem('portfolio_theme', JSON.stringify(e.detail.isDark));
      } catch (err) {}
      paintRootAndBody(e.detail.isDark);
    }
  });

  // Poll/watch localStorage & attribute changes so theme changes always update <html> and <body>
  var lastKnownDark = resolveIsDark();
  setInterval(function() {
    var currentSaved = resolveIsDark();
    var attrIsDark = root.getAttribute('data-theme') === 'dark';
    if (currentSaved !== lastKnownDark) {
      lastKnownDark = currentSaved;
      paintRootAndBody(currentSaved);
    } else if (attrIsDark !== lastKnownDark) {
      lastKnownDark = attrIsDark;
      try {
        window.localStorage.setItem('portfolio_theme', JSON.stringify(attrIsDark));
      } catch (err) {}
      paintRootAndBody(attrIsDark);
    }
  }, 150);

  var observer = new MutationObserver(function() {
    if (syncing) return;
    var attrIsDark = root.getAttribute('data-theme') === 'dark';
    if (attrIsDark !== lastKnownDark) {
      lastKnownDark = attrIsDark;
      paintRootAndBody(attrIsDark);
    }
  });

  observer.observe(root, {
    attributes: true,
    attributeFilter: ['data-theme', 'class']
  });
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className="scroll-smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: prePaintScript }} />
        <style>{`
          html, body {
            overscroll-behavior: none;
          }
          html[data-theme="dark"], html[data-theme="dark"] body {
            background-color: #000000 !important;
            color: #ffffff !important;
          }
          html[data-theme="light"], html[data-theme="light"] body {
            background-color: #ffffff !important;
            color: #000000 !important;
          }
        `}</style>
      </head>
      <body
        suppressHydrationWarning
        className="antialiased min-h-screen selection:bg-[#59B292] selection:text-black"
      >
        {children}
        <script dangerouslySetInnerHTML={{ __html: globalThemeRuntimeScript }} />
      </body>
    </html>
  );
}