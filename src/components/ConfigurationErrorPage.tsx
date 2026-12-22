export interface ConfigurationErrorPageProps {
  message?: string;
}

export function ConfigurationErrorPage({ message }: ConfigurationErrorPageProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9FC] px-4 py-8 text-center text-[#252238] dark:bg-slate-950 dark:text-slate-100">
      <div
        role="alert"
        className="w-full max-w-lg space-y-4 rounded-xl border border-[#E9E5EF] bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
          Yajamaan CRM
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white">
          Configuration error
        </h1>
        <p className="text-sm text-[#777486] dark:text-slate-300">
          {message ??
            'The application could not start because required environment variables are missing.'}
        </p>
        <p className="text-xs text-[#777486] dark:text-slate-400">
          Please check that <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> are configured, then reload the page.
        </p>
      </div>
    </main>
  );
}

