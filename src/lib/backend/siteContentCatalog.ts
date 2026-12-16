import frJson from '@/i18n/fr.json';
import type { SiteContentRow } from './stores';

const SERVICES = [
  ['systemsProgramming', 'Programmation système'],
  ['fullStackDevelopment', 'Développement full-stack'],
  ['softwareArchitecture', 'Architecture logicielle'],
  ['networkBackendEngineering', 'Réseaux et backend'],
] as const;

const PARAGRAPH_HINT =
  'Ce texte suit le nom « Noah TOFFA » dans la phrase : il commence souvent par une virgule.';

export interface SiteContentFieldSpec {
  key: string;
  label: string;
  multiline: boolean;
  hint: string;
}

export interface SiteContentSectionSpec {
  title: string;
  fields: SiteContentFieldSpec[];
}

export interface SiteContentFieldView extends SiteContentFieldSpec {
  fr: string;
  en: string;
}

export interface SiteContentSectionView {
  title: string;
  fields: SiteContentFieldView[];
}

export const SITE_CONTENT_SECTIONS: SiteContentSectionSpec[] = [
  {
    title: 'Accueil',
    fields: [
      { key: 'hero.title', label: 'Titre', multiline: false, hint: '' },
      { key: 'hero.subtitle', label: 'Slogan', multiline: true, hint: '' },
      { key: 'hero.description', label: 'Description', multiline: true, hint: '' },
    ],
  },
  {
    title: 'À propos',
    fields: [
      { key: 'about.heading', label: 'Titre', multiline: false, hint: '' },
      { key: 'about.subheading', label: 'Sous-titre', multiline: false, hint: '' },
      { key: 'about.paragraph1', label: 'Paragraphe 1', multiline: true, hint: PARAGRAPH_HINT },
      { key: 'about.paragraph2', label: 'Paragraphe 2', multiline: true, hint: '' },
    ],
  },
  {
    title: 'Contact',
    fields: [
      { key: 'contact.subtitle', label: 'Introduction', multiline: true, hint: '' },
      { key: 'contact.officeLocationValue', label: 'Lieu de travail', multiline: false, hint: '' },
      { key: 'contact.contactNumberValue', label: 'Numéro de téléphone', multiline: false, hint: '' },
      { key: 'contact.emailAddressValue', label: 'Adresse e-mail', multiline: false, hint: '' },
    ],
  },
  {
    title: 'Pied de page',
    fields: [
      { key: 'footer.prompt', label: 'Question', multiline: false, hint: '' },
      { key: 'footer.lets', label: 'Premier mot', multiline: false, hint: '' },
      { key: 'footer.work', label: 'Second mot', multiline: false, hint: '' },
    ],
  },
  ...SERVICES.map(([name, label]) => ({
    title: `Service : ${label}`,
    fields: [
      { key: `services.${name}.title`, label: 'Titre', multiline: false, hint: '' },
      { key: `services.${name}.description`, label: 'Description', multiline: true, hint: '' },
    ],
  })),
];

export function flattenTranslationObject(
  node: unknown,
  prefix = ''
): Record<string, string> {
  if (!node || typeof node !== 'object' || Array.isArray(node)) {
    return {};
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      out[full] = v;
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenTranslationObject(v, full));
    }
  }
  return out;
}

const ALL_PORTFOLIO_KEYS = new Set(Object.keys(flattenTranslationObject(frJson)));

export function editableKeys(): Set<string> {
  return ALL_PORTFOLIO_KEYS;
}

export function buildSections(rows: SiteContentRow[]): SiteContentSectionView[] {
  const stored = new Map(rows.map((row) => [row.key, row]));
  return SITE_CONTENT_SECTIONS.map((section) => ({
    title: section.title,
    fields: section.fields.map((field) => {
      const row = stored.get(field.key);
      return {
        ...field,
        fr: row?.fr ?? '',
        en: row?.en ?? '',
      };
    }),
  }));
}

export function textsByLanguage(rows: SiteContentRow[]): {
  fr: Record<string, string>;
  en: Record<string, string>;
} {
  const allowed = editableKeys();
  const result = { fr: {} as Record<string, string>, en: {} as Record<string, string> };
  for (const row of rows) {
    if (!allowed.has(row.key)) continue;
    if (row.fr) result.fr[row.key] = row.fr;
    if (row.en) result.en[row.key] = row.en;
  }
  return result;
}
