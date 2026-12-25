/**
 * Optional Institutional Co-Branding & CLC / Legal Aid Kiosk Profile
 *
 * Stored 100% locally in browser `localStorage`. Allows Community Legal Centres
 * (CLCs), university legal clinics, Women's Legal Services, and Legal Aid duty
 * desks deploying Court Buddy Portable or Kiosk builds to stamp their centre
 * name, duty desk phone, and kiosk room onto Duty Lawyer Mention Cards and
 * CLC Triage Dossiers.
 */

export const CLC_BRANDING_STORAGE_KEY = 'court_buddy_clc_branding_v1';

export interface InstitutionalBrandingProfile {
  enabled: boolean;
  organisationName: string;
  dutyDeskPhone: string;
  kioskLocationLabel: string;
  sharedKioskReminder: boolean;
}

export const DEFAULT_INSTITUTIONAL_BRANDING: InstitutionalBrandingProfile = {
  enabled: false,
  organisationName: '',
  dutyDeskPhone: '',
  kioskLocationLabel: '',
  sharedKioskReminder: false,
};

export function loadInstitutionalBranding(): InstitutionalBrandingProfile {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_INSTITUTIONAL_BRANDING };
  }
  try {
    const raw = window.localStorage.getItem(CLC_BRANDING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_INSTITUTIONAL_BRANDING };
    const parsed = JSON.parse(raw) as Partial<InstitutionalBrandingProfile>;
    return {
      enabled: Boolean(parsed.enabled),
      organisationName: typeof parsed.organisationName === 'string' ? parsed.organisationName.slice(0, 96) : '',
      dutyDeskPhone: typeof parsed.dutyDeskPhone === 'string' ? parsed.dutyDeskPhone.slice(0, 40) : '',
      kioskLocationLabel:
        typeof parsed.kioskLocationLabel === 'string' ? parsed.kioskLocationLabel.slice(0, 72) : '',
      sharedKioskReminder: Boolean(parsed.sharedKioskReminder),
    };
  } catch {
    return { ...DEFAULT_INSTITUTIONAL_BRANDING };
  }
}

export function saveInstitutionalBranding(
  profile: InstitutionalBrandingProfile
): InstitutionalBrandingProfile {
  const sanitized: InstitutionalBrandingProfile = {
    enabled: Boolean(profile.enabled),
    organisationName: (profile.organisationName || '').trim().slice(0, 96),
    dutyDeskPhone: (profile.dutyDeskPhone || '').trim().slice(0, 40),
    kioskLocationLabel: (profile.kioskLocationLabel || '').trim().slice(0, 72),
    sharedKioskReminder: Boolean(profile.sharedKioskReminder),
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CLC_BRANDING_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }
  return sanitized;
}

export function formatCoBrandingMastheadLine(
  branding: InstitutionalBrandingProfile | null | undefined
): string | null {
  if (!branding || !branding.enabled || !branding.organisationName.trim()) {
    return null;
  }
  const parts = [branding.organisationName.trim()];
  if (branding.kioskLocationLabel.trim()) {
    parts.push(branding.kioskLocationLabel.trim());
  }
  if (branding.dutyDeskPhone.trim()) {
    parts.push(`Duty Desk: ${branding.dutyDeskPhone.trim()}`);
  }
  return parts.join('  |  ');
}
