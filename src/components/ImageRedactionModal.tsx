import { PointerEvent, useEffect, useRef, useState } from 'react';
import { Check, Eraser, RotateCcw, Shield, Undo2, X } from 'lucide-react';

interface RedactionBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ImageRedactionModalProps {
  isOpen: boolean;
  exhibitCode: string;
  fileName: string;
  imageBlob: Blob | null;
  onClose: () => void;
  onSaveRedacted: (redactedFile: File) => Promise<void>;
}

export function ImageRedactionModal({
  isOpen,
  exhibitCode,
  fileName,
  imageBlob,
  onClose,
  onSaveRedacted,
}: ImageRedactionModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [boxes, setBoxes] = useState<RedactionBox[]>([]);
  const [drawingStart, setDrawingStart] = useState<{ x: number; y: number } | null>(null);
  const [draftBox, setDraftBox] = useState<RedactionBox | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !imageBlob) {
      setImgLoaded(false);
      setBoxes([]);
      setDraftBox(null);
      setDrawingStart(null);
      setSavedNotice(false);
      setSaveError(null);
      return;
    }
    const url = URL.createObjectURL(imageBlob);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.onerror = () => {
      setSaveError('Unable to decode this image file for redaction.');
    };
    img.src = url;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [isOpen, imageBlob]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        setBoxes((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!imgLoaded || !canvasRef.current || !imgRef.current) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    // Draw permanent solid black redaction boxes
    ctx.fillStyle = '#000000';
    for (const box of boxes) {
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }

    if (draftBox) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(draftBox.x, draftBox.y, draftBox.w, draftBox.h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, Math.round(canvas.width / 450));
      ctx.strokeRect(draftBox.x, draftBox.y, draftBox.w, draftBox.h);
    }
  }, [imgLoaded, boxes, draftBox]);

  if (!isOpen || !imageBlob) return null;

  const getCanvasPoint = (e: PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: Math.max(0, Math.min(canvas.width, (e.clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(canvas.height, (e.clientY - rect.top) * scaleY)),
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    setDrawingStart(pt);
    setDraftBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingStart) return;
    const pt = getCanvasPoint(e);
    setDraftBox({
      x: Math.min(drawingStart.x, pt.x),
      y: Math.min(drawingStart.y, pt.y),
      w: Math.abs(pt.x - drawingStart.x),
      h: Math.abs(pt.y - drawingStart.y),
    });
  };

  const finishStroke = (e?: PointerEvent<HTMLCanvasElement>) => {
    if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (draftBox && draftBox.w > 6 && draftBox.h > 6) {
      setBoxes((prev) => [...prev, draftBox]);
    }
    setDrawingStart(null);
    setDraftBox(null);
  };

  const handleSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !imgLoaded) return;
    setSaving(true);
    setSaveError(null);
    try {
      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!pngBlob) throw new Error('Failed to export flattened PNG.');
      const baseName = fileName.replace(/\.[^.]+$/, '');
      const suffix = boxes.length > 0 ? '-redacted' : '-clean';
      const outName =
        baseName.endsWith('-redacted') || baseName.endsWith('-clean')
          ? `${baseName}.png`
          : `${baseName}${suffix}.png`;
      const redactedFile = new File([pngBlob], outName, { type: 'image/png' });
      await onSaveRedacted(redactedFile);
      setSavedNotice(true);
      window.setTimeout(() => {
        onClose();
      }, 650);
    } catch {
      setSaveError('Could not save flattened image back to your local Evidence Vault.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-redaction-title"
      className="fixed inset-0 z-[70] bg-slate-900/75 flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white border border-slate-200 rounded-md max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="image-redaction-title"
              className="text-base font-semibold text-slate-900 inline-flex items-center gap-2"
            >
              <Shield className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <span>Local Image Redaction &amp; EXIF Scrub Studio — {exhibitCode}</span>
            </h2>
            <p className="text-xs text-slate-500">
              Drag with mouse, finger, or stylus over sensitive details (BSB/account numbers, TFN, Medicare, or residential address) to paint permanent solid-black boxes. Saving exports a flattened PNG with EXIF/GPS metadata stripped straight into your local Evidence Vault.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close redaction studio"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
            <span className="font-medium text-slate-800">{fileName}</span>
            <span aria-hidden="true">·</span>
            <span>
              {boxes.length} redaction {boxes.length === 1 ? 'box' : 'boxes'} applied
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBoxes((prev) => prev.slice(0, -1))}
              disabled={boxes.length === 0}
              title="Undo last redaction box (Ctrl+Z)"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo Box</span>
            </button>
            <button
              type="button"
              onClick={() => setBoxes([])}
              disabled={boxes.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear All</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !imgLoaded}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
            >
              {savedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Saved to Vault</span>
                </>
              ) : (
                <>
                  <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {saving
                      ? 'Flattening PNG…'
                      : boxes.length > 0
                        ? 'Burn Redactions & Save'
                        : 'Strip EXIF & Save Clean PNG'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {saveError && (
          <p className="px-6 py-2 bg-red-50 border-b border-red-200 text-xs text-red-800">
            {saveError}
          </p>
        )}

        <div className="flex-1 overflow-auto bg-slate-900/90 p-5 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="max-w-full max-h-[68vh] w-auto h-auto border border-slate-600 cursor-crosshair touch-none bg-white shadow-lg"
          />
        </div>
      </div>
    </div>
  );
}
