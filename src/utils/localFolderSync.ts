/**
 * 100% Local File System Access API Helper (Direct USB / Local Folder Save)
 *
 * Uses the native Chromium File System Access API (`window.showSaveFilePicker`)
 * when available (Edge/Chrome on Windows 10/11 Portable & Desktop) so litigants
 * and CLC kiosks can save AES-256-GCM backups directly onto a private USB drive
 * or chosen case folder without leaving copies in the shared Downloads folder.
 *
 * Gracefully falls back to standard Blob anchor download on Firefox/Safari.
 */

export interface SaveLocalFileResult {
  saved: boolean;
  cancelled?: boolean;
  method: 'file-system-picker' | 'browser-download';
  fileName: string;
}

interface FilePickerAcceptType {
  description?: string;
  accept: Record<string, string[]>;
}

interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: FilePickerAcceptType[];
}

interface WritableFileStream {
  write: (data: Blob | string | ArrayBuffer | Uint8Array) => Promise<void>;
  close: () => Promise<void>;
}

interface FileSystemFileHandleLike {
  name?: string;
  createWritable: () => Promise<WritableFileStream>;
}

type WindowWithFilePicker = Window & {
  showSaveFilePicker?: (options?: SaveFilePickerOptions) => Promise<FileSystemFileHandleLike>;
};

export function supportsDirectFolderSave(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as WindowWithFilePicker).showSaveFilePicker === 'function'
  );
}

/**
 * Prompts the user to save a JSON/text file directly into a chosen folder or USB drive
 * using the File System Access API, falling back seamlessly to a browser download.
 */
export async function saveTextToLocalFolderOrDownload(params: {
  content: string;
  suggestedFileName: string;
  mimeType: string;
  description: string;
  extension: `.${string}`;
  preferPicker?: boolean;
}): Promise<SaveLocalFileResult> {
  const {
    content,
    suggestedFileName,
    mimeType,
    description,
    extension,
    preferPicker = true,
  } = params;

  const picker =
    preferPicker && typeof window !== 'undefined'
      ? (window as WindowWithFilePicker).showSaveFilePicker
      : undefined;

  if (typeof picker === 'function') {
    try {
      const handle = await picker({
        suggestedName: suggestedFileName,
        types: [
          {
            description,
            accept: {
              [mimeType.split(';')[0]]: [extension],
            },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return {
        saved: true,
        method: 'file-system-picker',
        fileName: handle.name || suggestedFileName,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return {
          saved: false,
          cancelled: true,
          method: 'file-system-picker',
          fileName: suggestedFileName,
        };
      }
      // Fall through to standard download if picker is blocked (e.g., restricted iframe)
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = suggestedFileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);

  return {
    saved: true,
    method: 'browser-download',
    fileName: suggestedFileName,
  };
}
