import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, FileText, ArrowUpRight } from 'lucide-react';
import { DocumentCard } from '../components/vault/DocumentCard';
import { AddDocumentModal } from '../components/vault/AddDocumentModal';
import { MedicalReportModal } from '../components/reports/MedicalReportModal';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { useRealtimeSync } from '../services/supabase';

const CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'recipe', label: 'Receitas' },
  { id: 'exam', label: 'Exames' },
  { id: 'report', label: 'Laudos' },
];

export function VaultScreen() {
  const { activePatient } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [documents, setDocuments] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const fetchDocuments = useCallback(async () => {
    if (!activePatient) return;
    try {
      const data = await api.get(`/api/patients/${activePatient.id}/documents`);
      setDocuments(data || []);
    } catch (error) {
      console.error('Falha ao buscar documentos', error);
    }
  }, [activePatient]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useRealtimeSync(['Document'], fetchDocuments);

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch = doc.title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (!activePatient) {
    return (
      <div className="flex flex-col w-full h-full min-h-screen bg-[#F4F7FA] dark:bg-slate-950 px-4 pt-12 items-center justify-center text-center">
        <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-4" />
        <p className="text-slate-500 dark:text-slate-400 font-medium">
          Selecione ou crie um paciente no Perfil para ver o Prontuário.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* ============================================================ */}
      {/* 📱 MODO MOBILE REDESENHADO — LEVE E AREJADO (< md)           */}
      {/* ============================================================ */}
      <div className="flex flex-col w-full min-h-screen bg-[#F4F7FA] dark:bg-slate-950 md:hidden pb-32 animate-in fade-in duration-300">
        <header className="w-full px-6 pt-6 pb-4 sticky top-0 z-20 bg-[#F4F7FA]/92 dark:bg-slate-950/92 backdrop-blur-md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[11px] font-bold text-[#175C7A] dark:text-[#CBE6EB] uppercase tracking-widest">
                Cofre Digital
              </p>
              <h1 className="text-2xl font-black text-[#04273A] dark:text-white tracking-tight">
                Prontuário
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              aria-label="Adicionar documento"
              className="h-11 px-4 rounded-2xl bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#04273A]/15 active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Enviar</span>
            </button>
          </div>

          <div className="w-full bg-white dark:bg-slate-900 h-12 rounded-2xl shadow-[0_4px_16px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800 flex items-center px-4 gap-3 text-slate-400">
            <Search className="w-4 h-4 shrink-0" />
            <input
              type="text"
              placeholder="Buscar documento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent w-full text-slate-800 dark:text-slate-100 outline-none text-sm font-medium placeholder-slate-400"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pt-3.5 pb-1 scrollbar-hide">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-100 dark:border-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </header>

        <div className="flex-1 px-6 pt-2">
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="w-full mb-6 p-4 bg-[#04273A] text-white rounded-[26px] flex items-center justify-between gap-3 shadow-lg shadow-[#04273A]/15 active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-white/12 text-[#CBE6EB] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="text-left min-w-0">
                <span className="font-extrabold text-sm block truncate">Gerar Relatório Médico (PDF)</span>
                <span className="text-xs text-slate-300 block truncate">
                  Histórico completo de adesão para consulta
                </span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#CBE6EB] text-[#04273A] flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-4 h-4" strokeWidth={2.4} />
            </div>
          </button>

          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Documentos Recentes
            </h2>
            <span className="text-xs font-bold text-[#175C7A] dark:text-[#CBE6EB]">
              Total: {filteredDocuments.length}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            {filteredDocuments.length > 0 ? (
              filteredDocuments.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  title={doc.title}
                  date={new Date(doc.date).toLocaleDateString('pt-BR')}
                  type={doc.category === 'recipe' ? 'pdf' : 'image'}
                  url={doc.fileUrl}
                />
              ))
            ) : (
              <div className="text-center bg-white dark:bg-slate-900 rounded-[26px] py-12 px-6 border border-slate-100 dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  Nenhum documento encontrado.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 🖥️ MODO DESKTOP & TABLET DEDICADO (Visível a partir de md:)    */}
      {/* ============================================================ */}
      <div className="hidden md:flex flex-col gap-7 w-full pt-4 animate-in fade-in duration-300">
        <div className="bg-[#04273A] rounded-[32px] p-7 lg:p-9 text-white shadow-[0_20px_50px_rgba(4,39,58,0.16)] relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#CBE6EB] text-[11px] font-bold uppercase tracking-wider mb-3">
              <FileText className="w-3.5 h-3.5" />
              <span>Cofre Digital & Prontuário Médico</span>
            </div>

            <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-white">
              Documentos & Exames • {activePatient.name}
            </h1>

            <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
              Centralize prescrições médicas, laudos laboratoriais e gere relatórios clínicos em PDF com 1 clique para as consultas.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="flex items-center gap-2 px-5 py-3.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold text-sm rounded-full backdrop-blur-md active:scale-95 transition-all cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#CBE6EB]" />
              <span>Gerar Relatório PDF</span>
            </button>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-6 py-3.5 bg-[#CBE6EB] hover:bg-white text-[#04273A] font-extrabold text-sm rounded-full shadow-lg shadow-black/20 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-5 h-5" strokeWidth={2.5} />
              <span>Adicionar Documento</span>
            </button>
          </div>

          <div className="absolute -top-16 -right-16 w-80 h-80 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-[26px] shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none border border-slate-100 dark:border-slate-800">
          <div className="w-full sm:w-80 bg-[#F4F7FA] dark:bg-slate-800/80 h-11 rounded-2xl flex items-center px-3.5 gap-2.5 text-slate-400 border border-transparent focus-within:border-[#04273A] dark:focus-within:border-[#CBE6EB] transition-all">
            <Search className="w-4 h-4 shrink-0" />
            <input
              type="text"
              placeholder="Buscar pelo título do documento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent w-full text-slate-800 dark:text-slate-100 outline-none text-xs font-semibold"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] shadow-xs'
                    : 'bg-[#F4F7FA] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full">
          {filteredDocuments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4 text-center bg-white dark:bg-slate-900 rounded-[28px] border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgba(4,39,58,0.04)] dark:shadow-none">
              <div className="w-18 h-18 bg-[#CBE6EB]/45 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 text-[#04273A] dark:text-[#CBE6EB]">
                <FileText className="w-9 h-9" />
              </div>
              <h3 className="text-xl font-extrabold text-[#04273A] dark:text-white mb-2">
                Nenhum documento encontrado
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mb-6">
                Guarde receitas médicas, fotos de medicamentos e laudos de exames para acesso rápido de toda a equipe.
              </p>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-6 py-3 bg-[#04273A] dark:bg-[#CBE6EB] text-white dark:text-[#04273A] font-bold text-sm rounded-full shadow-md hover:bg-[#175C7A] transition-all cursor-pointer"
              >
                + Enviar o Primeiro Documento
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDocuments.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  title={doc.title}
                  date={new Date(doc.date).toLocaleDateString('pt-BR')}
                  type={doc.category === 'recipe' ? 'pdf' : 'image'}
                  url={doc.fileUrl}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {isModalOpen && <AddDocumentModal onClose={() => setIsModalOpen(false)} />}

      {isReportModalOpen && activePatient && (
        <MedicalReportModal
          patientId={activePatient.id}
          patientName={activePatient.name}
          onClose={() => setIsReportModalOpen(false)}
        />
      )}
    </div>
  );
}
