import { FormEvent, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';

interface PrivacyLockOverlayProps {
  isLocked: boolean;
  sessionPin: string;
  onUnlock: () => void;
  onSetSessionPin: (pin: string) => void;
}

export function PrivacyLockOverlay({
  isLocked,
  sessionPin,
  onUnlock,
  onSetSessionPin,
}: PrivacyLockOverlayProps) {
  const [enteredPin, setEnteredPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [newPin, setNewPin] = useState('');

  if (!isLocked) return null;

  const handleSubmitUnlock = (e: FormEvent) => {
    e.preventDefault();
    if (!sessionPin) {
      setError(null);
      onUnlock();
      return;
    }
    if (enteredPin.trim() === sessionPin) {
      setEnteredPin('');
      setError(null);
      onUnlock();
    } else {
      setError('Incorrect session PIN.');
    }
  };

  const handleSavePin = (e: FormEvent) => {
    e.preventDefault();
    onSetSessionPin(newPin.trim());
    setNewPin('');
    setShowPinSetup(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace privacy cover screen"
      className="fixed inset-0 z-[100] bg-slate-50 flex flex-col items-center justify-center p-6 no-print"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-md p-6 space-y-5 shadow-sm">
        <div className="space-y-1.5 border-b border-slate-200 pb-4">
          <p className="text-xs font-mono text-slate-500 uppercase tracking-wide inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-blue-900" aria-hidden="true" />
            <span>Privacy Screen Active</span>
          </p>
          <h1 className="font-editorial text-xl font-semibold text-slate-900">
            Workspace Temporarily Concealed
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Your case particulars, exhibits, and affidavit drafts are hidden from view. All local
            data remains safely saved on this device.
          </p>
        </div>

        <form onSubmit={handleSubmitUnlock} className="space-y-3">
          {sessionPin && (
            <div>
              <label
                htmlFor="privacy-unlock-pin"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Enter Session PIN to Resume
              </label>
              <input
                id="privacy-unlock-pin"
                type="password"
                autoFocus
                value={enteredPin}
                onChange={(e) => {
                  setEnteredPin(e.target.value);
                  setError(null);
                }}
                placeholder="Enter PIN..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
          >
            <Unlock className="w-4 h-4" aria-hidden="true" />
            <span>Resume Workspace</span>
          </button>
        </form>

        <div className="pt-3 border-t border-slate-200 space-y-2.5 text-xs text-slate-500">
          <div className="flex items-center justify-between gap-2">
            <span>Shortcut: Ctrl+Shift+L toggles cover screen</span>
            <button
              type="button"
              onClick={() => setShowPinSetup((v) => !v)}
              className="text-blue-900 hover:text-blue-950 underline underline-offset-4 cursor-pointer"
            >
              {sessionPin ? 'Change PIN' : 'Set Session PIN'}
            </button>
          </div>

          {showPinSetup && (
            <form onSubmit={handleSavePin} className="flex gap-2 pt-1">
              <input
                type="password"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Optional 4+ digit PIN (blank clears)"
                className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded text-slate-900"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded cursor-pointer"
              >
                Save
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
