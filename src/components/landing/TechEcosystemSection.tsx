import type { ReactNode } from 'react';

interface EcosystemBrand {
  name: string;
  category: 'AI & Productivity' | 'Infrastructure & Development';
  logo: ReactNode;
}

const ECOSYSTEM_BRANDS: EcosystemBrand[] = [
  {
    name: 'Google',
    category: 'AI & Productivity',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
    ),
  },
  {
    name: 'ChatGPT',
    category: 'AI & Productivity',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path
          fill="#10A37F"
          d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07Zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .4-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.5 4.5Zm-9.66-4.13a4.47 4.47 0 0 1-.54-3.01l.14.08 4.78 2.76a.77.77 0 0 0 .79 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 20a4.5 4.5 0 0 1-6.14-1.7Zm-1.26-10.4a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.84-2.79a4.5 4.5 0 0 1-1.64-6.11Zm16.6 3.86-5.84-3.37 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.5 4.5 0 0 1-.68 8.1v-5.67a.79.79 0 0 0-.4-.69Zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.79.79 0 0 0-.4.68v6.72Zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5v-3Z"
        />
      </svg>
    ),
  },
  {
    name: 'Meta',
    category: 'AI & Productivity',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-7 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="meta-brand-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0081FB" />
            <stop offset="100%" stopColor="#0064E0" />
          </linearGradient>
        </defs>
        <path
          fill="url(#meta-brand-grad)"
          d="M6.89 4.5C3.97 4.5 1.5 7.45 1.5 11.4c0 3.24 1.62 5.6 4.1 5.6 1.77 0 3.1-.98 4.78-3.5l1.62-2.46 1.62 2.46c1.68 2.52 3.01 3.5 4.78 3.5 2.48 0 4.1-2.36 4.1-5.6 0-3.95-2.47-6.9-5.39-6.9-1.99 0-3.51 1.24-5.11 3.62C10.4 5.74 8.88 4.5 6.89 4.5Zm0 2.35c1.14 0 2.13.84 3.52 2.94l.22.34-1.66 2.52c-1.29 1.96-2.16 2.55-3.27 2.55-1.29 0-2.15-1.35-2.15-3.78 0-2.66 1.44-4.57 3.34-4.57Zm10.22 0c1.9 0 3.34 1.91 3.34 4.57 0 2.43-.86 3.78-2.15 3.78-1.11 0-1.98-.59-3.27-2.55l-1.66-2.52.22-.34c1.39-2.1 2.38-2.94 3.52-2.94Z"
        />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    category: 'AI & Productivity',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="ig-brand-grad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FD5949" />
            <stop offset="50%" stopColor="#D6249F" />
            <stop offset="100%" stopColor="#285AEB" />
          </linearGradient>
        </defs>
        <path
          fill="url(#ig-brand-grad)"
          d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm9.75 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
        />
      </svg>
    ),
  },
  {
    name: 'WhatsApp',
    category: 'AI & Productivity',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path
          fill="#25D366"
          d="M12.04 2a9.94 9.94 0 0 0-8.6 14.92L2 22l5.25-1.38A9.96 9.96 0 1 0 12.04 2Zm5.82 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.66-.61-2.92-1.26-4.82-4.21-4.97-4.4-.15-.2-1.19-1.58-1.19-3.02 0-1.43.75-2.14 1.02-2.43.27-.29.59-.36.79-.36h.56c.18 0 .42-.07.66.5.24.59.82 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.37 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.08.13.08.73-.17 1.41Z"
        />
      </svg>
    ),
  },
  {
    name: 'Google Meet',
    category: 'AI & Productivity',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path fill="#00832D" d="M14.5 11.98 17.5 15V9l-3 2.98Z" />
        <path fill="#0066DA" d="M2 16.5A2.5 2.5 0 0 0 4.5 19H14v-5H2v2.5Z" />
        <path fill="#E94235" d="M7.5 5 2 10.5V14h5.5V5Z" />
        <path fill="#FFBA00" d="M7.5 5v9H14V5H7.5Z" />
        <path fill="#00AC47" d="M14 5v14h1.5a2.5 2.5 0 0 0 2.5-2.5V15l4 3V6l-4 3V7.5A2.5 2.5 0 0 0 15.5 5H14Z" />
      </svg>
    ),
  },
  {
    name: 'Claude AI',
    category: 'AI & Productivity',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <rect width="22" height="22" x="1" y="1" rx="5.5" fill="#D97757" />
        <g stroke="#FFFFFF" strokeWidth="1.65" strokeLinecap="round">
          <line x1="12" y1="12" x2="8.8" y2="5.1" />
          <line x1="12" y1="12" x2="13.9" y2="4.9" />
          <line x1="12" y1="12" x2="18.2" y2="7.7" />
          <line x1="12" y1="12" x2="19.1" y2="12.2" />
          <line x1="12" y1="12" x2="17.2" y2="17.1" />
          <line x1="12" y1="12" x2="13.5" y2="18.6" />
          <line x1="12" y1="12" x2="10.4" y2="19.1" />
          <line x1="12" y1="12" x2="7.2" y2="17.7" />
          <line x1="12" y1="12" x2="5.3" y2="14.5" />
          <line x1="12" y1="12" x2="4.9" y2="11.1" />
          <line x1="12" y1="12" x2="6.3" y2="7.5" />
        </g>
        <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    name: 'Google Docs',
    category: 'AI & Productivity',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
        />
        <path fill="#A1C2FA" d="M14 2v5h5l-5-5Z" />
        <path fill="#FFFFFF" d="M7.5 11h9v1.6h-9V11Zm0 3.2h9v1.6h-9v-1.6Zm0 3.2h6v1.6h-6v-1.6Z" />
      </svg>
    ),
  },
  {
    name: 'Gmail',
    category: 'AI & Productivity',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path fill="#4285F4" d="M2 7.2v11.3A1.5 1.5 0 0 0 3.5 20H6v-9.6L2 7.2Z" />
        <path fill="#34A853" d="M18 10.4V20h2.5a1.5 1.5 0 0 0 1.5-1.5V7.2l-4 3.2Z" />
        <path fill="#FBBC05" d="M18 5.2v5.2l4-3.2V5.8A1.8 1.8 0 0 0 19.1 4.35L18 5.2Z" />
        <path fill="#EA4335" d="M6 10.4V5.2l6 4.5 6-4.5v5.2l-6 4.5-6-4.5Z" />
        <path fill="#C5221F" d="M2 5.8v1.4l4 3.2V5.2L4.9 4.35A1.8 1.8 0 0 0 2 5.8Z" />
      </svg>
    ),
  },
  {
    name: 'Vercel',
    category: 'Infrastructure & Development',
    logo: (
      <svg viewBox="0 0 24 24" className="h-5 w-6 shrink-0 text-[#000000] dark:text-white" aria-hidden="true">
        <path fill="currentColor" d="M12 3 22 20H2L12 3Z" />
      </svg>
    ),
  },
  {
    name: 'Resend',
    category: 'Infrastructure & Development',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-[#000000] dark:text-white" aria-hidden="true">
        <path
          fill="currentColor"
          d="M6 5.8h6.6c3.3 0 5.4 1.65 5.4 4.1 0 2.05-1.5 3.45-4.3 4.05l-2.6.55 6.9 5.5h-3.6l-5.35-4.55c-1.05-.9-.68-2.2.82-2.55l3.05-.65c1.5-.32 2.28-.98 2.28-1.9 0-1.05-.92-1.75-2.6-1.75H6V5.8Z"
        />
      </svg>
    ),
  },
  {
    name: 'Supabase',
    category: 'Infrastructure & Development',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path
          fill="#3ECF8E"
          d="M13.3 21.3c-.58.73-1.76.33-1.78-.6l-.2-10.3h8.72c1.58 0 2.46 1.83 1.48 3.07L13.3 21.3Z"
        />
        <path
          fill="#249361"
          d="M10.7 2.7c.58-.73 1.76-.33 1.78.6l.15 10.3H3.96c-1.58 0-2.46-1.83-1.48-3.07L10.7 2.7Z"
        />
      </svg>
    ),
  },
  {
    name: 'Docker',
    category: 'Infrastructure & Development',
    logo: (
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
        <path
          fill="#2496ED"
          d="M13.6 9.8h2.2V7.6h-2.2v2.2Zm-2.7 0h2.2V7.6h-2.2v2.2Zm-2.7 0h2.2V7.6H8.2v2.2Zm-2.7 0h2.2V7.6H5.5v2.2Zm5.4-2.7h2.2V4.9h-2.2v2.2Zm2.7 0h2.2V4.9h-2.2v2.2Zm8.4 3.4c-.5-.35-1.65-.48-2.55-.24-.17-.93-.75-1.72-1.47-2.27l-.3-.23-.23.3c-.45.6-.6 1.56-.47 2.34.1.54.35 1.07.75 1.42-.38.22-.86.38-1.4.38H2.2l-.06.34c-.16 1.03-.04 2.13.35 3.1.54 1.35 1.42 2.4 2.62 3.1 1.42.84 3.36 1.2 5.45 1.2 1.08 0 2.17-.12 3.24-.42 1.44-.41 2.73-1.15 3.77-2.18 1.26-1.24 2.02-2.72 2.45-4.18.18 0 .35.02.52.02 1.07 0 1.8-.42 2.22-1.17.13-.24.22-.52.27-.8l.05-.26-.28-.21Z"
        />
      </svg>
    ),
  },
];

