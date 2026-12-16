import { AdminGate } from '@/components/admin/AdminGate';
import { ErrorBoundary } from '@/components/admin/ErrorBoundary';
import { getVerifiedAdminSession } from '@/lib/admin/authServer';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getVerifiedAdminSession();

  return (
    <ErrorBoundary>
      <AdminGate
        initialSession={session ? { email: session.email, uid: session.uid } : null}
      />
    </ErrorBoundary>
  );
}
