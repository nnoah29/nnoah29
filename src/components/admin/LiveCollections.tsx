'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  LogIn,
  MessageSquareQuote,
  Newspaper,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  fetchAdminSiteAssetsStatus,
  resetSiteAsset,
  uploadSiteAsset,
} from '@/lib/admin/firestoreAssetsClient';
import type { SiteAssetKind, SiteAssetsStatus } from '@/lib/backend/firestoreAssets';
import {
  createLiveLinkedInPost,
  createLiveTestimonial,
  deleteLiveLinkedInPost,
  deleteLiveTestimonial,
  listLiveLinkedInPosts,
  listLiveTestimonials,
  reorderLiveCollection,
} from '@/lib/admin/firestoreLiveService';
import type { LinkedInPostRow, TestimonialRow } from '@/lib/backend/stores';

export interface LiveSectionProps {
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
  onToast: (kind: 'success' | 'error', message: string) => void;
}

function isPermissionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return msg.includes('permission') || msg.includes('insufficient');
}

const LiveSectionShell: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  isSignedIn: boolean;
  loading: boolean;
  permissionDenied: boolean;
  onSignIn: () => Promise<void>;
  onRefresh: () => void;
  children: React.ReactNode;
}> = ({
  title,
  subtitle,
  icon,
  isSignedIn,
  loading,
  permissionDenied,
  onSignIn,
  onRefresh,
  children,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6 sm:p-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-neutral-100">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div>
            <h3 className="text-base font-semibold tracking-tight text-neutral-900">{title}</h3>
            <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>
          </div>
        </div>
        {isSignedIn && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        )}
      </div>

      {!isSignedIn ? (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-neutral-600">
            <Cloud className="w-4 h-4 text-io-blue shrink-0" />
            <span>Connectez Google pour gérer et publier ces éléments dans Firestore.</span>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 cursor-pointer shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            Reconnecter Google
          </button>
        </div>
      ) : permissionDenied ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2 text-xs text-amber-900">
          <p className="font-semibold">Règles Firestore requises</p>
          <p>
            Publiez <code>docs/firestore.rules</code> dans{' '}
            <strong>Firebase Console → Firestore Database → Règles</strong> puis cliquez sur
            Actualiser.
          </p>
        </div>
      ) : loading ? (
        <div className="py-8 text-center text-xs text-neutral-500">Chargement depuis Firestore...</div>
      ) : (
        children
      )}
    </div>
  );
};

const ItemOrderActions: React.FC<{
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}> = ({ index, total, onMove, onDelete }) => (
  <div className="flex items-center gap-1 shrink-0">
    <button
      type="button"
      onClick={() => onMove(-1)}
      disabled={index === 0}
      aria-label="Monter"
      className="p-1.5 rounded-lg border border-neutral-200 text-neutral-600 disabled:opacity-30 cursor-pointer"
    >
      <ArrowUp className="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onClick={() => onMove(1)}
      disabled={index === total - 1}
      aria-label="Descendre"
      className="p-1.5 rounded-lg border border-neutral-200 text-neutral-600 disabled:opacity-30 cursor-pointer"
    >
      <ArrowDown className="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onClick={onDelete}
      aria-label="Supprimer"
      className="p-1.5 rounded-lg border border-neutral-200 text-io-red hover:bg-red-50 cursor-pointer"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  </div>
);

