import Link from 'next/link';
import { MIRA_EN, MIRA_FR, MiraLang } from '@/lib/mira-content';

export function MiraTerms({ lang }: { lang: MiraLang }) {
  const c = lang === 'fr' ? MIRA_FR : MIRA_EN;
  const privacyUrl = `/${lang}/mira/privacy`;
  const termsUrl = `/${lang}/mira/terms`;

  return (
    <div data-scope="mira-doc">
      <article className="doc">
        <div className="wrap">
          <nav className="doc-tabs" aria-label={c.docs.tabsLabel}>
            <Link href={privacyUrl}>{c.docs.privacy}</Link>
            <Link href={termsUrl} className="active" aria-current="page">
              {c.docs.terms}
            </Link>
          </nav>

          {lang === 'fr' ? (
            <>
              <h1>
                {c.docs.terms}
                <span className="caret"></span>
              </h1>
              <p className="updated">En vigueur au 19 octobre 2026.</p>

              <h2>Le logiciel</h2>
              <p>
                MIRA est un logiciel libre et gratuit, publié sous{' '}
                <a href="https://github.com/nnoah29/MIRA/blob/main/LICENSE">licence MIT</a>. Vous
                pouvez l&apos;utiliser, le copier, le modifier et le redistribuer dans les
                conditions de cette licence.
              </p>

              <h2>Sans garantie</h2>
              <p>
                MIRA est fourni tel quel, sans garantie d&apos;aucune sorte. Le développeur ne peut
                être tenu responsable d&apos;une perte de données ou d&apos;un dommage lié à son
                utilisation. Gardez vos mails importants sur le serveur de votre messagerie.
              </p>

              <h2>Vos comptes de messagerie</h2>
              <p>
                Vous restez soumis aux conditions de votre fournisseur de messagerie (Google,
                Microsoft, Yahoo ou autre). MIRA n&apos;est ni affilié à ces services, ni approuvé
                par eux. Gmail est une marque de Google LLC, Outlook une marque de Microsoft
                Corporation.
              </p>

              <h2>Vos données</h2>
              <p>
                MIRA ne collecte aucune donnée. Le détail est sur la page{' '}
                <Link href={privacyUrl}>Confidentialité</Link>.
              </p>

              <h2>Contact</h2>
              <p>
                <a href="mailto:iam@toffanoah.com">iam@toffanoah.com</a>
              </p>
            </>
          ) : (
            <>
              <h1>
                {c.docs.terms}
                <span className="caret"></span>
              </h1>
              <p className="updated">In effect as of 19 October 2026.</p>

              <h2>The software</h2>
              <p>
                MIRA is free software, released under the{' '}
                <a href="https://github.com/nnoah29/MIRA/blob/main/LICENSE">MIT licence</a>. You
                may use, copy, modify and redistribute under the terms of that licence.
              </p>

              <h2>No warranty</h2>
              <p>
                MIRA is provided as is, without warranty of any kind. Its developer cannot be held
                liable for any data loss or damage linked to its use. Keep your important mail on
                your provider&apos;s server.
              </p>

              <h2>Your mail accounts</h2>
              <p>
                You remain bound by the terms of your mail provider (Google, Microsoft, Yahoo or
                another). MIRA is neither affiliated with these services nor endorsed by them. Gmail
                is a trademark of Google LLC, Outlook a trademark of Microsoft Corporation.
              </p>

              <h2>Your data</h2>
              <p>
                MIRA collects no data. The details are on the{' '}
                <Link href={privacyUrl}>Privacy</Link> page.
              </p>

              <h2>Contact</h2>
              <p>
                <a href="mailto:iam@toffanoah.com">iam@toffanoah.com</a>
              </p>
            </>
          )}
        </div>
      </article>
    </div>
  );
}
