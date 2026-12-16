'use client';

import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import {
  FIELD_LIMITS,
  PORTFOLIO_SECTIONS,
  getDefaultPortfolioContent,
} from '@/lib/admin/defaultPortfolio';
import type { PortfolioContent, PortfolioSectionKey } from '@/types/admin-portfolio';
import {
  LiveHeroAssetsSection,
  LivePostsSection,
  LiveTestimonialsSection,
} from './LiveCollections';

interface FieldDescriptor {
  section: PortfolioSectionKey;
  path: string;
  label: string;
  value: string;
  defaultValue: string;
  maxLength: number;
  multiline?: boolean;
  rows?: number;
  hint?: string;
  onChange: (nextVal: string) => void;
}

interface SectionEditorProps {
  content: PortfolioContent;
  locale: string;
  activeSection: PortfolioSectionKey;
  searchQuery: string;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
  onToast: (kind: 'success' | 'error', message: string) => void;
  onChangeContent: (updater: (prev: PortfolioContent) => PortfolioContent) => void;
  onSelectSection: (section: PortfolioSectionKey) => void;
}

export const SectionEditor: React.FC<SectionEditorProps> = ({
  content,
  locale,
  activeSection,
  searchQuery,
  isSignedIn,
  onSignIn,
  onToast,
  onChangeContent,
  onSelectSection,
}) => {
  const buildFields = (): FieldDescriptor[] => {
    const d = getDefaultPortfolioContent(locale);
    const fields: FieldDescriptor[] = [
      // NAV
      {
        section: 'nav',
        path: 'nav.home',
        label: 'Lien Accueil',
        value: content.nav.home,
        defaultValue: d.nav.home,
        maxLength: FIELD_LIMITS.nav.home,
        onChange: (v) => onChangeContent((p) => ({ ...p, nav: { ...p.nav, home: v } })),
      },
      {
        section: 'nav',
        path: 'nav.about',
        label: 'Lien À propos',
        value: content.nav.about,
        defaultValue: d.nav.about,
        maxLength: FIELD_LIMITS.nav.about,
        onChange: (v) => onChangeContent((p) => ({ ...p, nav: { ...p.nav, about: v } })),
      },
      {
        section: 'nav',
        path: 'nav.services',
        label: 'Lien Services',
        value: content.nav.services,
        defaultValue: d.nav.services,
        maxLength: FIELD_LIMITS.nav.services,
        onChange: (v) => onChangeContent((p) => ({ ...p, nav: { ...p.nav, services: v } })),
      },
      {
        section: 'nav',
        path: 'nav.portfolio',
        label: 'Lien Portfolio',
        value: content.nav.portfolio,
        defaultValue: d.nav.portfolio,
        maxLength: FIELD_LIMITS.nav.portfolio,
        onChange: (v) => onChangeContent((p) => ({ ...p, nav: { ...p.nav, portfolio: v } })),
      },
      {
        section: 'nav',
        path: 'nav.testimonials',
        label: 'Lien Témoignages',
        value: content.nav.testimonials,
        defaultValue: d.nav.testimonials,
        maxLength: FIELD_LIMITS.nav.testimonials,
        onChange: (v) => onChangeContent((p) => ({ ...p, nav: { ...p.nav, testimonials: v } })),
      },
      {
        section: 'nav',
        path: 'nav.blog',
        label: 'Lien Blog',
        value: content.nav.blog,
        defaultValue: d.nav.blog,
        maxLength: FIELD_LIMITS.nav.blog,
        onChange: (v) => onChangeContent((p) => ({ ...p, nav: { ...p.nav, blog: v } })),
      },
      {
        section: 'nav',
        path: 'nav.contact',
        label: 'Lien Contact',
        value: content.nav.contact,
        defaultValue: d.nav.contact,
        maxLength: FIELD_LIMITS.nav.contact,
        onChange: (v) => onChangeContent((p) => ({ ...p, nav: { ...p.nav, contact: v } })),
      },

      // HERO
      {
        section: 'hero',
        path: 'hero.iam',
        label: 'Préfixe d’introduction',
        value: content.hero.iam,
        defaultValue: d.hero.iam,
        maxLength: FIELD_LIMITS.hero.iam,
        onChange: (v) => onChangeContent((p) => ({ ...p, hero: { ...p.hero, iam: v } })),
      },
      {
        section: 'hero',
        path: 'hero.title',
        label: 'Titre du poste',
        value: content.hero.title,
        defaultValue: d.hero.title,
        maxLength: FIELD_LIMITS.hero.title,
        onChange: (v) => onChangeContent((p) => ({ ...p, hero: { ...p.hero, title: v } })),
      },
      {
        section: 'hero',
        path: 'hero.subtitle',
        label: 'Slogan principal',
        value: content.hero.subtitle,
        defaultValue: d.hero.subtitle,
        maxLength: FIELD_LIMITS.hero.subtitle,
        onChange: (v) => onChangeContent((p) => ({ ...p, hero: { ...p.hero, subtitle: v } })),
      },
      {
        section: 'hero',
        path: 'hero.description',
        label: 'Accroche de positionnement',
        value: content.hero.description,
        defaultValue: d.hero.description,
        maxLength: FIELD_LIMITS.hero.description,
        multiline: true,
        rows: 3,
        onChange: (v) => onChangeContent((p) => ({ ...p, hero: { ...p.hero, description: v } })),
      },
      {
        section: 'hero',
        path: 'hero.cvButton',
        label: 'Bouton CV',
        value: content.hero.cvButton,
        defaultValue: d.hero.cvButton,
        maxLength: FIELD_LIMITS.hero.cvButton,
        onChange: (v) => onChangeContent((p) => ({ ...p, hero: { ...p.hero, cvButton: v } })),
      },

      // ABOUT
      {
        section: 'about',
        path: 'about.title',
        label: 'Titre de section',
        value: content.about.title,
        defaultValue: d.about.title,
        maxLength: FIELD_LIMITS.about.title,
        onChange: (v) => onChangeContent((p) => ({ ...p, about: { ...p.about, title: v } })),
      },
      {
        section: 'about',
        path: 'about.heading',
        label: 'Grand titre éditorial',
        value: content.about.heading,
        defaultValue: d.about.heading,
        maxLength: FIELD_LIMITS.about.heading,
        onChange: (v) => onChangeContent((p) => ({ ...p, about: { ...p.about, heading: v } })),
      },
      {
        section: 'about',
        path: 'about.subheading',
        label: 'Sous-titre',
        value: content.about.subheading,
        defaultValue: d.about.subheading,
        maxLength: FIELD_LIMITS.about.subheading,
        onChange: (v) => onChangeContent((p) => ({ ...p, about: { ...p.about, subheading: v } })),
      },
      {
        section: 'about',
        path: 'about.iam',
        label: 'Préfixe identité',
        value: content.about.iam,
        defaultValue: d.about.iam,
        maxLength: FIELD_LIMITS.about.iam,
        onChange: (v) => onChangeContent((p) => ({ ...p, about: { ...p.about, iam: v } })),
      },
      {
        section: 'about',
        path: 'about.name',
        label: 'Nom affiché',
        value: content.about.name,
        defaultValue: d.about.name,
        maxLength: FIELD_LIMITS.about.name,
        onChange: (v) => onChangeContent((p) => ({ ...p, about: { ...p.about, name: v } })),
      },
      {
        section: 'about',
        path: 'about.paragraph1',
        label: 'Paragraphe 1 (suite directe après le nom)',
        value: content.about.paragraph1,
        defaultValue: d.about.paragraph1,
        maxLength: FIELD_LIMITS.about.paragraph1,
        multiline: true,
        rows: 4,
        hint: 'Commence généralement par une virgule car il suit immédiatement le nom.',
        onChange: (v) => onChangeContent((p) => ({ ...p, about: { ...p.about, paragraph1: v } })),
      },
      {
        section: 'about',
        path: 'about.paragraph2',
        label: 'Paragraphe 2 (expertise et stack)',
        value: content.about.paragraph2,
        defaultValue: d.about.paragraph2,
        maxLength: FIELD_LIMITS.about.paragraph2,
        multiline: true,
        rows: 4,
        onChange: (v) => onChangeContent((p) => ({ ...p, about: { ...p.about, paragraph2: v } })),
      },

      // SERVICES
      {
        section: 'services',
        path: 'services.title',
        label: 'Titre de la section Services',
        value: content.services.title,
        defaultValue: d.services.title,
        maxLength: FIELD_LIMITS.servicesTitle,
        onChange: (v) => onChangeContent((p) => ({ ...p, services: { ...p.services, title: v } })),
      },
      {
        section: 'services',
        path: 'services.systemsProgramming.title',
        label: 'Service 01 · Titre (Systèmes)',
        value: content.services.systemsProgramming.title,
        defaultValue: d.services.systemsProgramming.title,
        maxLength: FIELD_LIMITS.serviceItem.title,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            services: {
              ...p.services,
              systemsProgramming: { ...p.services.systemsProgramming, title: v },
            },
          })),
      },
      {
        section: 'services',
        path: 'services.systemsProgramming.description',
        label: 'Service 01 · Description (Systèmes)',
        value: content.services.systemsProgramming.description,
        defaultValue: d.services.systemsProgramming.description,
        maxLength: FIELD_LIMITS.serviceItem.description,
        multiline: true,
        rows: 3,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            services: {
              ...p.services,
              systemsProgramming: { ...p.services.systemsProgramming, description: v },
            },
          })),
      },
      {
        section: 'services',
        path: 'services.fullStackDevelopment.title',
        label: 'Service 02 · Titre (Full-Stack)',
        value: content.services.fullStackDevelopment.title,
        defaultValue: d.services.fullStackDevelopment.title,
        maxLength: FIELD_LIMITS.serviceItem.title,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            services: {
              ...p.services,
              fullStackDevelopment: { ...p.services.fullStackDevelopment, title: v },
            },
          })),
      },
      {
        section: 'services',
        path: 'services.fullStackDevelopment.description',
        label: 'Service 02 · Description (Full-Stack)',
        value: content.services.fullStackDevelopment.description,
        defaultValue: d.services.fullStackDevelopment.description,
        maxLength: FIELD_LIMITS.serviceItem.description,
        multiline: true,
        rows: 3,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            services: {
              ...p.services,
              fullStackDevelopment: { ...p.services.fullStackDevelopment, description: v },
            },
          })),
      },
      {
        section: 'services',
        path: 'services.softwareArchitecture.title',
        label: 'Service 03 · Titre (Architecture)',
        value: content.services.softwareArchitecture.title,
        defaultValue: d.services.softwareArchitecture.title,
        maxLength: FIELD_LIMITS.serviceItem.title,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            services: {
              ...p.services,
              softwareArchitecture: { ...p.services.softwareArchitecture, title: v },
            },
          })),
      },
      {
        section: 'services',
        path: 'services.softwareArchitecture.description',
        label: 'Service 03 · Description (Architecture)',
        value: content.services.softwareArchitecture.description,
        defaultValue: d.services.softwareArchitecture.description,
        maxLength: FIELD_LIMITS.serviceItem.description,
        multiline: true,
        rows: 3,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            services: {
              ...p.services,
              softwareArchitecture: { ...p.services.softwareArchitecture, description: v },
            },
          })),
      },
      {
        section: 'services',
        path: 'services.networkBackendEngineering.title',
        label: 'Service 04 · Titre (Réseaux & Backend)',
        value: content.services.networkBackendEngineering.title,
        defaultValue: d.services.networkBackendEngineering.title,
        maxLength: FIELD_LIMITS.serviceItem.title,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            services: {
              ...p.services,
              networkBackendEngineering: { ...p.services.networkBackendEngineering, title: v },
            },
          })),
      },
      {
        section: 'services',
        path: 'services.networkBackendEngineering.description',
        label: 'Service 04 · Description (Réseaux & Backend)',
        value: content.services.networkBackendEngineering.description,
        defaultValue: d.services.networkBackendEngineering.description,
        maxLength: FIELD_LIMITS.serviceItem.description,
        multiline: true,
        rows: 3,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            services: {
              ...p.services,
              networkBackendEngineering: { ...p.services.networkBackendEngineering, description: v },
            },
          })),
      },

      // PORTFOLIO
      {
        section: 'portfolio',
        path: 'portfolio.title',
        label: 'Titre de section',
        value: content.portfolio.title,
        defaultValue: d.portfolio.title,
        maxLength: FIELD_LIMITS.portfolio.title,
        onChange: (v) => onChangeContent((p) => ({ ...p, portfolio: { ...p.portfolio, title: v } })),
      },
      {
        section: 'portfolio',
        path: 'portfolio.miraDescription',
        label: 'Description du projet Mira',
        value: content.portfolio.miraDescription,
        defaultValue: d.portfolio.miraDescription,
        maxLength: FIELD_LIMITS.portfolio.miraDescription,
        multiline: true,
        rows: 2,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, portfolio: { ...p.portfolio, miraDescription: v } })),
      },
      {
        section: 'portfolio',
        path: 'portfolio.defaultDescription',
        label: 'Description par défaut des dépôts',
        value: content.portfolio.defaultDescription,
        defaultValue: d.portfolio.defaultDescription,
        maxLength: FIELD_LIMITS.portfolio.defaultDescription,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, portfolio: { ...p.portfolio, defaultDescription: v } })),
      },
      {
        section: 'portfolio',
        path: 'portfolio.viewProject',
        label: 'Libellé bouton projet',
        value: content.portfolio.viewProject,
        defaultValue: d.portfolio.viewProject,
        maxLength: FIELD_LIMITS.portfolio.viewProject,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, portfolio: { ...p.portfolio, viewProject: v } })),
      },
      {
        section: 'portfolio',
        path: 'portfolio.seeAll',
        label: 'Lien Voir tous les projets',
        value: content.portfolio.seeAll,
        defaultValue: d.portfolio.seeAll,
        maxLength: FIELD_LIMITS.portfolio.seeAll,
        onChange: (v) => onChangeContent((p) => ({ ...p, portfolio: { ...p.portfolio, seeAll: v } })),
      },
      {
        section: 'portfolio',
        path: 'portfolio.loading',
        label: 'Message de chargement',
        value: content.portfolio.loading,
        defaultValue: d.portfolio.loading,
        maxLength: FIELD_LIMITS.portfolio.loading,
        onChange: (v) => onChangeContent((p) => ({ ...p, portfolio: { ...p.portfolio, loading: v } })),
      },
      {
        section: 'portfolio',
        path: 'portfolio.error',
        label: 'Message d’erreur dynamique',
        value: content.portfolio.error,
        defaultValue: d.portfolio.error,
        maxLength: FIELD_LIMITS.portfolio.error,
        hint: 'Conservez la variable {{error}} pour afficher le détail technique de l’erreur.',
        onChange: (v) => onChangeContent((p) => ({ ...p, portfolio: { ...p.portfolio, error: v } })),
      },
      {
        section: 'portfolio',
        path: 'portfolio.retry',
        label: 'Bouton Réessayer',
        value: content.portfolio.retry,
        defaultValue: d.portfolio.retry,
        maxLength: FIELD_LIMITS.portfolio.retry,
        onChange: (v) => onChangeContent((p) => ({ ...p, portfolio: { ...p.portfolio, retry: v } })),
      },
      {
        section: 'portfolio',
        path: 'portfolio.emptyState',
        label: 'Message liste vide',
        value: content.portfolio.emptyState,
        defaultValue: d.portfolio.emptyState,
        maxLength: FIELD_LIMITS.portfolio.emptyState,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, portfolio: { ...p.portfolio, emptyState: v } })),
      },

      // TESTIMONIALS
      {
        section: 'testimonials',
        path: 'testimonials.title',
        label: 'Titre des témoignages',
        value: content.testimonials.title,
        defaultValue: d.testimonials.title,
        maxLength: FIELD_LIMITS.testimonials.title,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, testimonials: { ...p.testimonials, title: v } })),
      },
      {
        section: 'testimonials',
        path: 'testimonials.leaveReview',
        label: 'Bouton Laisser un avis',
        value: content.testimonials.leaveReview,
        defaultValue: d.testimonials.leaveReview,
        maxLength: FIELD_LIMITS.testimonials.leaveReview,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, testimonials: { ...p.testimonials, leaveReview: v } })),
      },

      // CONTACT
      {
        section: 'contact',
        path: 'contact.title',
        label: 'Titre Contact',
        value: content.contact.title,
        defaultValue: d.contact.title,
        maxLength: FIELD_LIMITS.contact.title,
        onChange: (v) => onChangeContent((p) => ({ ...p, contact: { ...p.contact, title: v } })),
      },
      {
        section: 'contact',
        path: 'contact.subtitle',
        label: 'Sous-titre Contact',
        value: content.contact.subtitle,
        defaultValue: d.contact.subtitle,
        maxLength: FIELD_LIMITS.contact.subtitle,
        multiline: true,
        rows: 2,
        onChange: (v) => onChangeContent((p) => ({ ...p, contact: { ...p.contact, subtitle: v } })),
      },
      {
        section: 'contact',
        path: 'contact.officeLocation',
        label: 'Libellé Lieu',
        value: content.contact.officeLocation,
        defaultValue: d.contact.officeLocation,
        maxLength: FIELD_LIMITS.contact.officeLocation,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, contact: { ...p.contact, officeLocation: v } })),
      },
      {
        section: 'contact',
        path: 'contact.officeLocationValue',
        label: 'Valeur Lieu',
        value: content.contact.officeLocationValue,
        defaultValue: d.contact.officeLocationValue,
        maxLength: FIELD_LIMITS.contact.officeLocationValue,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, contact: { ...p.contact, officeLocationValue: v } })),
      },
      {
        section: 'contact',
        path: 'contact.contactNumber',
        label: 'Libellé Téléphone',
        value: content.contact.contactNumber,
        defaultValue: d.contact.contactNumber,
        maxLength: FIELD_LIMITS.contact.contactNumber,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, contact: { ...p.contact, contactNumber: v } })),
      },
      {
        section: 'contact',
        path: 'contact.contactNumberValue',
        label: 'Numéro de téléphone',
        value: content.contact.contactNumberValue,
        defaultValue: d.contact.contactNumberValue,
        maxLength: FIELD_LIMITS.contact.contactNumberValue,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, contact: { ...p.contact, contactNumberValue: v } })),
      },
      {
        section: 'contact',
        path: 'contact.emailAddress',
        label: 'Libellé E-mail',
        value: content.contact.emailAddress,
        defaultValue: d.contact.emailAddress,
        maxLength: FIELD_LIMITS.contact.emailAddress,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, contact: { ...p.contact, emailAddress: v } })),
      },
      {
        section: 'contact',
        path: 'contact.emailAddressValue',
        label: 'Adresse e-mail affichée',
        value: content.contact.emailAddressValue,
        defaultValue: d.contact.emailAddressValue,
        maxLength: FIELD_LIMITS.contact.emailAddressValue,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, contact: { ...p.contact, emailAddressValue: v } })),
      },
      {
        section: 'contact',
        path: 'contact.followMe',
        label: 'Libellé Réseaux sociaux',
        value: content.contact.followMe,
        defaultValue: d.contact.followMe,
        maxLength: FIELD_LIMITS.contact.followMe,
        onChange: (v) => onChangeContent((p) => ({ ...p, contact: { ...p.contact, followMe: v } })),
      },
      {
        section: 'contact',
        path: 'contact.form.title',
        label: 'Formulaire · Titre',
        value: content.contact.form.title,
        defaultValue: d.contact.form.title,
        maxLength: FIELD_LIMITS.contactForm.title,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            contact: { ...p.contact, form: { ...p.contact.form, title: v } },
          })),
      },
      {
        section: 'contact',
        path: 'contact.form.fullName',
        label: 'Formulaire · Champ Nom complet',
        value: content.contact.form.fullName,
        defaultValue: d.contact.form.fullName,
        maxLength: FIELD_LIMITS.contactForm.fullName,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            contact: { ...p.contact, form: { ...p.contact.form, fullName: v } },
          })),
      },
      {
        section: 'contact',
        path: 'contact.form.emailAddress',
        label: 'Formulaire · Champ E-mail',
        value: content.contact.form.emailAddress,
        defaultValue: d.contact.form.emailAddress,
        maxLength: FIELD_LIMITS.contactForm.emailAddress,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            contact: { ...p.contact, form: { ...p.contact.form, emailAddress: v } },
          })),
      },
      {
        section: 'contact',
        path: 'contact.form.subject',
        label: 'Formulaire · Champ Objet',
        value: content.contact.form.subject,
        defaultValue: d.contact.form.subject,
        maxLength: FIELD_LIMITS.contactForm.subject,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            contact: { ...p.contact, form: { ...p.contact.form, subject: v } },
          })),
      },
      {
        section: 'contact',
        path: 'contact.form.message',
        label: 'Formulaire · Champ Message',
        value: content.contact.form.message,
        defaultValue: d.contact.form.message,
        maxLength: FIELD_LIMITS.contactForm.message,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            contact: { ...p.contact, form: { ...p.contact.form, message: v } },
          })),
      },
      {
        section: 'contact',
        path: 'contact.form.sendButton',
        label: 'Formulaire · Bouton Envoyer',
        value: content.contact.form.sendButton,
        defaultValue: d.contact.form.sendButton,
        maxLength: FIELD_LIMITS.contactForm.sendButton,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            contact: { ...p.contact, form: { ...p.contact.form, sendButton: v } },
          })),
      },
      {
        section: 'contact',
        path: 'contact.form.sending',
        label: 'Formulaire · État Envoi en cours',
        value: content.contact.form.sending,
        defaultValue: d.contact.form.sending,
        maxLength: FIELD_LIMITS.contactForm.sending,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            contact: { ...p.contact, form: { ...p.contact.form, sending: v } },
          })),
      },
      {
        section: 'contact',
        path: 'contact.form.success',
        label: 'Formulaire · Message de succès',
        value: content.contact.form.success,
        defaultValue: d.contact.form.success,
        maxLength: FIELD_LIMITS.contactForm.success,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            contact: { ...p.contact, form: { ...p.contact.form, success: v } },
          })),
      },
      {
        section: 'contact',
        path: 'contact.form.error',
        label: 'Formulaire · Message d’erreur',
        value: content.contact.form.error,
        defaultValue: d.contact.form.error,
        maxLength: FIELD_LIMITS.contactForm.error,
        onChange: (v) =>
          onChangeContent((p) => ({
            ...p,
            contact: { ...p.contact, form: { ...p.contact.form, error: v } },
          })),
      },

      // FOOTER
      {
        section: 'footer',
        path: 'footer.prompt',
        label: 'Question d’accroche',
        value: content.footer.prompt,
        defaultValue: d.footer.prompt,
        maxLength: FIELD_LIMITS.footer.prompt,
        onChange: (v) => onChangeContent((p) => ({ ...p, footer: { ...p.footer, prompt: v } })),
      },
      {
        section: 'footer',
        path: 'footer.lets',
        label: 'Mot d’action 1',
        value: content.footer.lets,
        defaultValue: d.footer.lets,
        maxLength: FIELD_LIMITS.footer.lets,
        onChange: (v) => onChangeContent((p) => ({ ...p, footer: { ...p.footer, lets: v } })),
      },
      {
        section: 'footer',
        path: 'footer.work',
        label: 'Mot d’action 2',
        value: content.footer.work,
        defaultValue: d.footer.work,
        maxLength: FIELD_LIMITS.footer.work,
        onChange: (v) => onChangeContent((p) => ({ ...p, footer: { ...p.footer, work: v } })),
      },

      // BLOG
      {
        section: 'blog',
        path: 'blog.title',
        label: 'Titre Publications',
        value: content.blog.title,
        defaultValue: d.blog.title,
        maxLength: FIELD_LIMITS.blog.title,
        onChange: (v) => onChangeContent((p) => ({ ...p, blog: { ...p.blog, title: v } })),
      },
      {
        section: 'blog',
        path: 'blog.loading',
        label: 'Message de chargement',
        value: content.blog.loading,
        defaultValue: d.blog.loading,
        maxLength: FIELD_LIMITS.blog.loading,
        onChange: (v) => onChangeContent((p) => ({ ...p, blog: { ...p.blog, loading: v } })),
      },
      {
        section: 'blog',
        path: 'blog.error',
        label: 'Message d’erreur',
        value: content.blog.error,
        defaultValue: d.blog.error,
        maxLength: FIELD_LIMITS.blog.error,
        onChange: (v) => onChangeContent((p) => ({ ...p, blog: { ...p.blog, error: v } })),
      },
      {
        section: 'blog',
        path: 'blog.posted',
        label: 'Libellé date de publication',
        value: content.blog.posted,
        defaultValue: d.blog.posted,
        maxLength: FIELD_LIMITS.blog.posted,
        onChange: (v) => onChangeContent((p) => ({ ...p, blog: { ...p.blog, posted: v } })),
      },
      {
        section: 'blog',
        path: 'blog.readMore',
        label: 'Bouton Lire la suite',
        value: content.blog.readMore,
        defaultValue: d.blog.readMore,
        maxLength: FIELD_LIMITS.blog.readMore,
        onChange: (v) => onChangeContent((p) => ({ ...p, blog: { ...p.blog, readMore: v } })),
      },
      {
        section: 'blog',
        path: 'blog.postAlt',
        label: 'Texte alternatif des images',
        value: content.blog.postAlt,
        defaultValue: d.blog.postAlt,
        maxLength: FIELD_LIMITS.blog.postAlt,
        onChange: (v) => onChangeContent((p) => ({ ...p, blog: { ...p.blog, postAlt: v } })),
      },

      // PROJECTS
      {
        section: 'projects',
        path: 'projects.title',
        label: 'Titre méta de la page',
        value: content.projects.title,
        defaultValue: d.projects.title,
        maxLength: FIELD_LIMITS.projects.title,
        onChange: (v) => onChangeContent((p) => ({ ...p, projects: { ...p.projects, title: v } })),
      },
      {
        section: 'projects',
        path: 'projects.title1',
        label: 'Titre affiché · Partie 1',
        value: content.projects.title1,
        defaultValue: d.projects.title1,
        maxLength: FIELD_LIMITS.projects.title1,
        onChange: (v) => onChangeContent((p) => ({ ...p, projects: { ...p.projects, title1: v } })),
      },
      {
        section: 'projects',
        path: 'projects.title2',
        label: 'Titre affiché · Partie 2',
        value: content.projects.title2,
        defaultValue: d.projects.title2,
        maxLength: FIELD_LIMITS.projects.title2,
        onChange: (v) => onChangeContent((p) => ({ ...p, projects: { ...p.projects, title2: v } })),
      },
      {
        section: 'projects',
        path: 'projects.back',
        label: 'Lien Retour',
        value: content.projects.back,
        defaultValue: d.projects.back,
        maxLength: FIELD_LIMITS.projects.back,
        onChange: (v) => onChangeContent((p) => ({ ...p, projects: { ...p.projects, back: v } })),
      },
      {
        section: 'projects',
        path: 'projects.subtitle',
        label: 'Sous-titre descriptif',
        value: content.projects.subtitle,
        defaultValue: d.projects.subtitle,
        maxLength: FIELD_LIMITS.projects.subtitle,
        multiline: true,
        rows: 3,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, projects: { ...p.projects, subtitle: v } })),
      },
      {
        section: 'projects',
        path: 'projects.count',
        label: 'Unité compteur',
        value: content.projects.count,
        defaultValue: d.projects.count,
        maxLength: FIELD_LIMITS.projects.count,
        onChange: (v) => onChangeContent((p) => ({ ...p, projects: { ...p.projects, count: v } })),
      },
      {
        section: 'projects',
        path: 'projects.sectionHosted',
        label: 'Groupe · Hébergés',
        value: content.projects.sectionHosted,
        defaultValue: d.projects.sectionHosted,
        maxLength: FIELD_LIMITS.projects.sectionHosted,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, projects: { ...p.projects, sectionHosted: v } })),
      },
      {
        section: 'projects',
        path: 'projects.sectionPinned',
        label: 'Groupe · Épinglés',
        value: content.projects.sectionPinned,
        defaultValue: d.projects.sectionPinned,
        maxLength: FIELD_LIMITS.projects.sectionPinned,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, projects: { ...p.projects, sectionPinned: v } })),
      },
      {
        section: 'projects',
        path: 'projects.sectionAll',
        label: 'Groupe · Dépôts publics',
        value: content.projects.sectionAll,
        defaultValue: d.projects.sectionAll,
        maxLength: FIELD_LIMITS.projects.sectionAll,
        onChange: (v) =>
          onChangeContent((p) => ({ ...p, projects: { ...p.projects, sectionAll: v } })),
      },
      {
        section: 'projects',
        path: 'projects.error',
        label: 'Message d’erreur dépôts',
        value: content.projects.error,
        defaultValue: d.projects.error,
        maxLength: FIELD_LIMITS.projects.error,
        onChange: (v) => onChangeContent((p) => ({ ...p, projects: { ...p.projects, error: v } })),
      },
    ];
    return fields;
  };

  const allFields = buildFields();
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const isSearching = normalizedSearch.length > 0;

  const visibleFields = isSearching
    ? allFields.filter(
        (f) =>
          f.label.toLowerCase().includes(normalizedSearch) ||
          f.path.toLowerCase().includes(normalizedSearch) ||
          f.value.toLowerCase().includes(normalizedSearch)
      )
    : allFields.filter((f) => f.section === activeSection);

  const sectionMeta = PORTFOLIO_SECTIONS.find((s) => s.key === activeSection);

  return (
    <div className="space-y-6">
      {!isSearching && activeSection === 'hero' && (
        <LiveHeroAssetsSection
          isSignedIn={isSignedIn}
          onSignIn={onSignIn}
          onToast={onToast}
        />
      )}

      {!isSearching && activeSection === 'blog' && (
        <LivePostsSection
          isSignedIn={isSignedIn}
          onSignIn={onSignIn}
          onToast={onToast}
        />
      )}

      {!isSearching && activeSection === 'testimonials' && (
        <LiveTestimonialsSection
          isSignedIn={isSignedIn}
          onSignIn={onSignIn}
          onToast={onToast}
        />
      )}

      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-neutral-100">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-neutral-900">
            {isSearching ? `Résultats de recherche` : sectionMeta?.label}
          </h2>
          <p className="text-sm text-neutral-500 mt-0.5">
            {isSearching
              ? `${visibleFields.length} champ${visibleFields.length > 1 ? 's' : ''} correspondant à « ${searchQuery} »`
              : sectionMeta?.description}
          </p>
        </div>
        {!isSearching && (
          <div className="text-xs font-mono tabular-nums text-neutral-400">
            {activeSection}.json · {visibleFields.length} champs
          </div>
        )}
      </div>

      {visibleFields.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm font-medium text-neutral-700">Aucun champ trouvé pour cette recherche.</p>
          <p className="text-xs text-neutral-400 mt-1">
            Essayez un mot-clé français ou une clé JSON comme hero.subtitle ou miraDescription.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {visibleFields.map((field) => {
            const isModified = field.value !== field.defaultValue;
            const missingInterpolation =
              field.path === 'portfolio.error' && !field.value.includes('{{error}}');

            return (
              <div
                key={field.path}
                className="pb-6 border-b border-neutral-100 last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <label
                      htmlFor={`field-${field.path}`}
                      className="text-sm font-medium text-neutral-800"
                    >
                      {field.label}
                    </label>
                    <span className="text-neutral-300" aria-hidden="true">
                      ·
                    </span>
                    {isSearching ? (
                      <button
                        type="button"
                        onClick={() => onSelectSection(field.section)}
                        className="text-xs font-mono text-io-blue hover:underline cursor-pointer"
                      >
                        {field.path}
                      </button>
                    ) : (
                      <code className="text-xs font-mono text-neutral-400">{field.path}</code>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {isModified && (
                      <button
                        type="button"
                        onClick={() => field.onChange(field.defaultValue)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 transition-colors cursor-pointer whitespace-nowrap"
                        title="Rétablir la valeur initiale"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Rétablir
                      </button>
                    )}
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        field.value.length >= field.maxLength
                          ? 'text-io-red font-semibold'
                          : 'text-neutral-400'
                      }`}
                    >
                      {field.value.length}/{field.maxLength}
                    </span>
                  </div>
                </div>

                {field.multiline ? (
                  <textarea
                    id={`field-${field.path}`}
                    value={field.value}
                    maxLength={field.maxLength}
                    rows={field.rows || 3}
                    onChange={(e) => field.onChange(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50/40 px-4 py-3 text-sm text-neutral-900 leading-relaxed outline-none transition focus:bg-white focus:border-io-blue focus:ring-2 focus:ring-blue-100"
                  />
                ) : (
                  <input
                    id={`field-${field.path}`}
                    type="text"
                    value={field.value}
                    maxLength={field.maxLength}
                    onChange={(e) => field.onChange(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50/40 px-4 py-2.5 text-sm text-neutral-900 outline-none transition focus:bg-white focus:border-io-blue focus:ring-2 focus:ring-blue-100"
                  />
                )}

                {field.hint && !missingInterpolation && (
                  <p className="mt-1.5 text-xs text-neutral-400">{field.hint}</p>
                )}

                {missingInterpolation && (
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      La variable dynamique <code className="font-mono font-semibold">{'{{error}}'}</code> est absente de ce message.
                    </span>
                    <button
                      type="button"
                      onClick={() => field.onChange(`${field.value.trim()} {{error}}`.trim())}
                      className="font-medium text-amber-900 underline hover:no-underline shrink-0 cursor-pointer"
                    >
                      Réinsérer {'{{error}}'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
};
