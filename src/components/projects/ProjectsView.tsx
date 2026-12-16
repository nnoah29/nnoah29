'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Lang, translate } from '@/lib/i18n';
import { Project, fetchPortfolioWithRetry, getCachedPortfolio } from '@/lib/portfolio';
import { PublicProject, fetchPublicRepos } from '@/lib/github-repos';
import { SITE_PROJECTS, isSiteProject } from '@/lib/site-projects';
import { Cursor } from '@/components/Cursor';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProjectCard } from '@/components/ProjectCard';

export function ProjectsView({ lang }: { lang: Lang }) {
  const hosted = SITE_PROJECTS;
  const [pinnedRaw, setPinnedRaw] = useState<Project[]>([]);
  const [reposRaw, setReposRaw] = useState<PublicProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let pending = 2;
    const done = () => {
      pending -= 1;
      if (pending === 0 && !cancelled) setLoading(false);
    };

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

    fetchPublicRepos()
      .then((repos) => {
        if (!cancelled) setReposRaw(repos);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(done);

    return () => {
      cancelled = true;
    };
  }, []);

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
              ← {translate(lang, 'projects.back')}
            </Link>
            <h1>
              <span className="solid">{translate(lang, 'projects.title1')}</span>{' '}
              <span className="stroke">{translate(lang, 'projects.title2')}</span>
            </h1>
            <p className="lede">{translate(lang, 'projects.subtitle')}</p>
            {!loading && (
              <p className="count">
                {total} {translate(lang, 'projects.count')}
              </p>
            )}
          </header>

          <section className="block" id="hosted">
            <div className="block-head">
              <span className="num">01</span>
              <h2>{translate(lang, 'projects.sectionHosted')}</h2>
              <span className="rule"></span>
            </div>
            <div className="projects-grid">
              {hosted.map((project, i) => (
                <ProjectCard key={project.name} project={project} index={i} lang={lang} />
              ))}
            </div>
          </section>

          {loading ? (
            <div className="state">{translate(lang, 'portfolio.loading')}</div>
          ) : (
            <>
              {pinned.length > 0 && (
                <section className="block" id="pinned">
                  <div className="block-head">
                    <span className="num">02</span>
                    <h2>{translate(lang, 'projects.sectionPinned')}</h2>
                    <span className="rule"></span>
                  </div>
                  <div className="projects-grid">
                    {pinned.map((project, i) => (
                      <ProjectCard
                        key={project.name}
                        project={project}
                        index={i + 1}
                        lang={lang}
                      />
                    ))}
                  </div>
                </section>
              )}

              {others.length > 0 && (
                <section className="block" id="all">
                  <div className="block-head">
                    <span className="num">03</span>
                    <h2>{translate(lang, 'projects.sectionAll')}</h2>
                    <span className="rule"></span>
                  </div>
                  <div className="projects-grid">
                    {others.map((project, i) => (
                      <ProjectCard
                        key={project.name}
                        project={project}
                        index={i + 1 + pinned.length}
                        lang={lang}
                      />
                    ))}
                  </div>
                </section>
              )}

              {failed && pinned.length === 0 && others.length === 0 && (
                <div className="state error">{translate(lang, 'projects.error')}</div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer lang={lang} />
    </div>
  );
}
