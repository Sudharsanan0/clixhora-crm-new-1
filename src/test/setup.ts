import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// Allow lazy-loaded routes behind <Suspense> to finish transforming and mounting on slower machines.
configure({ asyncUtilTimeout: 15000 });

afterEach(() => {
  cleanup();
});
