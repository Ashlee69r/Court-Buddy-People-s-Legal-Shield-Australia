/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';

export const WORKSPACE_STORAGE_KEY = 'court_buddy_au_workspace_v1';
export const WORKSPACE_BACKUP_KEY = 'court_buddy_au_workspace_v1_backup';

export type AutoSaveStatus = 'saved' | 'pending' | 'saving' | 'error';

interface SavedWorkspaceEnvelope<T> {
  version: 1;
  savedAt: string;
  data: T;
}

export interface LoadedWorkspaceResult<T> {
  data: T;
  lastSavedAt: Date | null;
  recoveredFromBackup: boolean;
}

function isEnvelope<T>(value: unknown): value is SavedWorkspaceEnvelope<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'data' in value &&
    'savedAt' in value &&
    typeof (value as SavedWorkspaceEnvelope<T>).savedAt === 'string'
  );
}

function parseSavedEntry<T>(
  raw: string,
  normalize: (raw: unknown) => T | null
): { data: T; lastSavedAt: Date | null } | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isEnvelope<unknown>(parsed)) {
      const normalized = normalize(parsed.data);
      if (!normalized) return null;
      const parsedDate = new Date(parsed.savedAt);
      return {
        data: normalized,
        lastSavedAt: Number.isNaN(parsedDate.getTime()) ? null : parsedDate,
      };
    }

    // Backwards compatibility with earlier un-enveloped workspace payloads
    const legacyNormalized = normalize(parsed);
    if (!legacyNormalized) return null;
    return {
      data: legacyNormalized,
      lastSavedAt: null,
    };
  } catch {
    return null;
  }
}

export function loadSavedWorkspace<T>(
  normalize: (raw: unknown) => T | null,
  fallback: T,
  storageKey: string = WORKSPACE_STORAGE_KEY,
  backupKey: string = WORKSPACE_BACKUP_KEY
): LoadedWorkspaceResult<T> {
  if (typeof window === 'undefined') {
    return { data: fallback, lastSavedAt: null, recoveredFromBackup: false };
  }

  let primaryCorrupted = false;

  try {
    const primaryRaw = window.localStorage.getItem(storageKey);
    if (primaryRaw) {
      const primaryParsed = parseSavedEntry(primaryRaw, normalize);
      if (primaryParsed) {
        return {
          data: primaryParsed.data,
          lastSavedAt: primaryParsed.lastSavedAt,
          recoveredFromBackup: false,
        };
      }
      primaryCorrupted = true;
    }
  } catch {
    primaryCorrupted = true;
  }

  // Fallback to rolling backup copy if primary entry was missing or corrupted
  try {
    const backupRaw = window.localStorage.getItem(backupKey);
    if (backupRaw) {
      const backupParsed = parseSavedEntry(backupRaw, normalize);
      if (backupParsed) {
        return {
          data: backupParsed.data,
          lastSavedAt: backupParsed.lastSavedAt,
          recoveredFromBackup: primaryCorrupted,
        };
      }
    }
  } catch {
    // Ignore backup read errors and fall back to default state
  }

  return { data: fallback, lastSavedAt: null, recoveredFromBackup: false };
}

export interface UseWorkspaceAutoSaveOptions {
  storageKey?: string;
  backupKey?: string;
  debounceMs?: number;
  intervalMs?: number;
  initialSavedAt?: Date | null;
}

export interface UseWorkspaceAutoSaveResult {
  status: AutoSaveStatus;
  lastSavedAt: Date | null;
  errorMessage: string | null;
  saveNow: () => boolean;
}

export function useWorkspaceAutoSave<T>(
  data: T,
  options: UseWorkspaceAutoSaveOptions = {}
): UseWorkspaceAutoSaveResult {
  const {
    storageKey = WORKSPACE_STORAGE_KEY,
    backupKey = WORKSPACE_BACKUP_KEY,
    debounceMs = 1500,
    intervalMs = 30000,
    initialSavedAt = null,
  } = options;

  const [status, setStatus] = useState<AutoSaveStatus>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(initialSavedAt);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const latestDataRef = useRef<T>(data);
  const lastSavedSerializedRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  if (lastSavedSerializedRef.current === null) {
    try {
      lastSavedSerializedRef.current = JSON.stringify(data);
    } catch {
      lastSavedSerializedRef.current = '';
    }
  }

  latestDataRef.current = data;

  const persistSnapshot = useCallback(
    (force: boolean): boolean => {
      if (typeof window === 'undefined') return false;

      let serializedData: string;
      try {
        serializedData = JSON.stringify(latestDataRef.current);
      } catch {
        setStatus('error');
        setErrorMessage('Could not serialise workspace changes. Export your Case Pack.');
        return false;
      }

      if (!force && serializedData === lastSavedSerializedRef.current) {
        return true;
      }

      setStatus('saving');

      const now = new Date();
      const envelope: SavedWorkspaceEnvelope<T> = {
        version: 1,
        savedAt: now.toISOString(),
        data: latestDataRef.current,
      };
      const payload = JSON.stringify(envelope);

      try {
        // Rotate previous valid primary payload into the rolling backup slot
        const existingPrimary = window.localStorage.getItem(storageKey);
        if (existingPrimary && existingPrimary !== payload) {
          try {
            window.localStorage.setItem(backupKey, existingPrimary);
          } catch {
            // Backup write failed (likely tight quota); proceed with primary save
          }
        }

        window.localStorage.setItem(storageKey, payload);
        lastSavedSerializedRef.current = serializedData;
        setLastSavedAt(now);
        setStatus('saved');
        setErrorMessage(null);
        return true;
      } catch {
        // Retry once after freeing the backup slot in case storage quota was reached
        try {
          window.localStorage.removeItem(backupKey);
          window.localStorage.setItem(storageKey, payload);
          lastSavedSerializedRef.current = serializedData;
          setLastSavedAt(now);
          setStatus('saved');
          setErrorMessage(null);
          return true;
        } catch {
          setStatus('error');
          setErrorMessage(
            'Browser storage is full or unavailable. Export your Case Pack to avoid losing edits.'
          );
          return false;
        }
      }
    },
    [backupKey, storageKey]
  );

  // Debounced auto-save after edits settle
  useEffect(() => {
    let serialized: string;
    try {
      serialized = JSON.stringify(data);
    } catch {
      return;
    }

    if (serialized === lastSavedSerializedRef.current) {
      return;
    }

    setStatus((prev) => (prev === 'error' ? 'error' : 'pending'));

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      persistSnapshot(false);
    }, debounceMs);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [data, debounceMs, persistSnapshot]);

  // Periodic checkpointing during continuous long drafting sessions
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      persistSnapshot(false);
    }, intervalMs);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [intervalMs, persistSnapshot]);

  // Immediate flush when hiding tab or leaving the page
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        persistSnapshot(false);
      }
    };

    const handleBeforeUnload = () => {
      persistSnapshot(false);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [persistSnapshot]);

  const saveNow = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    return persistSnapshot(true);
  }, [persistSnapshot]);

  return {
    status,
    lastSavedAt,
    errorMessage,
    saveNow,
  };
}