export function TechEcosystemSection() {
  const repeatedBrands = [...ECOSYSTEM_BRANDS, ...ECOSYSTEM_BRANDS];

  return (
    <section
      id="ecosystem"
      aria-label="Technology ecosystem"
      className="border-b border-[#E9E5EF] bg-white py-8 dark:border-slate-800 dark:bg-slate-950 sm:py-10"
    >
      <div className="marquee-container relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white to-transparent dark:from-slate-950 sm:w-24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white to-transparent dark:from-slate-950 sm:w-24"
        />

        <div className="animate-ecosystem-marquee flex w-max items-center gap-5 px-4 py-1">
          {repeatedBrands.map((brand, idx) => {
            const isDuplicate = idx >= ECOSYSTEM_BRANDS.length;
            return (
              <div
                key={`${brand.name}-${idx}`}
                aria-hidden={isDuplicate}
                aria-label={isDuplicate ? undefined : brand.name}
                title={brand.name}
                className="group flex h-18 w-24 shrink-0 items-center justify-center rounded-2xl border border-[#E9E5EF] bg-[#FAF9FC] p-3.5 transition-all duration-300 hover:border-[#6B3FD6]/40 hover:bg-[#F5F1FA] hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:hover:border-purple-400/40 dark:hover:bg-slate-800/80 sm:h-20 sm:w-28"
              >
                <span className="inline-flex items-center justify-center [&>svg]:h-10 [&>svg]:w-10 sm:[&>svg]:h-12 sm:[&>svg]:w-12">
                  {brand.logo}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-4 text-center text-xs font-medium text-[#777486] dark:text-slate-400">
        Integrations: Coming soon
      </p>
    </section>
  );
}

