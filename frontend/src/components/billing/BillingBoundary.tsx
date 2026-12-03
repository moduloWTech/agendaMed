import { useEffect, useState } from 'react';
import { FeedbackModal } from '../ui/FeedbackModal';
import { useAuth } from '../../contexts/AuthContext';

export function BillingBoundary() {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  useEffect(() => {
    const show = (event: Event) => setMessage((event as CustomEvent<string>).detail);
    window.addEventListener('billing:required', show);
    return () => window.removeEventListener('billing:required', show);
  }, []);
  return <FeedbackModal isOpen={!!message} onClose={() => setMessage('')} title="Plano Família" message={message}
    onConfirm={user?.role === 'ADMIN' ? () => { window.location.href = '/assinatura'; } : undefined} confirmText="Ver plano" />;
}
