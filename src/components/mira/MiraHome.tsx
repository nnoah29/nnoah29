'use client';

import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MIRA_EN, MIRA_FR, MiraLang } from '@/lib/mira-content';
import {
  DEMO_URL,
  FALLBACK_VERSION,
  fetchLatestMiraVersion,
  miraDownloads,
  miraFileUrl,
} from '@/lib/mira-release';
import { MiraIcon } from './MiraIcon';

const ACCOUNT_LOOK = [
  { initials: 'GM', colour: '#66a1cf' },
  { initials: 'OU', colour: '#83bb85' },
  { initials: 'YA', colour: '#cbaa66' },
  { initials: 'IM', colour: '#d1839f' },
];

const INSTALL_COMMAND =
  'curl -fsSL https://github.com/nnoah29/MIRA/releases/latest/download/install.sh | bash';

export function MiraHome({ lang }: { lang: MiraLang }) {
  const c = lang === 'fr' ? MIRA_FR : MIRA_EN;
  const [version, setVersion] = useState(FALLBACK_VERSION);
  const [selected, setSelected] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchLatestMiraVersion().then((v) => {
      if (!cancelled && v) setVersion(v);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const root = hostRef.current;
    if (
      !root ||
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }

    const targets = root.querySelectorAll<HTMLElement>('[data-reveal]');
    if (targets.length === 0) return;

    root.classList.add('motion-ready');
    const observer = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    targets.forEach((target, index) => {
      target.style.setProperty('--reveal-delay', `${(index % 4) * 90}ms`);
      observer.observe(target);
    });

    return () => observer.disconnect();
  }, []);

  const files = miraDownloads(version);
  const download = files[selected];
  const fileUrl = miraFileUrl(version, download.file);
  const accounts = c.accounts.map((account, index) => ({
    ...account,
    ...ACCOUNT_LOOK[index],
  }));

  const selectNext = (step: number, e: KeyboardEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const count = files.length;
    const nextIdx = (selected + step + count) % count;
    setSelected(nextIdx);
    tabRefs.current[nextIdx]?.focus();
  };

  const copy = (text: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(text);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopied(null), 1600);
      })
      .catch(() => setCopied(null));
  };

  return (
    <div data-scope="mira-home" ref={hostRef}>
      <section className="hero">
        <div className="wrap">
          <h1 data-reveal="">
            <span className="line">{c.hero.title1}</span>{' '}
            <span className="line">
              {c.hero.title2}
              <span className="caret"></span>
            </span>
          </h1>
          <div className="intro" data-reveal="">
            <p className="lede">{c.hero.lede}</p>
            <div className="actions">
              <Link className="button primary" href={`/${lang}/mira#telecharger`}>
                <MiraIcon name="download" /> {c.hero.download}
              </Link>
              <a className="button" href={DEMO_URL} target="_blank" rel="noopener">
                <MiraIcon name="play" /> {c.hero.demo}
              </a>
              <a className="button" href="https://github.com/nnoah29/MIRA">
                <MiraIcon name="code" /> {c.hero.source}
              </a>
            </div>
            <p className="label">{c.hero.tags}</p>
          </div>
        </div>
      </section>

      <section className="shot">
        <div className="wrap">
          <figure data-reveal="">
            <img
              src="/assets/mira/img/mira-app.webp"
              width={1909}
              height={1024}
              fetchPriority="high"
              alt={c.shotAlt}
            />
          </figure>
        </div>
      </section>

      <section className="band" id="atouts">
        <div className="wrap">
          <h2 data-reveal="">
            {c.featuresTitle}
            <span className="caret"></span>
          </h2>
          <div className="grid">
            {c.strengths.map((strength) => (
              <div key={strength.label} className="cell" data-reveal="">
                <p className="label">{strength.label}</p>
                <h3>{strength.title}</h3>
                <p>{strength.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band" id="comptes">
        <div className="wrap">
          <h2 data-reveal="">
            {c.accountsTitle}
            <span className="caret"></span>
          </h2>
          <ul className="accounts">
            {accounts.map((account) => (
              <li key={account.initials} data-reveal="">
                <span className="avatar" style={{ background: account.colour }}>
                  {account.initials}
                </span>
                <span>
                  <strong>{account.name}</strong>
                  <span className="label">{account.how}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band ai" id="assistant-ia">
        <div className="wrap">
          <div className="ai-copy">
            <div className="ai-heading" data-reveal="">
              <h2>
                <span>{c.ai.title1}</span>
                <span>
                  {c.ai.title2}
                  <span className="caret"></span>
                </span>
              </h2>
            </div>
            <div className="ai-details" data-reveal="">
              <p className="ai-description">{c.ai.text}</p>
            </div>
          </div>
          <div className="ai-visual" data-reveal="">
            <figure className="ai-shot">
              <img
                src="/assets/mira/img/mira-ai-settings.png"
                width={1920}
                height={1077}
                loading="lazy"
                alt={c.ai.imageAlt}
              />
            </figure>
            <p className="ai-privacy">
              <MiraIcon name="check" /> {c.ai.privacy}
            </p>
          </div>
        </div>
      </section>

      <section className="band" id="telecharger">
        <div className="wrap">
          <h2 data-reveal="">
            {c.downloadTitle}
            <span className="caret"></span>
          </h2>
          <div
            className="tabs"
            data-reveal=""
            role="tablist"
            aria-label={c.download.systemLabel}
          >
            {c.systems.map((sys, i) => (
              <button
                key={sys.tab}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`mira-tab-${i}`}
                aria-selected={i === selected}
                tabIndex={i === selected ? 0 : -1}
                aria-controls="mira-tab-panel"
                onClick={() => setSelected(i)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') selectNext(1, e);
                  else if (e.key === 'ArrowLeft') selectNext(-1, e);
                }}
              >
                {sys.tab}
              </button>
            ))}
          </div>
          <div
            className="panel"
            data-reveal=""
            id="mira-tab-panel"
            role="tabpanel"
            aria-labelledby={`mira-tab-${selected}`}
          >
            <p className="label">{c.systems[selected].system}</p>
            <div className="field">
              <code>{download.file}</code>
              <a className="button primary" href={fileUrl}>
                <MiraIcon name="download" /> {c.download.get}
              </a>
            </div>
            {download.command && (
              <>
                <p className="label">{c.download.thenTerminal}</p>
                <div className="field">
                  <code>{download.command}</code>
                  <button
                    className="button"
                    type="button"
                    onClick={() => copy(download.command!)}
                  >
                    <MiraIcon name={copied === download.command ? 'check' : 'copy'} />{' '}
                    {copied === download.command ? c.download.copied : c.download.copy}
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="panel script" data-reveal="">
            <p className="label accent">{c.download.installLabel}</p>
            <div className="field">
              <code>{INSTALL_COMMAND}</code>
              <button className="button" type="button" onClick={() => copy(INSTALL_COMMAND)}>
                <MiraIcon name={copied === INSTALL_COMMAND ? 'check' : 'copy'} />{' '}
                {copied === INSTALL_COMMAND ? c.download.copied : c.download.copy}
              </button>
            </div>
            <p className="note">{c.download.installNote}</p>
          </div>

          <p className="note" data-reveal="">
            {c.requirements.before}
            <a href="https://github.com/nnoah29/MIRA/releases/latest">{c.requirements.link}</a>
            {c.requirements.after}
          </p>
        </div>
      </section>
    </div>
  );
}
