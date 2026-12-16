import firebaseConfig from '@/lib/admin/firebase-applet-config.json';

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string | number }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

interface FirestoreDocument {
  name: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

export function getFirestoreRestBase(): string {
  const projectId = firebaseConfig.projectId;
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(dbId)}/documents`;
}

export function decodeFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return val.doubleValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue.values ?? []).map((item) => decodeFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields ?? {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

export function decodeFirestoreDocument(doc: FirestoreDocument): Record<string, unknown> {
  const id = doc.name.split('/').pop() || '';
  const out: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

export async function getFirestoreDocument(
  docPath: string,
  revalidateSeconds?: number
): Promise<{ doc: Record<string, unknown> | null; ok: boolean }> {
  const baseUrl = getFirestoreRestBase();
  const encodedPath = docPath
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const url = new URL(`${baseUrl}/${encodedPath}`);
  if (firebaseConfig.apiKey) {
    url.searchParams.set('key', firebaseConfig.apiKey);
  }

  try {
    const fetchInit: RequestInit =
      typeof revalidateSeconds === 'number' && revalidateSeconds > 0
        ? { next: { revalidate: revalidateSeconds } }
        : { cache: 'no-store' };
    const res = await fetch(url.toString(), fetchInit);
    if (res.status === 404) {
      return { doc: null, ok: true };
    }
    if (!res.ok) {
      console.error(`Firestore REST ${docPath} returned ${res.status}`);
      return { doc: null, ok: false };
    }
    const payload = (await res.json()) as FirestoreDocument;
    return { doc: decodeFirestoreDocument(payload), ok: true };
  } catch (error) {
    console.error(`Firestore REST unreachable for ${docPath}:`, error);
    return { doc: null, ok: false };
  }
}

export async function listFirestoreCollection(
  collectionPath: string,
  revalidateSeconds?: number
): Promise<{ rows: Record<string, unknown>[]; ok: boolean }> {
  const baseUrl = getFirestoreRestBase();
  const encodedPath = collectionPath
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const url = new URL(`${baseUrl}/${encodedPath}`);
  url.searchParams.set('pageSize', '100');
  if (firebaseConfig.apiKey) {
    url.searchParams.set('key', firebaseConfig.apiKey);
  }

  try {
    const fetchInit: RequestInit =
      typeof revalidateSeconds === 'number' && revalidateSeconds > 0
        ? { next: { revalidate: revalidateSeconds } }
        : { cache: 'no-store' };
    const res = await fetch(url.toString(), fetchInit);
    if (res.status === 404) {
      return { rows: [], ok: true };
    }
    if (!res.ok) {
      console.error(`Firestore REST ${collectionPath} returned ${res.status}`);
      return { rows: [], ok: false };
    }
    const payload = (await res.json()) as { documents?: FirestoreDocument[] };
    const rows = (payload.documents ?? []).map(decodeFirestoreDocument);
    return { rows, ok: true };
  } catch (error) {
    console.error(`Firestore REST unreachable for ${collectionPath}:`, error);
    return { rows: [], ok: false };
  }
}
