import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print mb-5 flex items-center gap-2.5 rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-amber-800" aria-hidden="true" />
      <p className="leading-relaxed">
        <strong className="font-semibold">Offline Courthouse Mode Active.</strong> All case
        documents, exhibits, PDF exports, and local file attachments continue to operate privately
        on this device without mobile reception.
      </p>
    </div>
  );
}
