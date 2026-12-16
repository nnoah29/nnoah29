import { getFirestoreDocument, listFirestoreCollection } from './firestoreRest';

export type SiteAssetKind = 'cv' | 'photo';

export interface SiteAssetMeta {
  kind: SiteAssetKind;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  chunkCount: number;
  updatedAt: string;
}

export interface SiteAssetsStatus {
  cv: SiteAssetMeta | null;
  photo: SiteAssetMeta | null;
}

export const CHUNK_BASE64_LENGTH = 400_000;
export const MAX_ASSET_BYTES = 5 * 1024 * 1024; // 5 MiB

export function splitBase64Chunks(base64: string, chunkSize = CHUNK_BASE64_LENGTH): string[] {
  if (!base64) return [];
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += chunkSize) {
    chunks.push(base64.slice(i, i + chunkSize));
  }
  return chunks;
}

export function decodeAssetMeta(raw: Record<string, unknown> | null): SiteAssetMeta | null {
  if (!raw) return null;
  const kind = raw.kind === 'cv' || raw.kind === 'photo' ? raw.kind : null;
  if (!kind) return null;
  const fileName = typeof raw.fileName === 'string' && raw.fileName ? raw.fileName : kind;
  const contentType =
    typeof raw.contentType === 'string' && raw.contentType
      ? raw.contentType
      : kind === 'cv'
        ? 'application/pdf'
        : 'image/webp';
  const sizeBytes = typeof raw.sizeBytes === 'number' ? raw.sizeBytes : 0;
  const chunkCount = typeof raw.chunkCount === 'number' ? raw.chunkCount : 0;
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : '';
  if (chunkCount <= 0 || !updatedAt) return null;
  return { kind, fileName, contentType, sizeBytes, chunkCount, updatedAt };
}

export function assembleAssetBuffer(
  meta: SiteAssetMeta,
  chunkDocs: Array<Record<string, unknown>>
): Buffer | null {
  const byIndex = new Map<number, string>();
  for (const row of chunkDocs) {
    const index = typeof row.index === 'number' ? row.index : Number(row.id);
    const data = typeof row.data === 'string' ? row.data : '';
    if (Number.isInteger(index) && index >= 0 && data) {
      byIndex.set(index, data);
    }
  }

  const parts: string[] = [];
  for (let i = 0; i < meta.chunkCount; i++) {
    const part = byIndex.get(i);
    if (part === undefined) return null;
    parts.push(part);
  }

  return Buffer.from(parts.join(''), 'base64');
}

export async function getSiteAssetStatus(
  kind: SiteAssetKind,
  revalidateSeconds?: number
): Promise<SiteAssetMeta | null> {
  const { doc } = await getFirestoreDocument(`site_assets/${kind}`, revalidateSeconds);
  return decodeAssetMeta(doc);
}

export async function getSiteAssetsStatus(revalidateSeconds?: number): Promise<SiteAssetsStatus> {
  const [cv, photo] = await Promise.all([
    getSiteAssetStatus('cv', revalidateSeconds),
    getSiteAssetStatus('photo', revalidateSeconds),
  ]);
  return { cv, photo };
}

export async function loadSiteAssetBinary(
  kind: SiteAssetKind
): Promise<{ meta: SiteAssetMeta; buffer: Buffer } | null> {
  const meta = await getSiteAssetStatus(kind);
  if (!meta) return null;

  const { rows, ok } = await listFirestoreCollection(`site_assets/${kind}/chunks`);
  if (!ok) return null;

  const buffer = assembleAssetBuffer(meta, rows);
  if (!buffer) return null;

  return { meta, buffer };
}