export const LivePostsSection: React.FC<LiveSectionProps> = ({
  isSignedIn,
  onSignIn,
  onToast,
}) => {
  const [posts, setPosts] = useState<LinkedInPostRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [postUrl, setPostUrl] = useState('');
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState('');
  const [postDate, setPostDate] = useState('');
  const [previewing, setPreviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadPosts = useCallback(async () => {
    if (!isSignedIn) return;
    setLoading(true);
    setPermissionDenied(false);
    try {
      setPosts(await listLiveLinkedInPosts());
    } catch (err) {
      if (isPermissionError(err)) {
        setPermissionDenied(true);
      } else {
        onToast('error', err instanceof Error ? err.message : 'Erreur Firestore.');
      }
    } finally {
      setLoading(false);
    }
  }, [isSignedIn, onToast]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handlePreview = async () => {
    if (!postUrl.trim()) return;
    setPreviewing(true);
    try {
      const res = await fetch('/api/admin/posts/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: postUrl.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        text?: string;
        created_at?: string;
        image_url?: string | null;
        detail?: string;
      };
      if (!res.ok) throw new Error(data.detail || `Erreur HTTP ${res.status}`);
      setPostText(data.text || '');
      setPostDate(data.created_at || '');
      setPostImage(data.image_url || '');
      onToast('success', 'Aperçu LinkedIn récupéré.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Prévisualisation impossible.');
    } finally {
      setPreviewing(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createLiveLinkedInPost({
        url: postUrl.trim(),
        text: postText.trim(),
        image_url: postImage.trim() || null,
        created_at: postDate.trim(),
      });
      setPostUrl('');
      setPostText('');
      setPostImage('');
      setPostDate('');
      onToast('success', 'Publication LinkedIn ajoutée sur le site.');
      await loadPosts();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Publication impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= posts.length) return;
    const next = [...posts];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    try {
      await reorderLiveCollection(
        'linkedin_posts',
        next.map((p) => p.id)
      );
      await loadPosts();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Réordonnancement impossible.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLiveLinkedInPost(id);
      onToast('success', 'Post LinkedIn supprimé.');
      await loadPosts();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Suppression impossible.');
    }
  };

  return (
    <LiveSectionShell
      title={`Publications LinkedIn (${posts.length})`}
      subtitle="Collez le lien d’un post LinkedIn (··· → Copier le lien) puis cliquez sur Lire. Les 3 premiers posts apparaissent sur l’accueil."
      icon={<Newspaper className="w-4 h-4" />}
      isSignedIn={isSignedIn}
      loading={loading}
      permissionDenied={permissionDenied}
      onSignIn={onSignIn}
      onRefresh={loadPosts}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleCreate} className="xl:col-span-5 space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-700">Lien du post LinkedIn</label>
            <div className="flex gap-2">
              <input
                type="url"
                required
                value={postUrl}
                onChange={(e) => setPostUrl(e.target.value)}
                placeholder="https://www.linkedin.com/posts/..."
                className="flex-1 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
              />
              <button
                type="button"
                onClick={handlePreview}
                disabled={previewing || !postUrl.trim()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                {previewing ? '...' : 'Lire'}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-700">Texte</label>
            <textarea
              required
              rows={4}
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              placeholder="Texte affiché dans la section Blog..."
              className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-700">Image (URL)</label>
              <input
                type="url"
                value={postImage}
                onChange={(e) => setPostImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-700">Date ISO (optionnel)</label>
              <input
                type="text"
                value={postDate}
                onChange={(e) => setPostDate(e.target.value)}
                placeholder="2026-12-01T10:00:00Z"
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {submitting ? 'Publication...' : 'Publier ce post'}
          </button>
        </form>

        <div className="xl:col-span-7 space-y-2.5">
          {posts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-200 p-6 text-center text-xs text-neutral-500">
              Aucun post LinkedIn publié pour le moment.
            </div>
          ) : (
            posts.map((post, idx) => (
              <div
                key={post.id}
                className="rounded-xl border border-neutral-200 bg-neutral-50/40 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-400">
                    <span>#{idx + 1}</span>
                    <span>·</span>
                    <span>{post.created_at?.slice(0, 10)}</span>
                    {idx < 3 && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-sans text-[10px] font-medium">
                        Visible
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-800 line-clamp-3">{post.text}</p>
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-io-blue hover:underline truncate block"
                  >
                    {post.url}
                  </a>
                </div>
                <ItemOrderActions
                  index={idx}
                  total={posts.length}
                  onMove={(dir) => handleMove(idx, dir)}
                  onDelete={() => handleDelete(post.id)}
                />
              </div>
            ))
          )}
        </div>
      </div>
    </LiveSectionShell>
  );
};

export const LiveTestimonialsSection: React.FC<LiveSectionProps> = ({
  isSignedIn,
  onSignIn,
  onToast,
}) => {
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [quote, setQuote] = useState('');
  const [quoteEn, setQuoteEn] = useState('');
  const [author, setAuthor] = useState('');
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [image, setImage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTestimonials = useCallback(async () => {
    if (!isSignedIn) return;
    setLoading(true);
    setPermissionDenied(false);
    try {
      setTestimonials(await listLiveTestimonials());
    } catch (err) {
      if (isPermissionError(err)) {
        setPermissionDenied(true);
      } else {
        onToast('error', err instanceof Error ? err.message : 'Erreur Firestore.');
      }
    } finally {
      setLoading(false);
    }
  }, [isSignedIn, onToast]);

  useEffect(() => {
    loadTestimonials();
  }, [loadTestimonials]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createLiveTestimonial({
        quote: quote.trim(),
        quote_en: quoteEn.trim() || null,
        author: author.trim(),
        role: role.trim(),
        company: company.trim(),
        image_url: image.trim() || null,
      });
      setQuote('');
      setQuoteEn('');
      setAuthor('');
      setRole('');
      setCompany('');
      setImage('');
      onToast('success', 'Témoignage publié sur le site.');
      await loadTestimonials();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Ajout impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= testimonials.length) return;
    const next = [...testimonials];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    try {
      await reorderLiveCollection(
        'testimonials',
        next.map((t) => t.id)
      );
      await loadTestimonials();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Réordonnancement impossible.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLiveTestimonial(id);
      onToast('success', 'Témoignage supprimé.');
      await loadTestimonials();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Suppression impossible.');
    }
  };

  return (
    <LiveSectionShell
      title={`Témoignages clients (${testimonials.length})`}
      subtitle="Ajoutez, ordonnez ou supprimez les avis affichés dans « Ce qu’ils disent »."
      icon={<MessageSquareQuote className="w-4 h-4" />}
      isSignedIn={isSignedIn}
      loading={loading}
      permissionDenied={permissionDenied}
      onSignIn={onSignIn}
      onRefresh={loadTestimonials}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleCreate} className="xl:col-span-5 space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-700">Citation (FR)</label>
            <textarea
              required
              rows={3}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-700">Citation (EN, optionnel)</label>
            <textarea
              rows={2}
              value={quoteEn}
              onChange={(e) => setQuoteEn(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-700">Auteur</label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-700">Poste</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-700">Entreprise</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-700">Photo (URL)</label>
              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/40 text-xs outline-none focus:bg-white focus:border-io-blue"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {submitting ? 'Enregistrement...' : 'Ajouter ce témoignage'}
          </button>
        </form>

        <div className="xl:col-span-7 space-y-2.5">
          {testimonials.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-200 p-6 text-center text-xs text-neutral-500">
              Aucun témoignage publié pour le moment.
            </div>
          ) : (
            testimonials.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-xl border border-neutral-200 bg-neutral-50/40 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-semibold text-neutral-900">
                    #{idx + 1} · {item.author}{' '}
                    <span className="font-normal text-neutral-500">
                      {[item.role, item.company].filter(Boolean).join(' / ')}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-700">« {item.quote} »</p>
                  {item.quote_en && (
                    <p className="text-[11px] text-neutral-500 italic">EN: « {item.quote_en} »</p>
                  )}
                </div>
                <ItemOrderActions
                  index={idx}
                  total={testimonials.length}
                  onMove={(dir) => handleMove(idx, dir)}
                  onDelete={() => handleDelete(item.id)}
                />
              </div>
            ))
          )}
        </div>
      </div>
    </LiveSectionShell>
  );
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export const LiveHeroAssetsSection: React.FC<LiveSectionProps> = ({
  isSignedIn,
  onSignIn,
  onToast,
}) => {
  const [assets, setAssets] = useState<SiteAssetsStatus>({ cv: null, photo: null });
  const [loading, setLoading] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [busyKind, setBusyKind] = useState<SiteAssetKind | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cvInputRef = useRef<HTMLInputElement | null>(null);

  const loadAssets = useCallback(async () => {
    if (!isSignedIn) return;
    setLoading(true);
    setPermissionDenied(false);
    try {
      setAssets(await fetchAdminSiteAssetsStatus());
    } catch (err) {
      if (isPermissionError(err)) {
        setPermissionDenied(true);
      } else {
        onToast('error', err instanceof Error ? err.message : 'Erreur Firestore.');
      }
    } finally {
      setLoading(false);
    }
  }, [isSignedIn, onToast]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const handleFileSelected = async (
    kind: SiteAssetKind,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusyKind(kind);
    try {
      const meta = await uploadSiteAsset(kind, file);
      setAssets((prev) => ({ ...prev, [kind]: meta }));
      onToast(
        'success',
        kind === 'cv'
          ? `CV « ${meta.fileName} » mis en ligne sur le site.`
          : `Photo « ${meta.fileName} » mise à jour sur le site.`
      );
    } catch (err) {
      if (isPermissionError(err)) {
        setPermissionDenied(true);
      } else {
        onToast('error', err instanceof Error ? err.message : 'Envoi impossible.');
      }
    } finally {
      setBusyKind(null);
    }
  };

  const handleReset = async (kind: SiteAssetKind) => {
    setBusyKind(kind);
    try {
      await resetSiteAsset(kind);
      setAssets((prev) => ({ ...prev, [kind]: null }));
      onToast(
        'success',
        kind === 'cv'
          ? 'CV par défaut rétabli.'
          : 'Photo par défaut rétablie.'
      );
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Réinitialisation impossible.');
    } finally {
      setBusyKind(null);
    }
  };

  const activePhotoSrc = assets.photo
    ? `/api/media/photo?v=${encodeURIComponent(assets.photo.updatedAt)}`
    : '/assets/images/about/me_nb.webp';

  const activeCvHref = assets.cv
    ? `/api/media/cv?v=${encodeURIComponent(assets.cv.updatedAt)}`
    : '/assets/cv_noah_toffa_fr.pdf';

  return (
    <LiveSectionShell
      title="Médias du Hero (Photo & CV)"
      subtitle="Remplacez votre photo de profil et votre CV PDF en direct sans redéployer le site."
      icon={<ImageIcon className="w-4 h-4" />}
      isSignedIn={isSignedIn}
      loading={loading}
      permissionDenied={permissionDenied}
      onSignIn={onSignIn}
      onRefresh={loadAssets}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Photo card */}
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-4 flex items-center gap-4">
          <img
            src={activePhotoSrc}
            alt="Aperçu profil"
            className="w-16 h-20 object-cover rounded-xl border border-neutral-200 shrink-0 bg-neutral-100"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-neutral-900">Photo de profil</p>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                    assets.photo
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-neutral-200/70 text-neutral-600'
                  }`}
                >
                  {assets.photo ? 'Personnalisée' : 'Par défaut'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                {assets.photo
                  ? `${assets.photo.fileName} · ${formatBytes(assets.photo.sizeBytes)}`
                  : 'me_nb.webp'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={busyKind !== null}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-[11px] font-medium hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                {busyKind === 'photo' ? 'Envoi...' : 'Changer la photo'}
              </button>
              {assets.photo && (
                <button
                  type="button"
                  onClick={() => handleReset('photo')}
                  disabled={busyKind !== null}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-[11px] font-medium text-neutral-600 hover:text-io-red disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Rétablir
                </button>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/webp,image/jpeg,image/png,image/avif"
                onChange={(e) => handleFileSelected('photo', e)}
                className="hidden"
              />
            </div>
          </div>
        </div>

        {/* CV PDF card */}
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-4 flex items-center gap-4">
          <div className="w-16 h-20 rounded-xl border border-neutral-200 bg-white flex items-center justify-center shrink-0 text-neutral-700">
            <FileText className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-neutral-900">Curriculum Vitae (PDF)</p>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                    assets.cv
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-neutral-200/70 text-neutral-600'
                  }`}
                >
                  {assets.cv ? 'Personnalisé' : 'Par défaut'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                {assets.cv
                  ? `${assets.cv.fileName} · ${formatBytes(assets.cv.sizeBytes)}`
                  : 'cv_noah_toffa_fr.pdf'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => cvInputRef.current?.click()}
                disabled={busyKind !== null}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-[11px] font-medium hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                {busyKind === 'cv' ? 'Envoi...' : 'Importer un CV'}
              </button>
              <a
                href={activeCvHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-[11px] font-medium text-neutral-700 hover:bg-neutral-50"
              >
                <ExternalLink className="w-3 h-3" />
                Ouvrir
              </a>
              {assets.cv && (
                <button
                  type="button"
                  onClick={() => handleReset('cv')}
                  disabled={busyKind !== null}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-[11px] font-medium text-neutral-600 hover:text-io-red disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Rétablir
                </button>
              )}
              <input
                ref={cvInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => handleFileSelected('cv', e)}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </div>
    </LiveSectionShell>
  );
};
