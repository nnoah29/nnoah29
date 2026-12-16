'use client';

import React, { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Lock, LogIn, ShieldAlert } from 'lucide-react';
import { signInWithAuthorizedGoogle } from '@/lib/admin/authClient';

export interface AdminSessionInfo {
  email: string;
  uid: string;
}

const DynamicAdminConsole = dynamic(
  () => import('./AdminConsole').then((mod) => mod.AdminConsole),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen w-full bg-[#f6f5f3] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm px-6 py-4 text-sm text-neutral-600">
          Chargement de la console d’administration...
        </div>
      </div>
    ),
  }
);

export const AdminGate: React.FC<{ initialSession: AdminSessionInfo | null }> = ({
  initialSession,
}) => {
  const router = useRouter();
  const [session, setSession] = useState<AdminSessionInfo | null>(initialSession);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLockedOut = useCallback(
    (reason?: string) => {
      setSession(null);
      setErrorMessage(reason ?? null);
      router.refresh();
    },
    [router]
  );

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setErrorMessage(null);
    const result = await signInWithAuthorizedGoogle();
    if (!result.ok) {
      setErrorMessage(result.error);
      setSigningIn(false);
      return;
    }
    setSession({ email: result.email, uid: result.uid });
    router.refresh();
    setSigningIn(false);
  };

  if (session) {
    return (
      <DynamicAdminConsole
        authorizedEmail={session.email}
        onLockedOut={handleLockedOut}
      />
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#f6f5f3] text-neutral-900 font-sans flex flex-col">
      <div className="w-full relative overflow-hidden flex flex-col">
        <div className="h-12 sm:h-16 lg:h-20 w-full relative rounded-t-2xl sm:rounded-t-[1.5rem] overflow-hidden mt-2 mx-2 max-w-[calc(100%-16px)] lg:max-w-screen-2xl lg:mx-auto">
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(135deg, #e93822 0%, #a24db3 50%, #4a78ed 100%)',
            }}
          />
          <div className="absolute top-[35%] left-0 right-0 bottom-0 bg-white/15 backdrop-blur-[2px]" />
          <div className="absolute top-[65%] left-0 right-0 bottom-0 bg-white/30 backdrop-blur-[6px]" />
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-neutral-200 shadow-sm p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-neutral-900 text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
              Administration verrouillée
            </h1>
            <p className="text-sm text-neutral-500 leading-relaxed">
              Cet espace est strictement réservé au propriétaire du portfolio.
              Connectez-vous avec votre compte Google autorisé pour continuer.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-io-red flex items-start gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Vérification en cours...' : 'Se connecter avec Google'}
          </button>

          <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
            <span>Accès protégé par session serveur</span>
            <a
              href="/fr"
              className="inline-flex items-center gap-1 text-neutral-700 hover:text-neutral-900 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Retour au site
            </a>
          </div>
        </div>
      </main>
    </div>
  );
};
