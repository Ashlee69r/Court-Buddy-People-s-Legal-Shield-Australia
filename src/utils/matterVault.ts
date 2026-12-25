import { WORKSPACE_BACKUP_KEY, WORKSPACE_STORAGE_KEY } from '../hooks/useWorkspaceAutoSave';

export const MATTERS_VAULT_KEY = 'court_buddy_au_matters_v1';
export const MATTERS_VAULT_BACKUP_KEY = 'court_buddy_au_matters_v1_backup';

export interface MatterRecord<T> {
  id: string;
  createdAt: string;
  updatedAt: string;
  workspace: T;
}

export interface MattersVault<T> {
  version: 1;
  activeMatterId: string;
  matters: MatterRecord<T>[];
}

export function createMatterId(): string {
  return `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function loadInitialMattersVault<T>(
  normalizeWorkspace: (raw: unknown) => T | null,
  fallbackWorkspace: T
): {
  vault: MattersVault<T>;
  recoveredFromBackup: boolean;
  lastSavedAt: Date | null;
} {
  if (typeof window === 'undefined') {
    const id = 'mat-default';
    const now = new Date().toISOString();
    return {
      vault: {
        version: 1,
        activeMatterId: id,
        matters: [{ id, createdAt: now, updatedAt: now, workspace: fallbackWorkspace }],
      },
      recoveredFromBackup: false,
      lastSavedAt: null,
    };
  }

  const parseVault = (raw: string): { vault: MattersVault<T>; savedAt: Date | null } | null => {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const payload =
        parsed && typeof parsed === 'object' && 'data' in parsed && parsed.data
          ? (parsed.data as Record<string, unknown>)
          : parsed;
      const savedAtRaw =
        parsed && typeof parsed === 'object' && typeof parsed.savedAt === 'string'
          ? new Date(parsed.savedAt)
          : null;
      const savedAt = savedAtRaw && !Number.isNaN(savedAtRaw.getTime()) ? savedAtRaw : null;

      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.matters)) {
        return null;
      }

      const validMatters: MatterRecord<T>[] = [];
      for (const item of payload.matters) {
        if (!item || typeof item !== 'object') continue;
        const m = item as Record<string, unknown>;
        const normalized = normalizeWorkspace(m.workspace);
        if (!normalized) continue;
        validMatters.push({
          id: typeof m.id === 'string' && m.id ? m.id : createMatterId(),
          createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
          updatedAt: typeof m.updatedAt === 'string' ? m.updatedAt : new Date().toISOString(),
          workspace: normalized,
        });
      }

      if (validMatters.length === 0) return null;

      const activeId =
        typeof payload.activeMatterId === 'string' &&
        validMatters.some((m) => m.id === payload.activeMatterId)
          ? payload.activeMatterId
          : validMatters[0].id;

      return {
        vault: {
          version: 1,
          activeMatterId: activeId,
          matters: validMatters,
        },
        savedAt,
      };
    } catch {
      return null;
    }
  };

  let primaryCorrupted = false;

  try {
    const rawVault = window.localStorage.getItem(MATTERS_VAULT_KEY);
    if (rawVault) {
      const parsed = parseVault(rawVault);
      if (parsed) {
        return {
          vault: parsed.vault,
          recoveredFromBackup: false,
          lastSavedAt: parsed.savedAt,
        };
      }
      primaryCorrupted = true;
    }
  } catch {
    primaryCorrupted = true;
  }

  try {
    const rawBackup = window.localStorage.getItem(MATTERS_VAULT_BACKUP_KEY);
    if (rawBackup) {
      const parsed = parseVault(rawBackup);
      if (parsed) {
        return {
          vault: parsed.vault,
          recoveredFromBackup: primaryCorrupted,
          lastSavedAt: parsed.savedAt,
        };
      }
    }
  } catch {
    // Continue to legacy migration
  }

  // Seamless zero-data-loss migration from legacy single-workspace key
  for (const legacyKey of [WORKSPACE_STORAGE_KEY, WORKSPACE_BACKUP_KEY]) {
    try {
      const legacyRaw = window.localStorage.getItem(legacyKey);
      if (!legacyRaw) continue;
      const parsed = JSON.parse(legacyRaw) as Record<string, unknown>;
      const inner =
        parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
      const normalized = normalizeWorkspace(inner);
      if (normalized) {
        const now = new Date().toISOString();
        const id = 'mat-primary';
        const savedAtRaw =
          parsed && typeof parsed === 'object' && typeof parsed.savedAt === 'string'
            ? new Date(parsed.savedAt)
            : null;
        return {
          vault: {
            version: 1,
            activeMatterId: id,
            matters: [{ id, createdAt: now, updatedAt: now, workspace: normalized }],
          },
          recoveredFromBackup: legacyKey === WORKSPACE_BACKUP_KEY,
          lastSavedAt: savedAtRaw && !Number.isNaN(savedAtRaw.getTime()) ? savedAtRaw : null,
        };
      }
    } catch {
      // Ignore corrupt legacy entry
    }
  }

  const now = new Date().toISOString();
  const id = 'mat-sample';
  return {
    vault: {
      version: 1,
      activeMatterId: id,
      matters: [{ id, createdAt: now, updatedAt: now, workspace: fallbackWorkspace }],
    },
    recoveredFromBackup: false,
    lastSavedAt: null,
  };
}
