'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Search,
  Upload,
  X,
} from 'lucide-react';
import {
  PORTFOLIO_SECTIONS,
  clonePortfolioContent,
  getDefaultPortfolioContent,
  sanitizePortfolioContent,
  validatePortfolioJson,
} from '@/lib/admin/defaultPortfolio';
import { signInWithAuthorizedGoogle, signOutAdminSession } from '@/lib/admin/authClient';
import { auth, testFirestoreConnection } from '@/lib/admin/firebase';
import { syncPortfolioTextsToLiveSite } from '@/lib/admin/firestoreLiveService';
import {
  createPortfolioRevision,
  deletePortfolioRevision,
  listPortfolioRevisions,
  listUserPortfolios,
  saveUserPortfolio,
} from '@/lib/admin/portfolioService';
import type {
  PortfolioContent,
  PortfolioDocumentRecord,
  PortfolioRevisionRecord,
  PortfolioSectionKey,
} from '@/types/admin-portfolio';
import { SectionEditor } from './SectionEditor';
import { PortfolioPreview } from './PortfolioPreview';
import { JsonPanel } from './JsonPanel';
import { RevisionsPanel } from './RevisionsPanel';

type WorkspaceTab = 'editor' | 'preview' | 'json' | 'revisions';

const LOCAL_DRAFT_PREFIX = 'portfolio_admin_draft_v1_';

function loadLocalDraft(locale: string): PortfolioContent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_DRAFT_PREFIX}${locale}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return sanitizePortfolioContent(parsed);
  } catch {
    return null;
  }
}

