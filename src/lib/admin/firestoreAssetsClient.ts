import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { revalidateSitePages } from './firestoreLiveService';
import {
  decodeAssetMeta,
  MAX_ASSET_BYTES,
  splitBase64Chunks,
  type SiteAssetKind,
  type SiteAssetMeta,
  type SiteAssetsStatus,
} from '@/lib/backend/firestoreAssets';

const ALLOWED_PHOTO_TYPES = new Set([
  'image/webp',
  'image/jpeg',
  'image/png',
  'image/avif',
]);

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const blockSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += blockSize) {
    const slice = bytes.subarray(i, Math.min(i + blockSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

async function optimizePhotoFile(
  file: File
): Promise<{ base64: string; contentType: string; fileName: string; sizeBytes: number }> {
  if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
    throw new Error('Format photo non supporté (utilisez JPG, PNG, WebP ou AVIF).');
  }

  // Keep small WebP/PNG/JPEG images verbatim if <= 450 KB
  if (file.size <= 450 * 1024) {
    const buffer = await file.arrayBuffer();
    return {
      base64: arrayBufferToBase64(buffer),
      contentType: file.type,
      fileName: file.name,
      sizeBytes: file.size,
    };
  }

  // Compress/resize larger photos smoothly in the browser into WebP
  const bitmap = await createImageBitmap(file);
  try {
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas indisponible dans ce navigateur.');
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.88)
    );
    if (!blob) throw new Error('Échec de la compression WebP.');

    const buffer = await blob.arrayBuffer();
    return {
      base64: arrayBufferToBase64(buffer),
      contentType: 'image/webp',
      fileName: file.name.replace(/\.[^.]+$/, '') + '.webp',
      sizeBytes: blob.size,
    };
  } finally {
    bitmap.close();
  }
}

async function prepareAssetPayload(kind: SiteAssetKind, file: File) {
  if (kind === 'cv') {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      throw new Error('Le CV doit être un fichier PDF (.pdf).');
    }
    if (file.size > MAX_ASSET_BYTES) {
      throw new Error('Le CV dépasse la limite autorisée de 5 Mo.');
    }
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const header = String.fromCharCode(...bytes.subarray(0, 4));
    if (header !== '%PDF') {
      throw new Error('Le fichier sélectionné n’est pas un document PDF valide.');
    }
    return {
      base64: arrayBufferToBase64(buffer),
      contentType: 'application/pdf',
      fileName: file.name,
      sizeBytes: file.size,
    };
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error('La photo brute dépasse 15 Mo.');
  }
  const optimized = await optimizePhotoFile(file);
  if (optimized.sizeBytes > MAX_ASSET_BYTES) {
    throw new Error('La photo optimisée dépasse la limite autorisée de 5 Mo.');
  }
  return optimized;
}

async function clearExistingChunks(kind: SiteAssetKind): Promise<void> {
  const chunksCol = collection(db, `site_assets/${kind}/chunks`);
  const existing = await getDocs(chunksCol);
  if (existing.empty) return;
  const batch = writeBatch(db);
  existing.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
}

export async function fetchAdminSiteAssetsStatus(): Promise<SiteAssetsStatus> {
  try {
    const [cvSnap, photoSnap] = await Promise.all([
      getDoc(doc(db, 'site_assets/cv')),
      getDoc(doc(db, 'site_assets/photo')),
    ]);
    return {
      cv: cvSnap.exists() ? decodeAssetMeta({ id: cvSnap.id, ...cvSnap.data() }) : null,
      photo: photoSnap.exists() ? decodeAssetMeta({ id: photoSnap.id, ...photoSnap.data() }) : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_assets');
  }
}

export async function uploadSiteAsset(
  kind: SiteAssetKind,
  file: File
): Promise<SiteAssetMeta> {
  const prepared = await prepareAssetPayload(kind, file);
  const chunks = splitBase64Chunks(prepared.base64);
  if (chunks.length === 0) {
    throw new Error('Le fichier est vide.');
  }

  const docPath = `site_assets/${kind}`;
  try {
    await clearExistingChunks(kind);

    const batch = writeBatch(db);
    chunks.forEach((data, index) => {
      batch.set(doc(db, `${docPath}/chunks/${index}`), { index, data });
    });

    const meta: SiteAssetMeta = {
      kind,
      fileName: prepared.fileName.slice(0, 180),
      contentType: prepared.contentType,
      sizeBytes: prepared.sizeBytes,
      chunkCount: chunks.length,
      updatedAt: new Date().toISOString(),
    };
    batch.set(doc(db, docPath), meta);

    await batch.commit();
    await revalidateSitePages();
    return meta;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function resetSiteAsset(kind: SiteAssetKind): Promise<void> {
  const docPath = `site_assets/${kind}`;
  try {
    await clearExistingChunks(kind);
    await deleteDoc(doc(db, docPath));
    await revalidateSitePages();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
