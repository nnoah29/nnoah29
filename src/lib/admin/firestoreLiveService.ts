import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDefaultPortfolioContent } from './defaultPortfolio';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  editableKeys,
  flattenTranslationObject,
} from '@/lib/backend/siteContentCatalog';
import {
  sortPositionedRows,
  type LinkedInPostRow,
  type TestimonialRow,
} from '@/lib/backend/stores';
import {
  validatePostBody,
  validateTestimonialBody,
} from '@/lib/backend/validation';
import type { PortfolioContent } from '@/types/admin-portfolio';

const LINKEDIN_COLLECTION = 'linkedin_posts';
const TESTIMONIALS_COLLECTION = 'testimonials';
const CONTENT_COLLECTION = 'site_content';

export async function revalidateSitePages(): Promise<void> {
  await fetch('/api/admin/revalidate', { method: 'POST' }).catch(() => undefined);
}

export async function listLiveLinkedInPosts(): Promise<LinkedInPostRow[]> {
  try {
    const snap = await getDocs(collection(db, LINKEDIN_COLLECTION));
    const rows: LinkedInPostRow[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        url: String(data.url || ''),
        text: String(data.text || ''),
        image_url: typeof data.image_url === 'string' ? data.image_url : null,
        created_at: String(data.created_at || ''),
        position: typeof data.position === 'number' ? data.position : 0,
      };
    });
    return sortPositionedRows(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, LINKEDIN_COLLECTION);
  }
}

export async function createLiveLinkedInPost(input: {
  url: string;
  text: string;
  image_url?: string | null;
  created_at?: string;
}): Promise<LinkedInPostRow> {
  const clean = validatePostBody(input);
  const existing = await listLiveLinkedInPosts();
  if (existing.some((item) => item.id === clean.id || item.url === clean.url)) {
    throw new Error('Ce post LinkedIn est déjà enregistré.');
  }
  const minPos = existing.reduce((acc, item) => Math.min(acc, item.position), 0);
  const row: LinkedInPostRow = {
    ...clean,
    position: existing.length > 0 ? minPos - 1 : 0,
  };
  const docPath = `${LINKEDIN_COLLECTION}/${clean.id}`;
  try {
    await setDoc(doc(db, docPath), {
      url: row.url,
      text: row.text,
      image_url: row.image_url ?? null,
      created_at: row.created_at,
      position: row.position,
    });
    await revalidateSitePages();
    return row;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteLiveLinkedInPost(postId: string): Promise<void> {
  const docPath = `${LINKEDIN_COLLECTION}/${postId}`;
  try {
    await deleteDoc(doc(db, docPath));
    await revalidateSitePages();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function reorderLiveCollection(
  collectionName: 'linkedin_posts' | 'testimonials',
  orderedIds: string[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((id, index) => {
      batch.update(doc(db, `${collectionName}/${id}`), { position: index });
    });
    await batch.commit();
    await revalidateSitePages();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, collectionName);
  }
}

export async function listLiveTestimonials(): Promise<TestimonialRow[]> {
  try {
    const snap = await getDocs(collection(db, TESTIMONIALS_COLLECTION));
    const rows: TestimonialRow[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        quote: String(data.quote || ''),
        quote_en: typeof data.quote_en === 'string' ? data.quote_en : null,
        author: String(data.author || ''),
        role: String(data.role || ''),
        company: String(data.company || ''),
        image_url: typeof data.image_url === 'string' ? data.image_url : null,
        created_at: String(data.created_at || ''),
        position: typeof data.position === 'number' ? data.position : 0,
      };
    });
    return sortPositionedRows(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, TESTIMONIALS_COLLECTION);
  }
}

export async function createLiveTestimonial(input: {
  quote: string;
  quote_en?: string | null;
  author: string;
  role?: string;
  company?: string;
  image_url?: string | null;
}): Promise<TestimonialRow> {
  const clean = validateTestimonialBody(input);
  const existing = await listLiveTestimonials();
  const minPos = existing.reduce((acc, item) => Math.min(acc, item.position), 0);
  const id = `testi_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const created_at = new Date().toISOString();
  const row: TestimonialRow = {
    id,
    ...clean,
    created_at,
    position: existing.length > 0 ? minPos - 1 : 0,
  };
  const docPath = `${TESTIMONIALS_COLLECTION}/${id}`;
  try {
    await setDoc(doc(db, docPath), {
      quote: row.quote,
      quote_en: row.quote_en ?? null,
      author: row.author,
      role: row.role,
      company: row.company,
      image_url: row.image_url ?? null,
      created_at: row.created_at,
      position: row.position,
    });
    await revalidateSitePages();
    return row;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteLiveTestimonial(itemId: string): Promise<void> {
  const docPath = `${TESTIMONIALS_COLLECTION}/${itemId}`;
  try {
    await deleteDoc(doc(db, docPath));
    await revalidateSitePages();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function syncPortfolioTextsToLiveSite(
  locale: string,
  content: PortfolioContent
): Promise<void> {
  if (locale !== 'fr' && locale !== 'en') {
    return;
  }

  try {
    const snap = await getDocs(collection(db, CONTENT_COLLECTION));
    const existingByKey = new Map<string, Record<string, unknown>>();
    for (const d of snap.docs) {
      existingByKey.set(d.id, d.data());
    }

    const currentFlat = flattenTranslationObject(content);
    const defaultFlat = flattenTranslationObject(getDefaultPortfolioContent(locale));
    const allowed = editableKeys();
    const nowIso = new Date().toISOString();

    const batch = writeBatch(db);
    let ops = 0;

    for (const key of allowed) {
      const currentVal = (currentFlat[key] ?? '').slice(0, 4000);
      const defaultVal = defaultFlat[key] ?? '';
      const existingVal = String(existingByKey.get(key)?.[locale] ?? '');

      const targetVal = currentVal !== defaultVal ? currentVal : '';
      if (targetVal !== existingVal) {
        batch.set(
          doc(db, `${CONTENT_COLLECTION}/${key}`),
          {
            key,
            [locale]: targetVal,
            updated_at: nowIso,
          },
          { merge: true }
        );
        ops += 1;
      }
    }

    if (ops > 0) {
      await batch.commit();
    }
    await revalidateSitePages();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, CONTENT_COLLECTION);
  }
}
