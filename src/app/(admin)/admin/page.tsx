import { AdminConsole } from '@/components/admin/AdminConsole';
import { ErrorBoundary } from '@/components/admin/ErrorBoundary';

export default function AdminPage() {
  return (
    <ErrorBoundary>
      <AdminConsole />
    </ErrorBoundary>
  );
}
