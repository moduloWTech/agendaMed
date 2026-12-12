import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { BetaLandingScreen } from './screens/BetaLandingScreen'
import { LegalScreen } from './screens/LegalScreen'
import { AuthProvider } from './contexts/AuthContext'
import { PwaUpdateProvider } from './contexts/PwaUpdateContext'

import { GoogleOAuthProvider } from '@react-oauth/google';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const normalizedPathname = window.location.pathname.replace(/\/$/, '');

function getLegalDocument(pathname: string) {
  switch (pathname) {
    case '/privacidade': return 'privacy';
    case '/termos': return 'terms';
    default: return null;
  }
}

const isBetaLanding = normalizedPathname === '/beta';
const legalDocument = getLegalDocument(normalizedPathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isBetaLanding ? (
      <BetaLandingScreen />
    ) : legalDocument ? (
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
