'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Copy, Download, FileJson, Upload } from 'lucide-react';
import { sanitizePortfolioContent, validatePortfolioJson } from '@/lib/admin/defaultPortfolio';
import type { PortfolioContent } from '@/types/admin-portfolio';

interface JsonPanelProps {
  content: PortfolioContent;
  locale: string;
  onApplyJson: (nextContent: PortfolioContent) => void;
  onDownloadJson: () => void;
}

export const JsonPanel: React.FC<JsonPanelProps> = ({
  content,
  locale,
  onApplyJson,
  onDownloadJson,
}) => {
  const [rawText, setRawText] = useState(() => JSON.stringify(content, null, 2));
  const [copied, setCopied] = useState(false);
  const [appliedMsg, setAppliedMsg] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [schemaErrors, setSchemaErrors] = useState<string[]>([]);

  useEffect(() => {
    setRawText(JSON.stringify(content, null, 2));
    setParseError(null);
    setSchemaErrors([]);
  }, [content]);

  const handleTextChange = (next: string) => {
    setRawText(next);
    setAppliedMsg(null);
    try {
      const parsed = JSON.parse(next);
      setParseError(null);
      const validation = validatePortfolioJson(parsed);
      setSchemaErrors(validation.errors);
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'JSON invalide');
      setSchemaErrors([]);
    }
  };

  const handleApply = () => {
    try {
      const parsed = JSON.parse(rawText);
      const validation = validatePortfolioJson(parsed);
      if (!validation.valid) {
        setSchemaErrors(validation.errors);
        return;
      }
      const clean = sanitizePortfolioContent(parsed);
      onApplyJson(clean);
      setAppliedMsg('Modifications JSON appliquées à l’éditeur.');
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'JSON invalide');
    }
  };

  const handleFormat = () => {
    try {
      const parsed = JSON.parse(rawText);
      setRawText(JSON.stringify(parsed, null, 2));
      setParseError(null);
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Impossible de formater : JSON invalide');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback not needed in HTTPS context
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleTextChange(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const lineCount = rawText.split('\n').length;
  const byteSize = new Blob([rawText]).size;
  const hasUnsyncedChanges = rawText !== JSON.stringify(content, null, 2);

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FileJson className="w-4 h-4 text-io-blue" />
            <h2 className="text-base font-semibold text-neutral-900">
              Source JSON ({locale}.json)
            </h2>
          </div>
          <p className="text-xs font-mono tabular-nums text-neutral-400 mt-0.5">
            {lineCount} lignes · {(byteSize / 1024).toFixed(1)} Ko
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            Importer .json
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={handleFormat}
            className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Formater
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-io-green" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copié' : 'Copier'}
          </button>

          <button
            type="button"
            onClick={onDownloadJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Télécharger {locale}.json
          </button>
        </div>
      </div>

      {(parseError || schemaErrors.length > 0) && (
        <div className="px-6 py-3 bg-red-50 border-b border-red-200 text-xs text-io-red space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {parseError ? `Erreur de syntaxe JSON : ${parseError}` : 'Erreurs de schéma détectées :'}
          </div>
          {schemaErrors.slice(0, 5).map((err, i) => (
            <p key={i} className="pl-5 font-mono">
              {err}
            </p>
          ))}
          {schemaErrors.length > 5 && (
            <p className="pl-5 text-neutral-600">
              +{schemaErrors.length - 5} autres erreurs...
            </p>
          )}
        </div>
      )}

      {appliedMsg && (
        <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-1.5">
          <Check className="w-4 h-4 shrink-0" />
          {appliedMsg}
        </div>
      )}

      <div className="p-4 sm:p-6 bg-neutral-950">
        <textarea
          value={rawText}
          onChange={(e) => handleTextChange(e.target.value)}
          spellCheck={false}
          rows={26}
          className="w-full bg-transparent text-neutral-100 font-mono text-xs sm:text-[13px] leading-relaxed outline-none resize-y"
        />
      </div>

      {hasUnsyncedChanges && (
        <div className="px-6 py-3.5 border-t border-neutral-200 bg-neutral-50 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-neutral-600">
            Le JSON brut a été modifié localement. Appliquez pour synchroniser l’éditeur visuel.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRawText(JSON.stringify(content, null, 2));
                setParseError(null);
                setSchemaErrors([]);
              }}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={Boolean(parseError) || schemaErrors.length > 0}
              onClick={handleApply}
              className="px-4 py-1.5 rounded-lg bg-io-blue text-white text-xs font-medium hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Appliquer à l’éditeur
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
