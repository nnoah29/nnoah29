import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { loadSiteAssetBinary, type SiteAssetKind } from '@/lib/backend/firestoreAssets';

const FALLBACKS: Record<
  SiteAssetKind,
  { relPath: string; contentType: string; fileName: string }
> = {
  cv: {
    relPath: 'public/assets/cv_noah_toffa_fr.pdf',
    contentType: 'application/pdf',
    fileName: 'cv_noah_toffa.pdf',
  },
  photo: {
    relPath: 'public/assets/images/about/me_nb.webp',
    contentType: 'image/webp',
    fileName: 'me_nb.webp',
  },
};

function sanitizeHeaderFilename(name: string, fallback: string): string {
  const clean = name.replace(/["\\\r\n]/g, '').replace(/[^\x20-\x7E]/g, '_').trim();
  return clean || fallback;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ kind: string }> }
) {
  const { kind: rawKind } = await context.params;
  if (rawKind !== 'cv' && rawKind !== 'photo') {
    return NextResponse.json({ detail: 'Média introuvable' }, { status: 404 });
  }
  const kind: SiteAssetKind = rawKind;
  const fallback = FALLBACKS[kind];
  const hasVersion = new URL(req.url).searchParams.has('v');

  try {
    const asset = await loadSiteAssetBinary(kind);
    if (asset) {
      const safeName = sanitizeHeaderFilename(asset.meta.fileName, fallback.fileName);
      return new Response(new Uint8Array(asset.buffer), {
        status: 200,
        headers: {
          'Content-Type': asset.meta.contentType,
          'Content-Disposition': `inline; filename="${safeName}"`,
          'Content-Length': String(asset.buffer.byteLength),
          'Cache-Control': hasVersion
            ? 'public, max-age=31536000, immutable'
            : 'public, s-maxage=300, stale-while-revalidate=86400',
        },
      });
    }
  } catch (error) {
    console.error(`Error loading ${kind} from Firestore:`, error);
  }

  try {
    const diskPath = path.join(process.cwd(), fallback.relPath);
    const bytes = await fs.readFile(diskPath);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': fallback.contentType,
        'Content-Disposition': `inline; filename="${fallback.fileName}"`,
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
      },
    });
  } catch {
    return NextResponse.json({ detail: 'Fichier par défaut introuvable' }, { status: 404 });
  }
}
