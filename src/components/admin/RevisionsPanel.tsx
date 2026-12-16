'use client';

import React, { useMemo, useState } from 'react';
import { Clock, GitCompare, LogIn, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { PortfolioContent, PortfolioRevisionRecord } from '@/types/admin-portfolio';

interface RevisionsPanelProps {
  isSignedIn: boolean;
  loading: boolean;
  revisions: PortfolioRevisionRecord[];
  currentContent: PortfolioContent;
  onSignIn: () => void;
  onCreateSnapshot: (note: string) => Promise<void>;
  onRestoreRevision: (rev: PortfolioRevisionRecord) => void;
  onDeleteRevision: (revisionId: string) => Promise<void>;
}

function flattenKeys(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value as Record<string, unknown>, path));
    } else {
      result[path] = String(value ?? '');
    }
  }
  return result;
}

export const RevisionsPanel: React.FC<RevisionsPanelProps> = ({
  isSignedIn,
  loading,
  revisions,
  currentContent,
  onSignIn,
  onCreateSnapshot,
  onRestoreRevision,
  onDeleteRevision,
}) => {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [comparedRevId, setComparedRevId] = useState<string | null>(null);

  const comparedRevision = useMemo(
    () => revisions.find((r) => r.id === comparedRevId) || null,
    [revisions, comparedRevId]
  );

  const diffs = useMemo(() => {
    if (!comparedRevision) return [];
    const currentFlat = flattenKeys(currentContent as unknown as Record<string, unknown>);
    const revFlat = flattenKeys(comparedRevision.content as unknown as Record<string, unknown>);
    const changes: Array<{ path: string; snapshotVal: string; currentVal: string }> = [];
    for (const path of Object.keys(currentFlat)) {
      if (currentFlat[path] !== revFlat[path]) {
        changes.push({
          path,
          snapshotVal: revFlat[path] ?? '',
          currentVal: currentFlat[path] ?? '',
        });
      }
    }
    return changes;
  }, [comparedRevision, currentContent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateSnapshot(note.trim() || 'Instantané manuel');
      setNote('');
    } finally {
      setSaving(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-8 text-center max-w-2xl mx-auto">
        <Clock className="w-8 h-8 text-neutral-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-neutral-900">
          Historique des versions cloud (Firestore)
        </h2>
        <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
          Connectez-vous avec votre compte Google pour archiver des instantanés nommés de votre configuration JSON, comparer les changements clé par clé et restaurer une version antérieure depuis n’importe quel appareil.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Se connecter avec Google
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Create snapshot form */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
        <h2 className="text-base font-semibold text-neutral-900">
          Créer un instantané de version
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Enregistre une copie immuable de la configuration actuelle dans Firestore.
        </p>
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={note}
            maxLength={240}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex. : Refonte accroche Hero & mise à jour coordonnées"
            className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50/40 px-4 py-2.5 text-sm outline-none focus:bg-white focus:border-io-blue focus:ring-2 focus:ring-blue-100"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Archivage...' : 'Archiver la version'}
          </button>
        </form>
      </div>

      {/* Revisions table */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
          <h3 className="text-base font-semibold text-neutral-900">
            Instantanés enregistrés
          </h3>
          <span className="text-xs font-mono tabular-nums text-neutral-400">
            {revisions.length} version{revisions.length > 1 ? 's' : ''}
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            Chargement de l’historique...
          </div>
        ) : revisions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-neutral-700">
              Aucun instantané archivé pour ce profil.
            </p>
            <p className="text-xs text-neutral-400 mt-1">
              Créez votre premier instantané ci-dessus avant de publier des modifications majeures.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {revisions.map((rev) => {
              const dateLabel = rev.createdAt
                ? new Date(rev.createdAt).toLocaleString('fr-FR', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })
                : 'À l’instant';
              const isComparing = comparedRevId === rev.id;

              return (
                <div
                  key={rev.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-neutral-50/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-900 truncate">{rev.note}</p>
                    <p className="text-xs font-mono tabular-nums text-neutral-400 mt-0.5">
                      {dateLabel} · locale {rev.locale}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setComparedRevId(isComparing ? null : rev.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        isComparing
                          ? 'border-io-blue bg-blue-50 text-io-blue'
                          : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      {isComparing ? 'Fermer diff' : 'Comparer'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRestoreRevision(rev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restaurer
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteRevision(rev.id)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-io-red hover:bg-red-50 transition-colors cursor-pointer"
                      title="Supprimer cet instantané"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Diff Inspector */}
      {comparedRevision && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900">
                Comparaison : « {comparedRevision.note} » vs brouillon actuel
              </h3>
              <p className="text-xs font-mono tabular-nums text-neutral-400 mt-0.5">
                {diffs.length} clé{diffs.length > 1 ? 's' : ''} modifiée{diffs.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>
          {diffs.length === 0 ? (
            <div className="p-6 text-sm text-neutral-500">
              Aucune différence entre cet instantané et le brouillon actuel.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                  <tr>
                    <th className="px-4 py-2.5 font-mono">Clé JSON</th>
                    <th className="px-4 py-2.5">Instantané</th>
                    <th className="px-4 py-2.5">Brouillon actuel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {diffs.map((d) => (
                    <tr key={d.path} className="align-top">
                      <td className="px-4 py-3 font-mono text-neutral-700 whitespace-nowrap">
                        {d.path}
                      </td>
                      <td className="px-4 py-3 text-neutral-500 max-w-xs break-words">
                        {d.snapshotVal}
                      </td>
                      <td className="px-4 py-3 text-neutral-900 font-medium max-w-xs break-words">
                        {d.currentVal}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
