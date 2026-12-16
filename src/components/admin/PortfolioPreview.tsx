'use client';

import React, { useState } from 'react';
import { ArrowLeft, ArrowUpRight, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import type { PortfolioContent, PortfolioSectionKey } from '@/types/admin-portfolio';

interface PortfolioPreviewProps {
  content: PortfolioContent;
  onEditSection: (section: PortfolioSectionKey) => void;
}

type PortfolioStateMode = 'normal' | 'loading' | 'error' | 'empty';
type FormStateMode = 'idle' | 'sending' | 'success' | 'error';

export const PortfolioPreview: React.FC<PortfolioPreviewProps> = ({
  content,
  onEditSection,
}) => {
  const [portfolioState, setPortfolioState] = useState<PortfolioStateMode>('normal');
  const [formState, setFormState] = useState<FormStateMode>('idle');
  const [showProjectsPage, setShowProjectsPage] = useState(false);

  const renderEditTrigger = (section: PortfolioSectionKey, label = 'Modifier') => (
    <button
      type="button"
      onClick={() => onEditSection(section)}
      className="text-xs font-medium text-io-blue hover:underline cursor-pointer whitespace-nowrap shrink-0"
    >
      {label}
    </button>
  );

  const interpolatedError = content.portfolio.error.replace(
    '{{error}}',
    'API GitHub indisponible (503)'
  );

  const serviceCards = [
    content.services.systemsProgramming,
    content.services.fullStackDevelopment,
    content.services.softwareArchitecture,
    content.services.networkBackendEngineering,
  ];

  return (
    <div className="space-y-6">
      {/* Preview control bar */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm text-neutral-700">
          <span className="font-semibold text-neutral-900">Aperçu interactif du portfolio</span>
          <span className="mx-2 text-neutral-300">·</span>
          <span className="text-neutral-500">
            Cliquez sur « Modifier » dans n’importe quelle section pour éditer ses clés JSON
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
            <button
              type="button"
              onClick={() => setShowProjectsPage(false)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                !showProjectsPage
                  ? 'bg-white text-neutral-900 shadow-2xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Page d’accueil
            </button>
            <button
              type="button"
              onClick={() => setShowProjectsPage(true)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                showProjectsPage
                  ? 'bg-white text-neutral-900 shadow-2xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Page Projets
            </button>
          </div>
        </div>
      </div>

      {/* Simulated Portfolio Frame */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        {/* Simulated Nav */}
        <div className="px-6 sm:px-10 py-4 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-4 bg-neutral-50/50">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-neutral-900 tracking-tight">
              {content.about.name}
            </span>
            {renderEditTrigger('nav', 'Modifier le menu')}
          </div>
          <nav className="flex flex-wrap items-center gap-5 text-xs sm:text-sm font-medium text-neutral-600">
            <span>{content.nav.home}</span>
            <span>{content.nav.about}</span>
            <span>{content.nav.services}</span>
            <span>{content.nav.portfolio}</span>
            <span>{content.nav.testimonials}</span>
            <span>{content.nav.blog}</span>
            <span>{content.nav.contact}</span>
          </nav>
        </div>

        {showProjectsPage ? (
          <div className="p-6 sm:p-10 space-y-8">
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600">
                <ArrowLeft className="w-4 h-4" />
                {content.projects.back}
              </span>
              {renderEditTrigger('projects')}
            </div>

            <div className="max-w-2xl">
              <p className="text-xs font-mono text-neutral-400 mb-2">
                {content.projects.title} · 14 {content.projects.count}
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-900">
                {content.projects.title1}{' '}
                <span className="font-serif italic font-normal">{content.projects.title2}</span>
              </h2>
              <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed">
                {content.projects.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-neutral-100">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                  {content.projects.sectionHosted}
                </h3>
                <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/40">
                  <p className="font-semibold text-neutral-900 text-sm">Mira Mail</p>
                  <p className="text-xs text-neutral-600 mt-1">{content.portfolio.miraDescription}</p>
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                  {content.projects.sectionPinned}
                </h3>
                <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/40">
                  <p className="font-semibold text-neutral-900 text-sm">linux-tcp-proxy</p>
                  <p className="text-xs text-neutral-600 mt-1">
                    {content.portfolio.defaultDescription}
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                  {content.projects.sectionAll}
                </h3>
                <div className="p-4 rounded-xl border border-red-200 bg-red-50/60 text-xs text-io-red">
                  Aperçu état d’erreur : {content.projects.error}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {/* HERO */}
            <section className="p-6 sm:p-10">
              <div className="flex items-center justify-between gap-4 mb-6">
                <span className="text-xs font-mono text-neutral-400">Section Hero</span>
                {renderEditTrigger('hero')}
              </div>
              <div className="max-w-3xl space-y-4">
                <p className="text-sm font-medium text-neutral-600">
                  {content.hero.iam} <span className="text-neutral-900 font-semibold">{content.about.name}</span>
                </p>
                <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-neutral-900 leading-[1.08] text-balance">
                  {content.hero.title}
                </h1>
                <p className="text-base sm:text-lg font-mono tracking-tight text-io-blue font-medium">
                  {content.hero.subtitle}
                </p>
                <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-2xl">
                  {content.hero.description}
                </p>
                <div className="pt-2">
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-medium">
                    {content.hero.cvButton}
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </section>

            {/* ABOUT */}
            <section className="p-6 sm:p-10">
              <div className="flex items-center justify-between gap-4 mb-6">
                <span className="text-xs font-mono text-neutral-400">{content.about.title}</span>
                {renderEditTrigger('about')}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900">
                    {content.about.heading}
                  </h2>
                  <p className="text-sm sm:text-base text-neutral-500">
                    {content.about.subheading}
                  </p>
                </div>
                <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-neutral-700 leading-relaxed">
                  <p>
                    {content.about.iam}{' '}
                    <strong className="text-neutral-900 font-semibold">{content.about.name}</strong>
                    {content.about.paragraph1}
                  </p>
                  <p>{content.about.paragraph2}</p>
                </div>
              </div>
            </section>

            {/* SERVICES */}
            <section className="p-6 sm:p-10">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="text-xl font-semibold text-neutral-900">{content.services.title}</h2>
                {renderEditTrigger('services')}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {serviceCards.map((srv, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-xl border border-neutral-200 bg-neutral-50/40 space-y-2"
                  >
                    <p className="text-xs font-mono tabular-nums text-neutral-400">0{idx + 1}.</p>
                    <h3 className="text-base font-semibold text-neutral-900">{srv.title}</h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">{srv.description}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* PORTFOLIO */}
            <section className="p-6 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-semibold text-neutral-900">
                    {content.portfolio.title}
                  </h2>
                  {renderEditTrigger('portfolio')}
                </div>
                <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
                  {(['normal', 'loading', 'error', 'empty'] as PortfolioStateMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPortfolioState(mode)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        portfolioState === mode
                          ? 'bg-white text-neutral-900 shadow-2xs'
                          : 'text-neutral-500 hover:text-neutral-900'
                      }`}
                    >
                      {mode === 'normal'
                        ? 'Normal'
                        : mode === 'loading'
                          ? 'Chargement'
                          : mode === 'error'
                            ? 'Erreur'
                            : 'Vide'}
                    </button>
                  ))}
                </div>
              </div>

              {portfolioState === 'loading' && (
                <div className="p-6 rounded-xl border border-neutral-200 text-center font-mono text-sm text-neutral-500">
                  {content.portfolio.loading}
                </div>
              )}

              {portfolioState === 'error' && (
                <div className="p-6 rounded-xl border border-red-200 bg-red-50/50 flex flex-wrap items-center justify-between gap-4">
                  <span className="font-mono text-sm text-io-red">{interpolatedError}</span>
                  <span className="px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-xs font-mono">
                    {content.portfolio.retry}
                  </span>
                </div>
              )}

              {portfolioState === 'empty' && (
                <div className="p-6 rounded-xl border border-dashed border-neutral-300 text-center font-mono text-sm text-neutral-500">
                  {content.portfolio.emptyState}
                </div>
              )}

              {portfolioState === 'normal' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-5 rounded-xl border border-neutral-200 flex flex-col justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-neutral-900">Mira</h3>
                        <p className="text-sm text-neutral-600 mt-1.5">
                          {content.portfolio.miraDescription}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-io-blue">
                        {content.portfolio.viewProject}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="p-5 rounded-xl border border-neutral-200 flex flex-col justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-neutral-900">core-daemon</h3>
                        <p className="text-sm text-neutral-600 mt-1.5">
                          {content.portfolio.defaultDescription}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-io-blue">
                        {content.portfolio.viewProject}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setShowProjectsPage(true)}
                      className="text-sm font-medium text-neutral-900 underline hover:text-io-blue cursor-pointer"
                    >
                      {content.portfolio.seeAll} →
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* TESTIMONIALS & BLOG */}
            <section className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-xl font-semibold text-neutral-900">
                    {content.testimonials.title}
                  </h2>
                  {renderEditTrigger('testimonials')}
                </div>
                <div className="p-5 rounded-xl border border-neutral-200 bg-neutral-50/40 space-y-3">
                  <p className="text-sm text-neutral-600 italic">
                    « Architecture backend solide et livraison rapide sur nos microservices Linux. »
                  </p>
                  <p className="text-xs font-medium text-neutral-800">
                    Client · Direction Technique
                  </p>
                </div>
                <span className="inline-block px-4 py-2 rounded-xl border border-neutral-200 text-xs font-medium text-neutral-800">
                  {content.testimonials.leaveReview}
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-xl font-semibold text-neutral-900">{content.blog.title}</h2>
                  {renderEditTrigger('blog')}
                </div>
                <div className="p-5 rounded-xl border border-neutral-200 bg-neutral-50/40 space-y-2">
                  <p className="text-xs text-neutral-400">
                    {content.blog.posted} · {content.blog.postAlt}
                  </p>
                  <p className="text-sm font-medium text-neutral-900">
                    Optimiser les sockets TCP non-bloquants sous Arch Linux en C++20
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-io-blue pt-1">
                    {content.blog.readMore}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
                <p className="text-xs text-neutral-400">
                  États : « {content.blog.loading} » · « {content.blog.error} »
                </p>
              </div>
            </section>

            {/* CONTACT */}
            <section className="p-6 sm:p-10">
              <div className="flex items-center justify-between gap-4 mb-6">
                <span className="text-xs font-mono text-neutral-400">Section Contact</span>
                {renderEditTrigger('contact')}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 space-y-5">
                  <div>
                    <h2 className="text-2xl font-semibold text-neutral-900">
                      {content.contact.title}
                    </h2>
                    <p className="text-sm text-neutral-600 mt-1.5">{content.contact.subtitle}</p>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-neutral-400">{content.contact.officeLocation}</p>
                        <p className="font-medium text-neutral-800">
                          {content.contact.officeLocationValue}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-neutral-400">{content.contact.contactNumber}</p>
                        <p className="font-medium font-mono tabular-nums text-neutral-800">
                          {content.contact.contactNumberValue}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs text-neutral-400">{content.contact.emailAddress}</p>
                        <p className="font-medium text-neutral-800">
                          {content.contact.emailAddressValue}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs font-medium text-neutral-500">
                    {content.contact.followMe} : GitHub · LinkedIn
                  </p>
                </div>

                <div className="lg:col-span-7 p-6 rounded-xl border border-neutral-200 bg-neutral-50/40 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-neutral-900">
                      {content.contact.form.title}
                    </h3>
                    <div className="flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-lg">
                      {(['idle', 'sending', 'success', 'error'] as FormStateMode[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setFormState(st)}
                          className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                            formState === st
                              ? 'bg-neutral-900 text-white'
                              : 'text-neutral-500 hover:text-neutral-900'
                          }`}
                        >
                          {st === 'idle'
                            ? 'Prêt'
                            : st === 'sending'
                              ? 'Envoi'
                              : st === 'success'
                                ? 'Succès'
                                : 'Erreur'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-neutral-400">
                    <div className="px-3.5 py-2.5 rounded-lg border border-neutral-200 bg-white">
                      {content.contact.form.fullName}
                    </div>
                    <div className="px-3.5 py-2.5 rounded-lg border border-neutral-200 bg-white">
                      {content.contact.form.emailAddress}
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-400">
                    {content.contact.form.subject}
                  </div>
                  <div className="px-3.5 py-2.5 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-400 h-16">
                    {content.contact.form.message}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs font-medium">
                      {formState === 'sending'
                        ? content.contact.form.sending
                        : content.contact.form.sendButton}
                    </span>
                    {formState === 'success' && (
                      <span className="text-xs font-medium text-io-green">
                        {content.contact.form.success}
                      </span>
                    )}
                    {formState === 'error' && (
                      <span className="text-xs font-medium text-io-red">
                        {content.contact.form.error}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* FOOTER */}
            <footer className="px-6 sm:px-10 py-8 bg-neutral-900 text-white flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-neutral-400">{content.footer.prompt}</p>
                <p className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
                  {content.footer.lets}{' '}
                  <span className="font-serif italic font-normal text-neutral-300">
                    {content.footer.work}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEditSection('footer')}
                className="text-xs font-medium text-blue-300 hover:underline cursor-pointer"
              >
                Modifier le pied de page
              </button>
            </footer>
          </div>
        )}
      </div>
    </div>
  );
};
