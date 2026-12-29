import React from 'react';

interface FooterProps {
  onOpenPrivacy: () => void;
  onOpenBenchmarks: () => void;
  onOpenStudy: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenPrivacy,
  onOpenBenchmarks,
  onOpenStudy,
}) => {
  return (
    <footer className="mt-16 border-t border-slate-800 bg-[#080d1a] py-8">
      <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-editorial text-sm font-bold text-slate-100">Becon AI</span>
          <span aria-hidden="true">·</span>
          <span>Two-Question Verification Assistant: AI Origin &amp; Claim Truth</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onOpenStudy}
            className="btn-tactile bg-transparent p-0 text-xs font-medium text-slate-300 transition-colors hover:text-sky-400"
          >
            Verification Guides
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenBenchmarks}
            className="btn-tactile bg-transparent p-0 text-xs font-medium text-slate-300 transition-colors hover:text-sky-400"
          >
            Reproducible Eval Suite
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="btn-tactile bg-transparent p-0 text-xs font-medium text-slate-300 transition-colors hover:text-sky-400"
          >
            Privacy &amp; Upload Consent
          </button>
        </div>
      </div>
    </footer>
  );
};
