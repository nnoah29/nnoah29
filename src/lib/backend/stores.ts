export interface LinkedInPostRow {
  id: string;
  url: string;
  text: string;
  image_url?: string | null;
  created_at: string;
  position: number;
}

export interface TestimonialRow {
  id: string;
  quote: string;
  quote_en?: string | null;
  author: string;
  role: string;
  company: string;
  image_url?: string | null;
  created_at: string;
  position: number;
}

export interface SiteContentRow {
  key: string;
  fr: string;
  en: string;
  updated_at?: string;
}

export function sortPositionedRows<T extends { position: number; created_at: string }>(
  rows: T[]
): T[] {
  return [...rows].sort((a, b) => {
    if (a.position !== b.position) return a.position - b.position;
    return (b.created_at || '').localeCompare(a.created_at || '');
  });
}
