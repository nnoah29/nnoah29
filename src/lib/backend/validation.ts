import { extractPostId, validatePostUrl } from './linkedinPost';

export class PayloadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PayloadValidationError';
  }
}

export function checkImageUrl(value: unknown): string | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  if (typeof value !== 'string') {
    throw new PayloadValidationError("L'image doit être une URL http(s)");
  }
  if (value.length > 2000) {
    throw new PayloadValidationError("L'URL de l'image est trop longue");
  }
  if (!value.startsWith('http://') && !value.startsWith('https://')) {
    throw new PayloadValidationError("L'image doit être une URL http(s)");
  }
  return value;
}

export function checkIsoDate(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw new PayloadValidationError('Date invalide');
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new PayloadValidationError('Date ISO-8601 invalide');
  }
  return trimmed;
}

function checkString(
  value: unknown,
  field: string,
  { min = 0, max = 2000, defaultValue }: { min?: number; max?: number; defaultValue?: string } = {}
): string {
  if ((value === undefined || value === null) && defaultValue !== undefined) {
    return defaultValue;
  }
  if (typeof value !== 'string') {
    throw new PayloadValidationError(`Champ ${field} invalide`);
  }
  if (value.length < min || value.length > max) {
    throw new PayloadValidationError(`Champ ${field} hors limites (${min}..${max})`);
  }
  return value;
}

export function validatePostBody(raw: Record<string, unknown>) {
  const rawUrl = checkString(raw.url, 'url', { min: 1, max: 500 });
  const url = validatePostUrl(rawUrl);
  const id = extractPostId(url);
  const text = checkString(raw.text, 'text', { min: 1, max: 10000 });
  const image_url = checkImageUrl(raw.image_url);
  const created_at =
    raw.created_at === undefined ? checkIsoDate('')! : (checkIsoDate(raw.created_at) ?? checkIsoDate('')!);
  return { id, url, text, image_url, created_at };
}

export function validatePostUpdate(raw: Record<string, unknown>) {
  const fields: Record<string, unknown> = {};
  if ('text' in raw && raw.text !== undefined) {
    fields.text = checkString(raw.text, 'text', { min: 1, max: 10000 });
  }
  if ('image_url' in raw) {
    fields.image_url = checkImageUrl(raw.image_url);
  }
  if ('created_at' in raw && raw.created_at !== undefined) {
    fields.created_at = checkIsoDate(raw.created_at);
  }
  return fields;
}

export function validateTestimonialBody(raw: Record<string, unknown>) {
  const quote = checkString(raw.quote, 'quote', { min: 1, max: 2000 });
  const quote_en =
    raw.quote_en === undefined || raw.quote_en === null
      ? null
      : checkString(raw.quote_en, 'quote_en', { min: 0, max: 2000 }) || null;
  const author = checkString(raw.author, 'author', { min: 1, max: 120 });
  const role = checkString(raw.role, 'role', { min: 0, max: 120, defaultValue: '' });
  const company = checkString(raw.company, 'company', { min: 0, max: 120, defaultValue: '' });
  const image_url = checkImageUrl(raw.image_url);
  return { quote, quote_en, author, role, company, image_url };
}

export function validateTestimonialUpdate(raw: Record<string, unknown>) {
  const fields: Record<string, unknown> = {};
  if ('quote' in raw && raw.quote !== undefined) {
    fields.quote = checkString(raw.quote, 'quote', { min: 1, max: 2000 });
  }
  if ('quote_en' in raw) {
    fields.quote_en =
      raw.quote_en === null
        ? null
        : checkString(raw.quote_en, 'quote_en', { min: 0, max: 2000 });
  }
  if ('author' in raw && raw.author !== undefined) {
    fields.author = checkString(raw.author, 'author', { min: 1, max: 120 });
  }
  if ('role' in raw && raw.role !== undefined) {
    fields.role = checkString(raw.role, 'role', { min: 0, max: 120 });
  }
  if ('company' in raw && raw.company !== undefined) {
    fields.company = checkString(raw.company, 'company', { min: 0, max: 120 });
  }
  if ('image_url' in raw) {
    fields.image_url = checkImageUrl(raw.image_url);
  }
  return fields;
}

export function validateReorderIds(raw: Record<string, unknown>): string[] {
  if (!Array.isArray(raw.ids) || raw.ids.length > 100) {
    throw new PayloadValidationError('Liste ids invalide');
  }
  return raw.ids.map((id) => {
    if (typeof id !== 'string' || !id.trim()) {
      throw new PayloadValidationError('Identifiant invalide dans ids');
    }
    return id;
  });
}

export function validateContentBody(raw: Record<string, unknown>): { fr: string; en: string } {
  const fr = checkString(raw.fr, 'fr', { min: 0, max: 4000, defaultValue: '' });
  const en = checkString(raw.en, 'en', { min: 0, max: 4000, defaultValue: '' });
  return { fr, en };
}
