import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireAdminApiSession } from '@/lib/backend/apiHelpers';

export async function POST() {
  const auth = await requireAdminApiSession();
  if (!auth.ok) return auth.response;

  revalidatePath('/fr');
  revalidatePath('/en');
  revalidatePath('/fr/projects');
  revalidatePath('/en/projects');
  return NextResponse.json({ revalidated: true });
}
