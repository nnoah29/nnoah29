import Link from 'next/link';
import { MIRA_EN, MIRA_FR, MiraLang } from '@/lib/mira-content';

export function MiraPrivacy({ lang }: { lang: MiraLang }) {
  const c = lang === 'fr' ? MIRA_FR : MIRA_EN;
  const privacyUrl = `/${lang}/mira/privacy`;
  const termsUrl = `/${lang}/mira/terms`;

  return (
    <div data-scope="mira-doc">
      <article className="doc">
        <div className="wrap">
          <nav className="doc-tabs" aria-label={c.docs.tabsLabel}>
            <Link href={privacyUrl} className="active" aria-current="page">
              {c.docs.privacy}
            </Link>
            <Link href={termsUrl}>{c.docs.terms}</Link>
          </nav>

          {lang === 'fr' ? (
            <>
              <h1>
                {c.docs.privacy}
                <span className="caret"></span>
              </h1>
              <p className="updated">En vigueur au 19 octobre 2026.</p>

              <p>
                MIRA est un client mail qui s&apos;exécute entièrement sur votre appareil. Cette
                page explique quelles données MIRA manipule, où elles sont rangées et comment les
                supprimer.
              </p>

              <h2>En bref</h2>
              <ul>
                <li>
                  MIRA n&apos;a <strong>aucun serveur</strong>. Vos mails, vos identifiants et vos
                  réglages ne nous sont jamais envoyés.
                </li>
                <li>
                  MIRA ne contient{' '}
                  <strong>ni publicité, ni mesure d&apos;audience, ni télémétrie</strong>.
                </li>
                <li>
                  MIRA parle directement à votre messagerie (Gmail, Outlook, Yahoo ou votre serveur
                  IMAP et SMTP), et à elle seule.
                </li>
              </ul>

              <h2>Données rangées sur votre appareil</h2>
              <ul>
                <li>
                  <strong>Vos mails</strong> : une copie des messages, pièces jointes téléchargées
                  et brouillons, dans le dossier de données de MIRA, pour que MIRA puisse les
                  afficher sans réseau.
                </li>
                <li>
                  <strong>Vos identifiants</strong> : mots de passe et jetons d&apos;accès OAuth.
                  Sous Linux, ils sont rangés dans le trousseau du système (GNOME Keyring, KWallet).
                  Sous Windows, dans le Gestionnaire d&apos;identifiants. Sous Android, dans un
                  fichier chiffré en AES-256-GCM dont la clé est protégée par le Keystore
                  d&apos;Android.
                </li>
                <li>
                  <strong>Vos réglages</strong> : thème, langue, comptes configurés, autorisations
                  d&apos;images par expéditeur.
                </li>
              </ul>
              <p>
                Ces données ne quittent votre appareil que pour être synchronisées avec votre propre
                messagerie.
              </p>

              <h2>Données des comptes Google</h2>
              <p>
                Quand vous connectez un compte Gmail, MIRA demande à Google l&apos;accès{' '}
                <code>https://mail.google.com/</code>. Cet accès sert uniquement à ce que vous
                faites dans l&apos;application : télécharger et afficher vos mails, les rechercher,
                les classer (archives, libellés, corbeille), et envoyer les messages que vous
                écrivez.
              </p>
              <ul>
                <li>
                  Les données Google ne sont transmises à <strong>personne</strong> : ni au
                  développeur de MIRA, ni à un tiers.
                </li>
                <li>
                  Elles ne servent ni à la publicité, ni à établir un profil, ni à entraîner un
                  modèle d&apos;intelligence artificielle.
                </li>
                <li>
                  Aucune personne ne les lit. Elles sont traitées par l&apos;application, sur votre
                  appareil.
                </li>
              </ul>
              <p>
                L&apos;usage par MIRA des informations reçues des API Google respecte la{' '}
                <a href="https://developers.google.com/terms/api-services-user-data-policy">
                  Règle relative aux données utilisateur des services API Google
                </a>
                , y compris les exigences d&apos;usage limité (<i>Limited Use</i>).
              </p>

              <h2>Connexions réseau faites par MIRA</h2>
              <ul>
                <li>Vers votre messagerie, pour synchroniser et envoyer.</li>
                <li>Vers Google ou Microsoft, pour l&apos;autorisation OAuth et le renouvellement des jetons.</li>
                <li>
                  Vers le site d&apos;un expéditeur, seulement si vous le demandez : afficher ses
                  images distantes, ou vous désabonner en un clic d&apos;une liste de diffusion.
                </li>
              </ul>
              <p>
                Les images distantes sont bloquées par défaut, car elles permettent à
                l&apos;expéditeur de savoir que vous avez ouvert son mail.
              </p>

              <h2>Supprimer vos données</h2>
              <ul>
                <li>
                  <strong>Un compte</strong> : supprimez-le dans les réglages de MIRA. Ses mails et
                  ses identifiants sont effacés de l&apos;appareil. Les mails restent sur le serveur
                  de votre messagerie.
                </li>
                <li>
                  <strong>L&apos;accès Google</strong> : retirez MIRA de la page{' '}
                  <a href="https://myaccount.google.com/permissions">
                    Applications tierces ayant accès à votre compte
                  </a>
                  . Les jetons enregistrés cessent alors de fonctionner.
                </li>
                <li>
                  <strong>Tout</strong> : désinstallez MIRA, puis supprimez son dossier de données.
                </li>
              </ul>

              <h2>Changements</h2>
              <p>
                Si cette politique change, la nouvelle version sera publiée sur cette page avec sa
                date d&apos;entrée en vigueur.
              </p>

              <h2>Contact</h2>
              <p>
                Pour toute question : <a href="mailto:iam@toffanoah.com">iam@toffanoah.com</a>.
              </p>
            </>
          ) : (
            <>
              <h1>
                {c.docs.privacy}
                <span className="caret"></span>
              </h1>
              <p className="updated">In effect as of 19 October 2026.</p>

              <p>
                MIRA is a mail client that runs entirely on your device. This page explains what
                data MIRA handles, where it is stored and how to delete it.
              </p>

              <h2>In short</h2>
              <ul>
                <li>
                  MIRA has <strong>no server</strong>. Your mail, credentials and settings are never
                  sent to us.
                </li>
                <li>
                  MIRA contains <strong>no ads, no analytics and no telemetry</strong>.
                </li>
                <li>
                  MIRA talks directly to your mail provider (Gmail, Outlook, Yahoo or your own IMAP
                  and SMTP server), and only to it.
                </li>
              </ul>

              <h2>Data stored on your device</h2>
              <ul>
                <li>
                  <strong>Your mail</strong>: a copy of your messages, downloaded attachments and
                  drafts, in MIRA&apos;s data folder, so that MIRA can display them without a
                  network.
                </li>
                <li>
                  <strong>Your credentials</strong>: passwords and OAuth access tokens. On Linux
                  they are kept in the system keyring (GNOME Keyring, KWallet). On Windows, in the
                  Credential Manager. On Android, in a file encrypted with AES-256-GCM whose key is
                  protected by the Android Keystore.
                </li>
                <li>
                  <strong>Your settings</strong>: theme, language, configured accounts, image
                  permissions per sender.
                </li>
              </ul>
              <p>
                This data leaves your device only to be synchronised with your own mail provider.
              </p>

              <h2>Google account data</h2>
              <p>
                When you connect a Gmail account, MIRA asks Google for the{' '}
                <code>https://mail.google.com/</code> scope. This access is used only for what you
                do in the app: downloading and displaying your mail, searching it, organising it
                (archive, labels, trash), and sending the messages you write.
              </p>
              <ul>
                <li>
                  Google data is not shared with anyone: not with MIRA&apos;s developer, nor with
                  any third party.
                </li>
                <li>
                  It is not used for advertising, for building a profile, or for training an
                  artificial intelligence model.
                </li>
                <li>No person reads it. It is processed by the app, on your device.</li>
              </ul>
              <p>
                MIRA&apos;s use of information received from Google APIs complies with the{' '}
                <a href="https://developers.google.com/terms/api-services-user-data-policy">
                  Google API Services User Data Policy
                </a>
                , including the Limited Use requirements.
              </p>

              <h2>Network connections made by MIRA</h2>
              <ul>
                <li>To your mail provider, to synchronise and send.</li>
                <li>To Google or Microsoft, for OAuth authorisation and token renewal.</li>
                <li>
                  To a sender&apos;s website, only when you ask: showing remote images, or
                  unsubscribing from a mailing list in one click.
                </li>
              </ul>
              <p>
                Remote images are blocked by default, because they let a sender know that you opened
                their message.
              </p>

              <h2>Deleting your data</h2>
              <ul>
                <li>
                  <strong>An account</strong>: remove it in MIRA&apos;s settings. Its mail and
                  credentials are erased from the device. The mail stays on your provider&apos;s
                  server.
                </li>
                <li>
                  <strong>Google access</strong>: remove MIRA from the{' '}
                  <a href="https://myaccount.google.com/permissions">
                    third-party apps with access to your account
                  </a>{' '}
                  page. The stored tokens then stop working.
                </li>
                <li>
                  <strong>Everything</strong>: uninstall MIRA, then delete its data folder.
                </li>
              </ul>

              <h2>Changes</h2>
              <p>
                If this policy changes, the new version will be published on this page with its
                effective date.
              </p>

              <h2>Contact</h2>
              <p>
                For any question: <a href="mailto:iam@toffanoah.com">iam@toffanoah.com</a>.
              </p>
            </>
          )}
        </div>
      </article>
    </div>
  );
}
