export interface AuthUrlError {
  error: string | null;
  errorCode: string | null;
  errorDescription: string | null;
}

/**
 * Extracts Supabase auth error parameters from either URL hash (#error=...)
 * or query string (?error=...). Works with both React Router location values
 * and window.location.
 */
export function parseAuthUrlError(search: string, hash: string): AuthUrlError | null {
  const cleanSearch = search.startsWith('?') ? search.slice(1) : search;
  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;

  const searchParams = new URLSearchParams(cleanSearch);
  const hashParams = new URLSearchParams(cleanHash);

  const error = searchParams.get('error') ?? hashParams.get('error');
  const errorCode = searchParams.get('error_code') ?? hashParams.get('error_code');
  const errorDescription =
    searchParams.get('error_description') ?? hashParams.get('error_description');

  if (!error && !errorCode) {
    return null;
  }

  return {
    error,
    errorCode,
    errorDescription,
  };
}

