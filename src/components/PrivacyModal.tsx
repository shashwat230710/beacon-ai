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
        className="fade-in-panel relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-700 bg-[#111827] p-7 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close privacy dialog"
          onClick={onClose}
          className="btn-tactile absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-[#0d1526] text-slate-300 hover:border-slate-500 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="font-mono-tabular text-xs font-medium text-sky-400">
          Becon AI 2.0 · Data Handling &amp; Upload Consent
        </p>
        <h2 id="privacyModalTitle" className="font-editorial mt-1 text-2xl font-bold text-slate-50">
          Privacy, Server Checks &amp; Local Processing
        </h2>

        <div className="mt-5 space-y-4 border-t border-b border-slate-800 py-5 text-sm leading-relaxed text-slate-300">
          <p className="m-0">
            <strong className="text-slate-100">What Runs Locally in Your Browser: </strong>
            C2PA / EXIF binary header checks, Scam Shield text scanning, style signals, ELA heatmaps, video keyframe extraction, and Web Audio DSP run inside your browser without uploading files.
          </p>
          <p className="m-0">
            <strong className="text-slate-100">When Content Leaves Your Device (Consent Required): </strong>
            Server-assisted features — fetching a submitted article URL, running Screenshot OCR, and running Live Evidence Claim Checking — transmit your submitted text, URL, or screenshot to the Becon AI server only when the upload consent checkbox is enabled. Uploaded files are not saved to permanent storage and are discarded immediately after processing.
          </p>
          <p className="m-0">
            <strong className="text-slate-100">Shareable Report Cards &amp; Human Review Queue: </strong>
            Only the text summary you explicitly choose to publish via "Share Report Card" or submit to the "Human Review Queue" is stored temporarily in server memory for sharing or review.
          </p>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile btn-primary-sheen min-h-[40px] rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:from-blue-500 hover:to-indigo-500"
          >
            Close Notice
          </button>
        </div>
      </div>
    </div>
  );
};
