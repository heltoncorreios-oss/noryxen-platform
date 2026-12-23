export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}

export function sanitizeText(value: unknown, maxLength = 300): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

/**
 * Validates URLs for solution access or installer download.
 * Accepts empty string, safe relative `/downloads/...` paths, or `http:`/`https:` URLs.
 * Explicitly blocks `javascript:`, `data:`, `vbscript:`, and path traversal.
 */
export function validateSafeUrl(raw: unknown): { valid: boolean; value: string; error?: string } {
  if (raw === null || raw === undefined) {
    return { valid: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'URL inválida.' };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, value: '' };
  }

  if (trimmed.length > 500) {
    return { valid: false, value: '', error: 'URL excede o limite de 500 caracteres.' };
  }

  if (trimmed.startsWith('/downloads/')) {
    if (trimmed.includes('..') || trimmed.includes('\\')) {
      return { valid: false, value: '', error: 'Caminho de download inválido.' };
    }
    return { valid: true, value: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        value: '',
        error: 'Apenas URLs http://, https:// ou /downloads/ são permitidas.',
      };
    }
    return { valid: true, value: parsed.toString() };
  } catch {
    return {
      valid: false,
      value: '',
      error: 'Formato de URL inválido. Utilize https://... ou /downloads/arquivo.exe',
    };
  }
}

export function validateAccessUrl(raw: unknown): { valid: boolean; value: string; error?: string } {
  if (raw === null || raw === undefined) {
    return { valid: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Endereço de acesso inválido.' };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, value: '' };
  }

  if (trimmed.length > 500) {
    return { valid: false, value: '', error: 'Endereço de acesso excede 500 caracteres.' };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        value: '',
        error: 'Informe uma URL iniciando com http:// ou https://.',
      };
    }
    return { valid: true, value: parsed.toString() };
  } catch {
    return {
      valid: false,
      value: '',
      error: 'Formato de URL inválido. Utilize https://...',
    };
  }
}

export const ALLOWED_PUBLICATION_TYPES = ['online', 'windows', 'android'] as const;
export type PublicationType = (typeof ALLOWED_PUBLICATION_TYPES)[number];

export const ALLOWED_INSTALLER_PLATFORMS = ['windows', 'android'] as const;
export type InstallerPlatform = (typeof ALLOWED_INSTALLER_PLATFORMS)[number];

export const ALLOWED_SOLUTION_STATUSES = ['active', 'deploying', 'maintenance', 'draft'] as const;
export type SolutionStatus = (typeof ALLOWED_SOLUTION_STATUSES)[number];

export const ALLOWED_ICONS = [
  'FileCheck2',
  'Truck',
  'Activity',
  'PackageCheck',
  'ClipboardList',
  'Cpu',
  'Database',
  'ShieldCheck',
  'Workflow',
  'BarChart3',
  'Boxes',
  'Terminal',
  'Globe',
  'Layers',
  'Gauge',
  'Settings2',
  'Smartphone',
  'CorreiosFrota',
  'CorreiosSgpd',
  'CorreiosLoec',
  'DocScan',
  'ScreenRecorder',
  'CorreiosRecondicionados',
  'CorreiosRefugo',
  'CorreiosRoboTransfer',
  'CorreiosGeraeBauru',
] as const;

export function isValidIcon(icon: unknown): icon is string {
  return typeof icon === 'string' && (ALLOWED_ICONS as readonly string[]).includes(icon);
}

export function sanitizeApkFileName(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop()?.trim() || 'app.apk';
  const cleaned = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+/, '')
    .slice(0, 120);
  if (!cleaned.toLowerCase().endsWith('.apk')) {
    return `${cleaned.replace(/\.+$/, '') || 'app'}.apk`;
  }
  return cleaned;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 190;
}

export function normalizeReleaseDate(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (raw === null || raw === undefined || (typeof raw === 'string' && !raw.trim())) {
    return { valid: true, value: new Date().toISOString().slice(0, 10) };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Data de atualização inválida.' };
  }
  const trimmed = raw.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return {
      valid: false,
      value: '',
      error: 'Informe a data de atualização no formato AAAA-MM-DD.',
    };
  }
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    return { valid: false, value: '', error: 'Data de atualização inexistente.' };
  }
  return { valid: true, value: trimmed };
}
