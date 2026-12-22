import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigurationErrorPage } from './components/ConfigurationErrorPage.tsx';
import './index.css';

const root = createRoot(document.getElementById('root')!);

import('./App.tsx')
  .then(({ default: App }) => {
    root.render(
      <StrictMode>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </StrictMode>,
    );
  })
  .catch((error: unknown) => {
    const message =
      error instanceof Error
        ? error.message
        : 'Required application configuration is missing.';
    root.render(
      <StrictMode>
        <ConfigurationErrorPage message={message} />
      </StrictMode>,
    );
  });
