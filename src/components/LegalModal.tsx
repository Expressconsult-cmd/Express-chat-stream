import {Lock, ShieldCheck, X} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import type {LegalPageSlug} from '../types/platform';

interface LegalModalProps {
  activeSlug: LegalPageSlug | null;
  onSelectSlug: (slug: LegalPageSlug) => void;
  onClose: () => void;
}

export function LegalModal({
  activeSlug,
  onSelectSlug,
  onClose,
}: LegalModalProps) {
  const {legalPages} = useAuth();
  if (!activeSlug) return null;

  const doc = legalPages[activeSlug];
  const tabs: Array<{slug: LegalPageSlug; label: string}> = [
    {slug: 'privacy', label: 'Privacy Policy'},
    {slug: 'terms', label: 'Terms & Conditions'},
    {slug: 'security', label: 'Security & Trust'},
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1420] rounded-xl shadow-2xl overflow-hidden animate-overlay-pop">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
              {doc.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal dialog"
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-2.5 border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0B0F17] flex items-center gap-2 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.slug}
              type="button"
              onClick={() => onSelectSlug(tab.slug)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSlug === tab.slug
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 pb-3 border-b border-slate-200 dark:border-slate-800/80">
            <span>{doc.summary}</span>
            <span className="font-mono tabular-nums text-slate-500">
              Effective {doc.effectiveDate}
            </span>
          </div>

          <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {doc.content}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] flex items-center justify-between gap-4">
          <span className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
            <span>Protected by verified authentication and room isolation</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg transition-colors whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
