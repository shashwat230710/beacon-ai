import React from 'react';
import { X } from 'lucide-react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacyModalTitle"
      className="fixed inset-0 z-50 grid place-items-center bg-[#020617]/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-700 bg-[#111827] p-7 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close privacy dialog"
          onClick={onClose}
          className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0d1526] text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="font-mono-tabular text-xs font-medium text-sky-400">
          Data Handling &amp; Transparency
        </p>
        <h2 id="privacyModalTitle" className="font-editorial mt-1 text-2xl font-bold text-slate-50">
          Privacy &amp; Local Forensic Processing
        </h2>

        <div className="mt-5 space-y-4 border-t border-b border-slate-800 py-5 text-sm leading-relaxed text-slate-300">
          <p className="m-0">
            <strong className="text-slate-100">Client-Side Forensics by Default: </strong>
            Text ensemble scoring, Error Level Analysis (ELA), Laplacian sensor noise estimation, video keyframe extraction, and Web Audio waveform DSP execute entirely inside your browser session.
          </p>
          <p className="m-0">
            <strong className="text-slate-100">Optional Live Web Cross-Check: </strong>
            Only when you explicitly click "Run Live Web Cross-Check" is your submitted claim or media excerpt sent to the server verification route for live search grounding, with zero server-side prompt retention.
          </p>
          <p className="m-0">
            <strong className="text-slate-100">Analyst Feedback: </strong>
            Optional verdict accuracy feedback is stored locally in your browser storage for review and is never transmitted to third-party trackers.
          </p>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-sm font-semibold text-white transition-all hover:from-blue-500 hover:to-indigo-500"
          >
            Close Notice
          </button>
        </div>
      </div>
    </div>
  );
};
