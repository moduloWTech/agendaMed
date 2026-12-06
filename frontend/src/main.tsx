import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { LegalScreen } from './screens/LegalScreen'
import { AuthProvider } from './contexts/AuthContext'
import { PwaUpdateProvider } from './contexts/PwaUpdateContext'

import { GoogleOAuthProvider } from '@react-oauth/google';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function getLegalDocument(pathname: string) {
  switch (pathname.replace(/\/$/, '')) {
    case '/privacidade': return 'privacy';
    case '/termos': return 'terms';
    default: return null;
  }
}

const legalDocument = getLegalDocument(window.location.pathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {legalDocument ? (
      <LegalScreen documentType={legalDocument} />
    ) : (
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <PwaUpdateProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </PwaUpdateProvider>
      </GoogleOAuthProvider>
    )}
  </StrictMode>,
)
