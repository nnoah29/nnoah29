import frJson from '@/i18n/fr.json';
import enJson from '@/i18n/en.json';
import type { PortfolioContent, PortfolioSectionKey } from '@/types/admin-portfolio';

export const DEFAULT_PORTFOLIO_CONTENT: PortfolioContent = frJson as PortfolioContent;

export function getDefaultPortfolioContent(locale: string): PortfolioContent {
  if (locale === 'en') {
    return clonePortfolioContent(enJson as PortfolioContent);
  }
  return clonePortfolioContent(DEFAULT_PORTFOLIO_CONTENT);
}

export interface SectionMetadata {
  key: PortfolioSectionKey;
  label: string;
  description: string;
}

export const PORTFOLIO_SECTIONS: SectionMetadata[] = [
  { key: 'nav', label: 'Navigation', description: 'Libellés du menu principal du site' },
  { key: 'hero', label: 'Hero', description: 'Accroche principale, titre et présentation rapide' },
  { key: 'about', label: 'À propos', description: 'Biographie, parcours Linux et spécialités' },
  { key: 'services', label: 'Services', description: 'Les 4 piliers d’expertise technique' },
  { key: 'portfolio', label: 'Portfolio', description: 'Textes d’interface, états et projet mis en avant' },
  { key: 'testimonials', label: 'Témoignages', description: 'En-tête et bouton d’avis client' },
  { key: 'contact', label: 'Contact', description: 'Coordonnées et libellés du formulaire' },
  { key: 'footer', label: 'Pied de page', description: 'Accroche finale d’appel à l’action' },
  { key: 'blog', label: 'Blog', description: 'Textes de la section publications LinkedIn' },
  { key: 'projects', label: 'Projets', description: 'Page dédiée à l’ensemble des dépôts' },
];

export const FIELD_LIMITS = {
  nav: { home: 120, about: 120, services: 120, portfolio: 120, testimonials: 120, blog: 120, contact: 120 },
  hero: { title: 200, subtitle: 300, cvButton: 120, iam: 120, description: 1000 },
  about: { title: 200, heading: 300, subheading: 400, iam: 120, name: 160, paragraph1: 3000, paragraph2: 3000 },
  servicesTitle: 200,
  serviceItem: { title: 200, description: 1500 },
  portfolio: {
    title: 200,
    loading: 200,
    error: 300,
    retry: 120,
    defaultDescription: 500,
    viewProject: 120,
    emptyState: 300,
    miraDescription: 1000,
    seeAll: 160,
  },
  testimonials: { title: 200, leaveReview: 160 },
  contact: {
    title: 200,
    subtitle: 600,
    officeLocation: 160,
    officeLocationValue: 240,
    contactNumber: 160,
    contactNumberValue: 120,
    emailAddress: 160,
    emailAddressValue: 240,
    followMe: 160,
  },
  contactForm: {
    title: 200,
    fullName: 160,
    emailAddress: 160,
    subject: 160,
    message: 200,
    sendButton: 160,
    sending: 160,
    success: 400,
    error: 400,
  },
  footer: { prompt: 200, lets: 120, work: 120 },
  blog: { title: 200, loading: 240, error: 300, posted: 120, readMore: 160, postAlt: 200 },
  projects: {
    title: 200,
    title1: 160,
    title2: 160,
    back: 120,
    subtitle: 1000,
    count: 120,
    sectionHosted: 200,
    sectionPinned: 200,
    sectionAll: 200,
    error: 400,
  },
} as const;

export function clonePortfolioContent(content: PortfolioContent): PortfolioContent {
  return JSON.parse(JSON.stringify(content)) as PortfolioContent;
}

function clampString(val: unknown, fallback: string, maxLen: number): string {
  const s = typeof val === 'string' ? val : fallback;
  return s.slice(0, maxLen);
}

/**
 * Normalizes and enforces exact keys & Firestore schema length bounds
 * so any imported or edited JSON aligns with firestore.rules.
 */
