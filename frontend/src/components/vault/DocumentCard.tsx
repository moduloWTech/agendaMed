import { FileText, Image as ImageIcon, Download } from 'lucide-react';

interface DocumentCardProps {
  title: string;
  date: string;
  type: 'pdf' | 'image';
  url?: string;
}

export function DocumentCard({ title, date, type, url }: DocumentCardProps) {
  const Icon = type === 'pdf' ? FileText : ImageIcon;

  const handleDownload = async () => {
    if (!url) return;
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333';
    const finalUrl = url.startsWith('http') ? url : `${API_URL}${url}`;
    try {
      const response = await fetch(finalUrl);
      if (!response.ok) throw new Error('Erro ao baixar');
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = blobUrl;
      let extension = url.split('.').pop()?.split('?')[0] || 'jpg';
      if (extension.length > 4) extension = 'jpg';
      a.download = `${title.replace(/\s+/g, '_')}.${extension}`;
      document.body.appendChild(a);
      a.click();

      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.warn('Fallback para abrir em nova guia', err);
      window.open(finalUrl, '_blank');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 w-full p-4 rounded-[26px] flex items-center justify-between gap-3 shadow-[0_8px_28px_rgba(4,39,58,0.045)] dark:shadow-none border border-slate-100/80 dark:border-slate-800 mb-3.5 transition-all duration-300 hover:shadow-[0_12px_32px_rgba(4,39,58,0.08)]">
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
            type === 'pdf'
              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-500 dark:text-rose-400'
              : 'bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB]'
          }`}
        >
          <Icon className="w-5 h-5" strokeWidth={2.2} />
        </div>

        <div className="min-w-0">
          <h3 className="font-extrabold text-[#04273A] dark:text-white text-base line-clamp-1">{title}</h3>
          <p className="text-slate-400 dark:text-slate-500 font-medium text-xs mt-0.5">{date}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDownload}
        className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors shrink-0 ${
          url
            ? 'bg-[#CBE6EB]/55 dark:bg-slate-800 text-[#04273A] dark:text-[#CBE6EB] hover:bg-[#04273A] hover:text-white dark:hover:bg-[#CBE6EB] dark:hover:text-[#04273A] cursor-pointer'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed'
        }`}
        disabled={!url}
        title={url ? 'Fazer Download' : 'Arquivo indisponível'}
      >
        <Download className="w-4 h-4" strokeWidth={2.4} />
      </button>
    </div>
  );
}
