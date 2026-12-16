'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Lang, translateWithOverrides } from '@/lib/i18n';
import { Project, fetchPortfolioWithRetry, getCachedPortfolio } from '@/lib/portfolio';
import { PublicProject, fetchPublicRepos } from '@/lib/github-repos';
import { SITE_PROJECTS, isSiteProject } from '@/lib/site-projects';
import { Cursor } from '@/components/Cursor';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProjectCard } from '@/components/ProjectCard';

export function ProjectsView({
  lang,
  initialPinned,
  initialPublicRepos,
  overrides,
}: {
  lang: Lang;
  initialPinned?: Project[];
  initialPublicRepos?: PublicProject[];
  overrides?: Record<string, string>;
}) {
  const t = (key: string) => translateWithOverrides(lang, key, overrides);
  const hosted = SITE_PROJECTS;
  const hasPinned = Boolean(initialPinned && initialPinned.length > 0);
  const hasRepos = Boolean(initialPublicRepos && initialPublicRepos.length > 0);
  const [pinnedRaw, setPinnedRaw] = useState<Project[]>(() => initialPinned ?? []);
  const [reposRaw, setReposRaw] = useState<PublicProject[]>(() => initialPublicRepos ?? []);
  const [loading, setLoading] = useState(!(hasPinned && hasRepos));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (hasPinned && hasRepos) return;
    let cancelled = false;
    let pending = (hasPinned ? 0 : 1) + (hasRepos ? 0 : 1);
    const done = () => {
      pending -= 1;
      if (pending === 0 && !cancelled) setLoading(false);
    };

    if (!hasPinned) {
      const cached = getCachedPortfolio();
      if (cached) {
        setPinnedRaw(cached.projects);
      }

      fetchPortfolioWithRetry()
        .then((res) => {
          if (!cancelled) setPinnedRaw(res.projects);
        })
        .catch(() => {
          if (!cancelled && !cached) setFailed(true);
        })
        .finally(done);
    }

    if (!hasRepos) {
      fetchPublicRepos()
        .then((repos) => {
          if (!cancelled) setReposRaw(repos);
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        })
        .finally(done);
    }

    return () => {
      cancelled = true;
    };
  }, [hasPinned, hasRepos]);

  const pinned = useMemo(
    () => pinnedRaw.filter((p) => !isSiteProject(p.name)),
    [pinnedRaw]
  );

  const others = useMemo(() => {
    const taken = new Set(pinned.map((p) => p.name.toLowerCase()));
    return reposRaw.filter((p) => !taken.has(p.name.toLowerCase()) && !isSiteProject(p.name));
  }, [pinned, reposRaw]);

  const total = hosted.length + pinned.length + others.length;

  return (
    <div data-scope="projects">
      <Cursor />
      <Header lang={lang} />

      <main className="projects-page">
        <div className="glow" aria-hidden="true"></div>

        <div className="container">
          <header className="page-head">
            <Link className="back" href={`/${lang}`}>
              ← {t('projects.back')}
            </Link>
            <h1>
              <span className="solid">{t('projects.title1')}</span>{' '}
              <span className="stroke">{t('projects.title2')}</span>
            </h1>
            <p className="lede">{t('projects.subtitle')}</p>
            {!loading && (
              <p className="count">
                {total} {t('projects.count')}
              </p>
            )}
          </header>

          <section className="block" id="hosted">
            <div className="block-head">
              <span className="num">01</span>
              <h2>{t('projects.sectionHosted')}</h2>
              <span className="rule"></span>
            </div>
            <div className="projects-grid">
              {hosted.map((project, i) => (
                <ProjectCard
                  key={project.name}
                  project={project}
                  index={i}
                  lang={lang}
                  overrides={overrides}
                />
              ))}
            </div>
          </section>

          {loading ? (
            <div className="state">{t('portfolio.loading')}</div>
          ) : (
            <>
              {pinned.length > 0 && (
                <section className="block" id="pinned">
                  <div className="block-head">
                    <span className="num">02</span>
                    <h2>{t('projects.sectionPinned')}</h2>
                    <span className="rule"></span>
                  </div>
                  <div className="projects-grid">
                    {pinned.map((project, i) => (
                      <ProjectCard
                        key={project.name}
                        project={project}
                        index={i + 1}
                        lang={lang}
                        overrides={overrides}
                      />
                    ))}
                  </div>
                </section>
              )}

              {others.length > 0 && (
                <section className="block" id="all">
                  <div className="block-head">
                    <span className="num">03</span>
                    <h2>{t('projects.sectionAll')}</h2>
                    <span className="rule"></span>
                  </div>
                  <div className="projects-grid">
                    {others.map((project, i) => (
                      <ProjectCard
                        key={project.name}
                        project={project}
                        index={i + 1 + pinned.length}
                        lang={lang}
                        overrides={overrides}
                      />
                    ))}
                  </div>
                </section>
              )}

              {failed && pinned.length === 0 && others.length === 0 && (
                <div className="state error">{t('projects.error')}</div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer lang={lang} overrides={overrides} />
    </div>
  );
}