export function sanitizePortfolioContent(raw: unknown): PortfolioContent {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_PORTFOLIO_CONTENT;

  const obj = (v: unknown): Record<string, unknown> =>
    v && typeof v === 'object' ? (v as Record<string, unknown>) : {};

  const navSrc = obj(src.nav);
  const heroSrc = obj(src.hero);
  const aboutSrc = obj(src.about);
  const servicesSrc = obj(src.services);
  const portfolioSrc = obj(src.portfolio);
  const testimonialsSrc = obj(src.testimonials);
  const contactSrc = obj(src.contact);
  const formSrc = obj(contactSrc.form);
  const footerSrc = obj(src.footer);
  const blogSrc = obj(src.blog);
  const projectsSrc = obj(src.projects);

  const sanitizeService = (
    key:
      | 'systemsProgramming'
      | 'fullStackDevelopment'
      | 'softwareArchitecture'
      | 'networkBackendEngineering'
  ) => {
    const item = obj(servicesSrc[key]);
    return {
      title: clampString(item.title, d.services[key].title, FIELD_LIMITS.serviceItem.title),
      description: clampString(
        item.description,
        d.services[key].description,
        FIELD_LIMITS.serviceItem.description
      ),
    };
  };

  return {
    nav: {
      home: clampString(navSrc.home, d.nav.home, FIELD_LIMITS.nav.home),
      about: clampString(navSrc.about, d.nav.about, FIELD_LIMITS.nav.about),
      services: clampString(navSrc.services, d.nav.services, FIELD_LIMITS.nav.services),
      portfolio: clampString(navSrc.portfolio, d.nav.portfolio, FIELD_LIMITS.nav.portfolio),
      testimonials: clampString(navSrc.testimonials, d.nav.testimonials, FIELD_LIMITS.nav.testimonials),
      blog: clampString(navSrc.blog, d.nav.blog, FIELD_LIMITS.nav.blog),
      contact: clampString(navSrc.contact, d.nav.contact, FIELD_LIMITS.nav.contact),
    },
    hero: {
      title: clampString(heroSrc.title, d.hero.title, FIELD_LIMITS.hero.title),
      subtitle: clampString(heroSrc.subtitle, d.hero.subtitle, FIELD_LIMITS.hero.subtitle),
      cvButton: clampString(heroSrc.cvButton, d.hero.cvButton, FIELD_LIMITS.hero.cvButton),
      iam: clampString(heroSrc.iam, d.hero.iam, FIELD_LIMITS.hero.iam),
      description: clampString(heroSrc.description, d.hero.description, FIELD_LIMITS.hero.description),
    },
    about: {
      title: clampString(aboutSrc.title, d.about.title, FIELD_LIMITS.about.title),
      heading: clampString(aboutSrc.heading, d.about.heading, FIELD_LIMITS.about.heading),
      subheading: clampString(aboutSrc.subheading, d.about.subheading, FIELD_LIMITS.about.subheading),
      iam: clampString(aboutSrc.iam, d.about.iam, FIELD_LIMITS.about.iam),
      name: clampString(aboutSrc.name, d.about.name, FIELD_LIMITS.about.name),
      paragraph1: clampString(aboutSrc.paragraph1, d.about.paragraph1, FIELD_LIMITS.about.paragraph1),
      paragraph2: clampString(aboutSrc.paragraph2, d.about.paragraph2, FIELD_LIMITS.about.paragraph2),
    },
    services: {
      title: clampString(servicesSrc.title, d.services.title, FIELD_LIMITS.servicesTitle),
      systemsProgramming: sanitizeService('systemsProgramming'),
      fullStackDevelopment: sanitizeService('fullStackDevelopment'),
      softwareArchitecture: sanitizeService('softwareArchitecture'),
      networkBackendEngineering: sanitizeService('networkBackendEngineering'),
    },
    portfolio: {
      title: clampString(portfolioSrc.title, d.portfolio.title, FIELD_LIMITS.portfolio.title),
      loading: clampString(portfolioSrc.loading, d.portfolio.loading, FIELD_LIMITS.portfolio.loading),
      error: clampString(portfolioSrc.error, d.portfolio.error, FIELD_LIMITS.portfolio.error),
      retry: clampString(portfolioSrc.retry, d.portfolio.retry, FIELD_LIMITS.portfolio.retry),
      defaultDescription: clampString(
        portfolioSrc.defaultDescription,
        d.portfolio.defaultDescription,
        FIELD_LIMITS.portfolio.defaultDescription
      ),
      viewProject: clampString(
        portfolioSrc.viewProject,
        d.portfolio.viewProject,
        FIELD_LIMITS.portfolio.viewProject
      ),
      emptyState: clampString(
        portfolioSrc.emptyState,
        d.portfolio.emptyState,
        FIELD_LIMITS.portfolio.emptyState
      ),
      miraDescription: clampString(
        portfolioSrc.miraDescription,
        d.portfolio.miraDescription,
        FIELD_LIMITS.portfolio.miraDescription
      ),
      seeAll: clampString(portfolioSrc.seeAll, d.portfolio.seeAll, FIELD_LIMITS.portfolio.seeAll),
    },
    testimonials: {
      title: clampString(
        testimonialsSrc.title,
        d.testimonials.title,
        FIELD_LIMITS.testimonials.title
      ),
      leaveReview: clampString(
        testimonialsSrc.leaveReview,
        d.testimonials.leaveReview,
        FIELD_LIMITS.testimonials.leaveReview
      ),
    },
    contact: {
      title: clampString(contactSrc.title, d.contact.title, FIELD_LIMITS.contact.title),
      subtitle: clampString(contactSrc.subtitle, d.contact.subtitle, FIELD_LIMITS.contact.subtitle),
      officeLocation: clampString(
        contactSrc.officeLocation,
        d.contact.officeLocation,
        FIELD_LIMITS.contact.officeLocation
      ),
      officeLocationValue: clampString(
        contactSrc.officeLocationValue,
        d.contact.officeLocationValue,
        FIELD_LIMITS.contact.officeLocationValue
      ),
      contactNumber: clampString(
        contactSrc.contactNumber,
        d.contact.contactNumber,
        FIELD_LIMITS.contact.contactNumber
      ),
      contactNumberValue: clampString(
        contactSrc.contactNumberValue,
        d.contact.contactNumberValue,
        FIELD_LIMITS.contact.contactNumberValue
      ),
      emailAddress: clampString(
        contactSrc.emailAddress,
        d.contact.emailAddress,
        FIELD_LIMITS.contact.emailAddress
      ),
      emailAddressValue: clampString(
        contactSrc.emailAddressValue,
        d.contact.emailAddressValue,
        FIELD_LIMITS.contact.emailAddressValue
      ),
      followMe: clampString(contactSrc.followMe, d.contact.followMe, FIELD_LIMITS.contact.followMe),
      form: {
        title: clampString(formSrc.title, d.contact.form.title, FIELD_LIMITS.contactForm.title),
        fullName: clampString(
          formSrc.fullName,
          d.contact.form.fullName,
          FIELD_LIMITS.contactForm.fullName
        ),
        emailAddress: clampString(
          formSrc.emailAddress,
          d.contact.form.emailAddress,
          FIELD_LIMITS.contactForm.emailAddress
        ),
        subject: clampString(
          formSrc.subject,
          d.contact.form.subject,
          FIELD_LIMITS.contactForm.subject
        ),
        message: clampString(
          formSrc.message,
          d.contact.form.message,
          FIELD_LIMITS.contactForm.message
        ),
        sendButton: clampString(
          formSrc.sendButton,
          d.contact.form.sendButton,
          FIELD_LIMITS.contactForm.sendButton
        ),
        sending: clampString(
          formSrc.sending,
          d.contact.form.sending,
          FIELD_LIMITS.contactForm.sending
        ),
        success: clampString(
          formSrc.success,
          d.contact.form.success,
          FIELD_LIMITS.contactForm.success
        ),
        error: clampString(formSrc.error, d.contact.form.error, FIELD_LIMITS.contactForm.error),
      },
    },
    footer: {
      prompt: clampString(footerSrc.prompt, d.footer.prompt, FIELD_LIMITS.footer.prompt),
      lets: clampString(footerSrc.lets, d.footer.lets, FIELD_LIMITS.footer.lets),
      work: clampString(footerSrc.work, d.footer.work, FIELD_LIMITS.footer.work),
    },
    blog: {
      title: clampString(blogSrc.title, d.blog.title, FIELD_LIMITS.blog.title),
      loading: clampString(blogSrc.loading, d.blog.loading, FIELD_LIMITS.blog.loading),
      error: clampString(blogSrc.error, d.blog.error, FIELD_LIMITS.blog.error),
      posted: clampString(blogSrc.posted, d.blog.posted, FIELD_LIMITS.blog.posted),
      readMore: clampString(blogSrc.readMore, d.blog.readMore, FIELD_LIMITS.blog.readMore),
      postAlt: clampString(blogSrc.postAlt, d.blog.postAlt, FIELD_LIMITS.blog.postAlt),
    },
    projects: {
      title: clampString(projectsSrc.title, d.projects.title, FIELD_LIMITS.projects.title),
      title1: clampString(projectsSrc.title1, d.projects.title1, FIELD_LIMITS.projects.title1),
      title2: clampString(projectsSrc.title2, d.projects.title2, FIELD_LIMITS.projects.title2),
      back: clampString(projectsSrc.back, d.projects.back, FIELD_LIMITS.projects.back),
      subtitle: clampString(
        projectsSrc.subtitle,
        d.projects.subtitle,
        FIELD_LIMITS.projects.subtitle
      ),
      count: clampString(projectsSrc.count, d.projects.count, FIELD_LIMITS.projects.count),
      sectionHosted: clampString(
        projectsSrc.sectionHosted,
        d.projects.sectionHosted,
        FIELD_LIMITS.projects.sectionHosted
      ),
      sectionPinned: clampString(
        projectsSrc.sectionPinned,
        d.projects.sectionPinned,
        FIELD_LIMITS.projects.sectionPinned
      ),
      sectionAll: clampString(
        projectsSrc.sectionAll,
        d.projects.sectionAll,
        FIELD_LIMITS.projects.sectionAll
      ),
      error: clampString(projectsSrc.error, d.projects.error, FIELD_LIMITS.projects.error),
    },
  };
}

