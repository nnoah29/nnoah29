import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizePortfolioContent } from './defaultPortfolio';
import type {
  PortfolioContent,
  PortfolioDocumentRecord,
  PortfolioRevisionRecord,
} from '@/types/admin-portfolio';

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const LOCALE_PATTERN = /^[a-zA-Z0-9_-]{2,16}$/;

function assertValidId(id: string, label: string): string {
  const clean = id.trim();
  if (!ID_PATTERN.test(clean)) {
    throw new Error(`Identifiant ${label} invalide.`);
  }
  return clean;
}

function formatTimestamp(ts: unknown): string | undefined {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return undefined;
}

export async function listUserPortfolios(uid: string): Promise<PortfolioDocumentRecord[]> {
  const safeUid = assertValidId(uid, 'utilisateur');
  const colPath = `users/${safeUid}/portfolios`;
  try {
    const q = query(collection(db, colPath), where('ownerId', '==', safeUid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || safeUid),
        locale: String(data.locale || d.id),
        label: String(data.label || d.id),
        content: sanitizePortfolioContent(data.content),
        createdAt: formatTimestamp(data.createdAt),
        updatedAt: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function getUserPortfolio(
  uid: string,
  portfolioId: string
): Promise<PortfolioDocumentRecord | null> {
  const safeUid = assertValidId(uid, 'utilisateur');
  const safeId = assertValidId(portfolioId, 'portfolio');
  const docPath = `users/${safeUid}/portfolios/${safeId}`;
  try {
    const snap = await getDoc(doc(db, docPath));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      ownerId: String(data.ownerId || safeUid),
      locale: String(data.locale || safeId),
      label: String(data.label || safeId),
      content: sanitizePortfolioContent(data.content),
      createdAt: formatTimestamp(data.createdAt),
      updatedAt: formatTimestamp(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveUserPortfolio(
  uid: string,
  portfolioId: string,
  locale: string,
  label: string,
  content: PortfolioContent
): Promise<void> {
  const safeUid = assertValidId(uid, 'utilisateur');
  const safeId = assertValidId(portfolioId, 'portfolio');
  const safeLocale = LOCALE_PATTERN.test(locale.trim()) ? locale.trim() : 'fr';
  const safeLabel = (label.trim() || 'Configuration Principale').slice(0, 120);
  const cleanContent = sanitizePortfolioContent(content);
  const docPath = `users/${safeUid}/portfolios/${safeId}`;
  const ref = doc(db, docPath);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        locale: safeLocale,
        label: safeLabel,
        content: cleanContent,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: safeUid,
        locale: safeLocale,
        label: safeLabel,
        content: cleanContent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteUserPortfolio(uid: string, portfolioId: string): Promise<void> {
  const safeUid = assertValidId(uid, 'utilisateur');
  const safeId = assertValidId(portfolioId, 'portfolio');
  const docPath = `users/${safeUid}/portfolios/${safeId}`;
  try {
    await deleteDoc(doc(db, docPath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function listPortfolioRevisions(
  uid: string,
  portfolioId: string
): Promise<PortfolioRevisionRecord[]> {
  const safeUid = assertValidId(uid, 'utilisateur');
  const safeId = assertValidId(portfolioId, 'portfolio');
  const colPath = `users/${safeUid}/portfolios/${safeId}/revisions`;
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', safeUid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || safeUid),
        locale: String(data.locale || safeId),
        note: String(data.note || 'Sauvegarde'),
        content: sanitizePortfolioContent(data.content),
        createdAt: formatTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function createPortfolioRevision(
  uid: string,
  portfolioId: string,
  locale: string,
  note: string,
  content: PortfolioContent
): Promise<string> {
  const safeUid = assertValidId(uid, 'utilisateur');
  const safeId = assertValidId(portfolioId, 'portfolio');
  const safeLocale = LOCALE_PATTERN.test(locale.trim()) ? locale.trim() : 'fr';
  const safeNote = (note.trim() || 'Instantané manuel').slice(0, 240);
  const cleanContent = sanitizePortfolioContent(content);
  const revId = `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const docPath = `users/${safeUid}/portfolios/${safeId}/revisions/${revId}`;

  try {
    await setDoc(doc(db, docPath), {
      ownerId: safeUid,
      locale: safeLocale,
      note: safeNote,
      content: cleanContent,
      createdAt: serverTimestamp(),
    });
    return revId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deletePortfolioRevision(
  uid: string,
  portfolioId: string,
  revisionId: string
): Promise<void> {
  const safeUid = assertValidId(uid, 'utilisateur');
  const safeId = assertValidId(portfolioId, 'portfolio');
  const safeRevId = assertValidId(revisionId, 'révision');
  const docPath = `users/${safeUid}/portfolios/${safeId}/revisions/${safeRevId}`;
  try {
    await deleteDoc(doc(db, docPath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