function saveLocalDraft(locale: string, content: PortfolioContent): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${LOCAL_DRAFT_PREFIX}${locale}`, JSON.stringify(content));
  } catch {
    // Ignore quota/storage errors
  }
}

function countSectionFields(content: PortfolioContent, section: PortfolioSectionKey): number {
  const obj = content[section] as unknown as Record<string, unknown>;
  let count = 0;
  const walk = (node: Record<string, unknown>) => {
    for (const v of Object.values(node)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        walk(v as Record<string, unknown>);
      } else {
        count += 1;
      }
    }
  };
  walk(obj);
  return count;
}

function isSectionModified(
  content: PortfolioContent,
  section: PortfolioSectionKey,
  locale: string
): boolean {
  const defaults = getDefaultPortfolioContent(locale);
  return JSON.stringify(content[section]) !== JSON.stringify(defaults[section]);
}

const PixelatedHeader: React.FC = () => {
  return (
    <div className="w-full relative overflow-hidden flex flex-col">
      <div className="h-12 sm:h-16 lg:h-20 w-full relative rounded-t-2xl sm:rounded-t-[1.5rem] overflow-hidden mt-2 mx-2 max-w-[calc(100%-16px)] lg:max-w-screen-2xl lg:mx-auto">
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, #e93822 0%, #a24db3 50%, #4a78ed 100%)',
          }}
        />
        <div className="absolute top-[35%] left-0 right-0 bottom-0 bg-white/15 backdrop-blur-[2px]" />
        <div className="absolute top-[65%] left-0 right-0 bottom-0 bg-white/30 backdrop-blur-[6px]" />
        <div
          className="absolute inset-0 mix-blend-overlay opacity-[0.12]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.2) 3px, rgba(0,0,0,0.2) 6px)',
          }}
        />
      </div>
    </div>
  );
};

export interface AdminConsoleProps {
  authorizedEmail: string;
  onLockedOut: (reason?: string) => void;
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  authorizedEmail,
  onLockedOut,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('editor');
  const [activeSection, setActiveSection] = useState<PortfolioSectionKey>('hero');
  const [searchQuery, setSearchQuery] = useState('');

  const [locale, setLocale] = useState('fr');
  const [profileLabel, setProfileLabel] = useState('Portfolio Français (fr.json)');
  const [content, setContent] = useState<PortfolioContent>(() => getDefaultPortfolioContent('fr'));
  const [savedSnapshotJson, setSavedSnapshotJson] = useState<string>(() =>
    JSON.stringify(getDefaultPortfolioContent('fr'))
  );
  const [draftHydrated, setDraftHydrated] = useState(false);

  // Firebase Auth & Cloud state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudProfiles, setCloudProfiles] = useState<PortfolioDocumentRecord[]>([]);
  const [revisions, setRevisions] = useState<PortfolioRevisionRecord[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);

  // New locale prompt inline state
  const [showNewLocaleInput, setShowNewLocaleInput] = useState(false);
  const [newLocaleCode, setNewLocaleCode] = useState('');

  // Feedback banner
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [copiedQuick, setCopiedQuick] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((kind: 'success' | 'error', message: string) => {
    setToast({ kind, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Hydrate initial local draft on mount without causing SSR mismatch
  useEffect(() => {
    const draft = loadLocalDraft('fr');
    if (draft) {
      setContent(draft);
      setSavedSnapshotJson(JSON.stringify(draft));
    }
    setDraftHydrated(true);
  }, []);

  // Persist local draft seamlessly
  useEffect(() => {
    if (!draftHydrated) return;
    saveLocalDraft(locale, content);
  }, [draftHydrated, locale, content]);

  // Boot connection check + Auth listener
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (
        firebaseUser &&
        firebaseUser.email?.trim().toLowerCase() !== authorizedEmail.trim().toLowerCase()
      ) {
        await signOutAdminSession();
        onLockedOut(
          `Accès refusé : le compte ${firebaseUser.email ?? 'inconnu'} n'est pas autorisé.`
        );
        return;
      }
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [authorizedEmail, onLockedOut]);

  const loadCloudData = useCallback(
    async (uid: string, targetLocale: string) => {
      setLoadingCloud(true);
      try {
        const docs = await listUserPortfolios(uid);
        setCloudProfiles(docs);

        const match = docs.find((d) => d.id === targetLocale);
        if (match) {
          setContent(clonePortfolioContent(match.content));
          setProfileLabel(match.label);
          setSavedSnapshotJson(JSON.stringify(match.content));
          const revs = await listPortfolioRevisions(uid, targetLocale);
          setRevisions(revs);
        } else {
          setRevisions([]);
        }
      } catch (err: unknown) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Impossible de charger vos profils cloud.'
        );
      } finally {
        setLoadingCloud(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!authReady) return;
    if (user && user.emailVerified) {
      loadCloudData(user.uid, locale);
    } else {
      setCloudProfiles([]);
      setRevisions([]);
    }
  }, [authReady, user, locale, loadCloudData]);

  const isDirty = useMemo(
    () => JSON.stringify(content) !== savedSnapshotJson,
    [content, savedSnapshotJson]
  );

  const handleSignIn = useCallback(async () => {
    const result = await signInWithAuthorizedGoogle();
    if (!result.ok) {
      await fetch('/api/admin/session', { method: 'DELETE' }).catch(() => undefined);
      onLockedOut(result.error);
      return;
    }
    showToast('success', 'Session Google vérifiée.');
  }, [onLockedOut, showToast]);

  const handleSignOut = async () => {
    await signOutAdminSession();
    onLockedOut();
  };

  const handleSaveCloud = useCallback(async () => {
    if (!user) {
      await handleSignIn();
      return;
    }
    if (!user.emailVerified) {
      showToast('error', 'Votre adresse e-mail Google doit être vérifiée pour enregistrer.');
      return;
    }
    setSavingCloud(true);
    try {
      const clean = sanitizePortfolioContent(content);
      await saveUserPortfolio(user.uid, locale, locale, profileLabel, clean);
      await syncPortfolioTextsToLiveSite(locale, clean);
      setContent(clean);
      setSavedSnapshotJson(JSON.stringify(clean));
      await loadCloudData(user.uid, locale);
      showToast(
        'success',
        locale === 'fr' || locale === 'en'
          ? `Configuration « ${locale}.json » enregistrée et publiée sur le site.`
          : `Configuration « ${locale}.json » enregistrée dans le cloud.`
      );
    } catch (err: unknown) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Erreur lors de la sauvegarde cloud.'
      );
    } finally {
      setSavingCloud(false);
    }
  }, [user, content, locale, profileLabel, loadCloudData, handleSignIn, showToast]);

  // Keyboard shortcut Ctrl+S / Cmd+S
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (user) {
          handleSaveCloud();
        } else {
          saveLocalDraft(locale, content);
          showToast('success', 'Brouillon sauvegardé localement.');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user, locale, content, handleSaveCloud, showToast]);

  const handleDownloadJson = () => {
    const clean = sanitizePortfolioContent(content);
    const blob = new Blob([JSON.stringify(clean, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${locale}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', `Fichier ${locale}.json téléchargé.`);
  };

  const handleCopyJson = async () => {
    const clean = sanitizePortfolioContent(content);
    await navigator.clipboard.writeText(JSON.stringify(clean, null, 2));
    setCopiedQuick(true);
    window.setTimeout(() => setCopiedQuick(false), 2000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const validation = validatePortfolioJson(parsed);
        if (!validation.valid) {
          showToast('error', `JSON incompatible : ${validation.errors[0]}`);
          return;
        }
        const clean = sanitizePortfolioContent(parsed);
        setContent(clean);
        showToast('success', `Fichier ${file.name} importé avec succès.`);
      } catch {
        showToast('error', 'Le fichier sélectionné n’est pas un JSON valide.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDefault = () => {
    setContent(getDefaultPortfolioContent(locale));
    showToast('success', 'Valeurs par défaut restaurées dans le brouillon.');
  };

  const handleSwitchLocale = (nextLocale: string) => {
    setLocale(nextLocale);
    const existingCloud = cloudProfiles.find((p) => p.id === nextLocale);
    if (existingCloud) {
      setContent(clonePortfolioContent(existingCloud.content));
      setProfileLabel(existingCloud.label);
      setSavedSnapshotJson(JSON.stringify(existingCloud.content));
    } else {
      const local = loadLocalDraft(nextLocale);
      const base = local ?? getDefaultPortfolioContent(nextLocale);
      setContent(base);
      setProfileLabel(
        nextLocale === 'fr'
          ? 'Portfolio Français (fr.json)'
          : nextLocale === 'en'
            ? 'Portfolio Anglais (en.json)'
            : `Portfolio (${nextLocale}.json)`
      );
      setSavedSnapshotJson(JSON.stringify(base));
    }
  };

  const handleCreateLocale = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newLocaleCode.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (cleaned.length < 2 || cleaned.length > 16) {
      showToast('error', 'Code langue invalide (2 à 16 caractères alphanumériques, ex: en, es).');
      return;
    }
    setShowNewLocaleInput(false);
    setNewLocaleCode('');
    setLocale(cleaned);
    setProfileLabel(`Portfolio (${cleaned}.json)`);
    if (user && user.emailVerified) {
      await saveUserPortfolio(user.uid, cleaned, cleaned, `Portfolio (${cleaned}.json)`, content);
      await loadCloudData(user.uid, cleaned);
      showToast('success', `Profil « ${cleaned} » créé dans Firestore.`);
    }
  };

  const handleCreateSnapshot = async (note: string) => {
    if (!user || !user.emailVerified) return;
    const clean = sanitizePortfolioContent(content);
    await saveUserPortfolio(user.uid, locale, locale, profileLabel, clean);
    await createPortfolioRevision(user.uid, locale, locale, note, clean);
    setSavedSnapshotJson(JSON.stringify(clean));
    await loadCloudData(user.uid, locale);
    showToast('success', 'Instantané enregistré dans l’historique.');
  };

  const handleRestoreRevision = (rev: PortfolioRevisionRecord) => {
    setContent(clonePortfolioContent(rev.content));
    setActiveTab('editor');
    showToast('success', `Version « ${rev.note} » chargée dans l’éditeur.`);
  };

  const handleDeleteRevision = async (revId: string) => {
    if (!user) return;
    await deletePortfolioRevision(user.uid, locale, revId);
    await loadCloudData(user.uid, locale);
    showToast('success', 'Instantané supprimé.');
  };

  const activeSectionIdx = PORTFOLIO_SECTIONS.findIndex((s) => s.key === activeSection);
  const prevSection = activeSectionIdx > 0 ? PORTFOLIO_SECTIONS[activeSectionIdx - 1] : null;
  const nextSection =
    activeSectionIdx < PORTFOLIO_SECTIONS.length - 1
      ? PORTFOLIO_SECTIONS[activeSectionIdx + 1]
      : null;

  const availableLocales = useMemo(() => {
    const set = new Set<string>(['fr', 'en', locale]);
    for (const p of cloudProfiles) set.add(p.id);
    return Array.from(set);
  }, [cloudProfiles, locale]);

  return (
    <div className="min-h-screen w-full bg-[#f6f5f3] text-neutral-900 font-sans flex flex-col pb-16">
      <PixelatedHeader />

      {/* Top Bar (3-Zone Contract: Brand — 4 concise Nav Links — 1 Primary Action) */}
      <header className="mx-auto max-w-screen-2xl w-full px-6 pt-4 pb-3 flex flex-wrap items-center justify-between gap-8 border-b border-neutral-200/70">
        <button
          type="button"
          onClick={() => setActiveTab('editor')}
          className="text-base font-semibold tracking-tight text-neutral-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Portfolio Admin
        </button>

        <nav className="flex items-center gap-6 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'editor', label: 'Éditeur' },
              { id: 'preview', label: 'Aperçu' },
              { id: 'json', label: 'JSON' },
              { id: 'revisions', label: 'Versions' },
            ] as Array<{ id: WorkspaceTab; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-neutral-900 text-neutral-900'
                    : 'border-transparent text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={handleSaveCloud}
              disabled={savingCloud}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingCloud ? 'Enregistrement...' : 'Sauvegarder'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Connexion Google
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl w-full px-6 pt-6 space-y-6">
        {/* Workspace Hero & Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-900 text-balance">
              Configuration dynamique du portfolio
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
              <span className="font-mono text-neutral-700">{locale}.json</span>
              <span aria-hidden="true">·</span>
              <span>{content.about.name}</span>
              <span aria-hidden="true">·</span>
              <span>
                {user
                  ? isDirty
                    ? 'Modifications locales non synchronisées'
                    : 'Synchronisé avec Firestore'
                  : 'Sauvegarde locale active'}
              </span>
              <span aria-hidden="true">·</span>
              <a
                href={`/${locale === 'en' ? 'en' : 'fr'}`}
                className="inline-flex items-center gap-1 text-io-blue hover:underline"
              >
                Voir le site
                <ExternalLink className="w-3 h-3" />
              </a>
              <span aria-hidden="true">·</span>
              <span className="text-neutral-700">{user?.email || authorizedEmail}</span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 text-neutral-500 hover:text-io-red underline ml-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                Déconnexion
              </button>
            </div>
          </div>

          {/* Workspace Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-xl">
              {availableLocales.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => handleSwitchLocale(loc)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-lg transition-colors cursor-pointer uppercase ${
                    locale === loc
                      ? 'bg-neutral-900 text-white'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {loc}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowNewLocaleInput((v) => !v)}
                className="p-1 text-neutral-500 hover:text-neutral-900 rounded-lg cursor-pointer"
                title="Ajouter une langue / variante"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {showNewLocaleInput && (
              <form onSubmit={handleCreateLocale} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newLocaleCode}
                  onChange={(e) => setNewLocaleCode(e.target.value)}
                  placeholder="es"
                  maxLength={16}
                  className="w-16 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-neutral-300 bg-white outline-none focus:border-io-blue"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-io-blue text-white cursor-pointer"
                >
                  OK
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Importer
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedQuick ? (
                <Check className="w-3.5 h-3.5 text-io-green" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedQuick ? 'Copié' : 'Copier JSON'}
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Télécharger {locale}.json
            </button>

            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-medium text-neutral-500 hover:text-io-red transition-colors cursor-pointer whitespace-nowrap"
              title="Rétablir le modèle initial"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Réinitialiser
            </button>
          </div>
        </div>

        {/* Cloud sync reconnect banner if session cookie exists but Firebase client auth needs refresh */}
        {authReady && !user && (
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-2xs px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm text-neutral-700">
              <Cloud className="w-4 h-4 text-io-blue shrink-0" />
              <span>
                Session serveur active ({authorizedEmail}). Reconnectez Google pour synchroniser avec Firestore et accéder à l’historique cloud.
              </span>
            </div>
            <button
              type="button"
              onClick={handleSignIn}
              className="text-xs font-semibold text-io-blue hover:underline cursor-pointer whitespace-nowrap"
            >
              Reconnecter Google →
            </button>
          </div>
        )}

        {/* Inline Toast Banner */}
        {toast && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 ${
              toast.kind === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-io-red'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-0.5 hover:opacity-70 cursor-pointer"
              aria-label="Fermer la notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Workspace View */}
        {activeTab === 'editor' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sidebar Navigation */}
            <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-6">
              <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 space-y-4">
                <div className="relative">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filtrer une clé ou un texte..."
                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-900 outline-none focus:bg-white focus:border-io-blue focus:ring-2 focus:ring-blue-100"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                      aria-label="Effacer la recherche"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <nav className="space-y-1">
                  {PORTFOLIO_SECTIONS.map((sec, idx) => {
                    const active = !searchQuery && activeSection === sec.key;
                    const count = countSectionFields(content, sec.key);
                    const modified = isSectionModified(content, sec.key, locale);
                    return (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setActiveSection(sec.key);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-neutral-900 text-white'
                            : 'text-neutral-700 hover:bg-neutral-100/80'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[11px] font-mono tabular-nums text-neutral-400">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="text-sm font-medium truncate">{sec.label}</span>
                        </span>

                        <span
                          className={`text-[11px] font-mono tabular-nums shrink-0 ${
                            active
                              ? 'text-neutral-300'
                              : modified
                                ? 'text-io-blue font-semibold'
                                : 'text-neutral-400'
                          }`}
                        >
                          {modified ? `${count} · édité` : count}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* Section Form Content */}
            <div className="lg:col-span-9 space-y-4">
              {loadingCloud ? (
                <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-10 text-center text-sm text-neutral-500">
                  Chargement de votre configuration depuis Firestore...
                </div>
              ) : (
                <SectionEditor
                  content={content}
                  locale={locale}
                  activeSection={activeSection}
                  searchQuery={searchQuery}
                  isSignedIn={Boolean(user)}
                  onSignIn={handleSignIn}
                  onToast={showToast}
                  onChangeContent={(updater) => setContent((prev) => updater(prev))}
                  onSelectSection={(sec) => {
                    setSearchQuery('');
                    setActiveSection(sec);
                  }}
                />
              )}

              {/* Sequential section pagination */}
              {!searchQuery && (
                <div className="flex items-center justify-between pt-2">
                  {prevSection ? (
                    <button
                      type="button"
                      onClick={() => setActiveSection(prevSection.key)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      {prevSection.label}
                    </button>
                  ) : (
                    <div />
                  )}

                  {nextSection ? (
                    <button
                      type="button"
                      onClick={() => setActiveSection(nextSection.key)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
                    >
                      {nextSection.label}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('preview')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      Voir l’aperçu complet
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'preview' && (
          <PortfolioPreview
            content={content}
            onEditSection={(sec) => {
              setActiveSection(sec);
              setSearchQuery('');
              setActiveTab('editor');
            }}
          />
        )}

        {activeTab === 'json' && (
          <JsonPanel
            content={content}
            locale={locale}
            onApplyJson={(next) => setContent(next)}
            onDownloadJson={handleDownloadJson}
          />
        )}

        {activeTab === 'revisions' && (
          <RevisionsPanel
            isSignedIn={Boolean(user)}
            loading={loadingCloud}
            revisions={revisions}
            currentContent={content}
            onSignIn={handleSignIn}
            onCreateSnapshot={handleCreateSnapshot}
            onRestoreRevision={handleRestoreRevision}
            onDeleteRevision={handleDeleteRevision}
          />
        )}
      </main>
    </div>
  );
};