/**
 * Validates raw JSON parsed object against the strict portfolio schema.
 */
export function validatePortfolioJson(raw: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['La racine du JSON doit être un objet.'] };
  }

  const checkKeys = (obj: Record<string, unknown>, expected: string[], path: string) => {
    const keys = Object.keys(obj);
    for (const k of expected) {
      if (!(k in obj)) {
        errors.push(`Clé manquante : ${path}.${k}`);
      }
    }
    for (const k of keys) {
      if (!expected.includes(k)) {
        errors.push(`Clé inattendue : ${path}.${k}`);
      }
    }
  };

  const checkStrings = (obj: Record<string, unknown>, keys: string[], path: string) => {
    for (const k of keys) {
      if (k in obj && typeof obj[k] !== 'string') {
        errors.push(`${path}.${k} doit être une chaîne de caractères.`);
      }
    }
  };

  const r = raw as Record<string, Record<string, unknown>>;
  const rootKeys = [
    'nav',
    'hero',
    'about',
    'services',
    'portfolio',
    'testimonials',
    'contact',
    'footer',
    'blog',
    'projects',
  ];
  checkKeys(r, rootKeys, 'root');

  if (r.nav && typeof r.nav === 'object') {
    const k = ['home', 'about', 'services', 'portfolio', 'testimonials', 'blog', 'contact'];
    checkKeys(r.nav, k, 'nav');
    checkStrings(r.nav, k, 'nav');
  }
  if (r.hero && typeof r.hero === 'object') {
    const k = ['title', 'subtitle', 'cvButton', 'iam', 'description'];
    checkKeys(r.hero, k, 'hero');
    checkStrings(r.hero, k, 'hero');
  }
  if (r.about && typeof r.about === 'object') {
    const k = ['title', 'heading', 'subheading', 'iam', 'name', 'paragraph1', 'paragraph2'];
    checkKeys(r.about, k, 'about');
    checkStrings(r.about, k, 'about');
  }
  if (r.services && typeof r.services === 'object') {
    const k = [
      'title',
      'systemsProgramming',
      'fullStackDevelopment',
      'softwareArchitecture',
      'networkBackendEngineering',
    ];
    checkKeys(r.services, k, 'services');
    if ('title' in r.services && typeof r.services.title !== 'string') {
      errors.push('services.title doit être une chaîne de caractères.');
    }
    for (const sk of [
      'systemsProgramming',
      'fullStackDevelopment',
      'softwareArchitecture',
      'networkBackendEngineering',
    ]) {
      if (r.services[sk] && typeof r.services[sk] === 'object') {
        const sub = r.services[sk] as Record<string, unknown>;
        checkKeys(sub, ['title', 'description'], `services.${sk}`);
        checkStrings(sub, ['title', 'description'], `services.${sk}`);
      } else if (sk in r.services) {
        errors.push(`services.${sk} doit être un objet.`);
      }
    }
  }
  if (r.portfolio && typeof r.portfolio === 'object') {
    const k = [
      'title',
      'loading',
      'error',
      'retry',
      'defaultDescription',
      'viewProject',
      'emptyState',
      'miraDescription',
      'seeAll',
    ];
    checkKeys(r.portfolio, k, 'portfolio');
    checkStrings(r.portfolio, k, 'portfolio');
  }
  if (r.testimonials && typeof r.testimonials === 'object') {
    const k = ['title', 'leaveReview'];
    checkKeys(r.testimonials, k, 'testimonials');
    checkStrings(r.testimonials, k, 'testimonials');
  }
  if (r.contact && typeof r.contact === 'object') {
    const k = [
      'title',
      'subtitle',
      'officeLocation',
      'officeLocationValue',
      'contactNumber',
      'contactNumberValue',
      'emailAddress',
      'emailAddressValue',
      'followMe',
      'form',
    ];
    checkKeys(r.contact, k, 'contact');
    checkStrings(
      r.contact,
      k.filter((x) => x !== 'form'),
      'contact'
    );
    if (r.contact.form && typeof r.contact.form === 'object') {
      const fk = [
        'title',
        'fullName',
        'emailAddress',
        'subject',
        'message',
        'sendButton',
        'sending',
        'success',
        'error',
      ];
      const sub = r.contact.form as Record<string, unknown>;
      checkKeys(sub, fk, 'contact.form');
      checkStrings(sub, fk, 'contact.form');
    } else if ('form' in r.contact) {
      errors.push('contact.form doit être un objet.');
    }
  }
  if (r.footer && typeof r.footer === 'object') {
    const k = ['prompt', 'lets', 'work'];
    checkKeys(r.footer, k, 'footer');
    checkStrings(r.footer, k, 'footer');
  }
  if (r.blog && typeof r.blog === 'object') {
    const k = ['title', 'loading', 'error', 'posted', 'readMore', 'postAlt'];
    checkKeys(r.blog, k, 'blog');
    checkStrings(r.blog, k, 'blog');
  }
  if (r.projects && typeof r.projects === 'object') {
    const k = [
      'title',
      'title1',
      'title2',
      'back',
      'subtitle',
      'count',
      'sectionHosted',
      'sectionPinned',
      'sectionAll',
      'error',
    ];
    checkKeys(r.projects, k, 'projects');
    checkStrings(r.projects, k, 'projects');
  }

  return { valid: errors.length === 0, errors };
}
