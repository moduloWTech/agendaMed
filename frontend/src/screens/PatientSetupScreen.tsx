import { useState } from 'react';
import { HeartHandshake } from 'lucide-react';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

export function PatientSetupScreen() {
  const { user, setActivePatient } = useAuth();
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await api.post('/api/patients', {
        name,
        birthDate: birthDate || undefined,
        userId: user?.id,
      });

      if (response && response.id) {
        setActivePatient(response);
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao criar paciente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 w-full h-full bg-[#F4F7FA] dark:bg-slate-950 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[32px] shadow-[0_20px_60px_rgba(4,39,58,0.08)] dark:shadow-black/40 border border-slate-100 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-400">
        {/* Warm Editorial Photo Header */}
        <div className="relative h-36 w-full overflow-hidden">
          <img
            src="/images/onboarding-care-family.jpg"
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#04273A]/85 via-[#04273A]/35 to-transparent" />
          <div className="absolute bottom-4 left-6 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-[#CBE6EB]">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#CBE6EB] block">
                Primeiro passo
              </span>
              <h2 className="text-xl font-black text-white tracking-tight leading-tight">
                Configuração Inicial
              </h2>
            </div>
          </div>
        </div>

        <div className="p-7">
          <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-6">
            Para começarmos, qual é o nome da primeira pessoa que receberá os cuidados da sua família?
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Nome do Paciente"
              type="text"
              placeholder="Ex: Dona Maria"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <Input
              label="Data de Nascimento (Opcional)"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />

            {error && (
              <div className="bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 p-3.5 rounded-2xl text-sm font-medium border border-rose-100 dark:border-rose-900/50">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" fullWidth disabled={isLoading} className="mt-2 py-3.5 rounded-full">
              {isLoading ? 'Salvando...' : 'Começar a usar'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
