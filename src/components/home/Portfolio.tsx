'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Lang, translate } from '@/lib/i18n';
import {
  Project,
  fetchPortfolioWithRetry,
  getCachedPortfolio,
} from '@/lib/portfolio';
import { SITE_PROJECTS, isSiteProject } from '@/lib/site-projects';
import { ProjectCard } from '@/components/ProjectCard';

/** The home section shows at most this many cards. */
const MAX_CARDS = 6;

function withSiteProjects(projects: Project[]): Project[] {
  return [...SITE_PROJECTS, ...projects.filter((p) => !isSiteProject(p.name))].slice(0, MAX_CARDS);
}

export function Portfolio({ lang }: { lang: Lang }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    const cached = getCachedPortfolio();
    if (cached) {
      setProjects(withSiteProjects(cached.projects));
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const response = await fetchPortfolioWithRetry();
      setProjects(withSiteProjects(response.projects));
      setLoading(false);
    } catch (err) {
      if (!cached) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      }
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return (
    <div data-scope="portfolio">
      <section className="projects-area" id="portfolio">
        <div className="container">
          {/* Section Title */}
          <div className="row">
            <div className="col-lg-12 project-header">
              <div className="wow fadeInUp delay-0-2s section-title">
                <h2 dangerouslySetInnerHTML={{ __html: translate(lang, 'portfolio.title') }} />
              </div>
            </div>
          </div>

          <div className="portfolio-container-inner">
            {/* Loading */}
            {loading && (
              <div className="loading-state">
                <p>{translate(lang, 'portfolio.loading')}</p>
              </div>
            )}

            {/* Error */}
            {error && !loading && (
              <div className="error-state">
                <p>
                  {translate(lang, 'portfolio.error', {
                    error: error.toUpperCase(),
                  })}
                </p>
                <button
                  type="button"
                  className="theme-btn"
                  style={{ marginTop: '15px' }}
                  onClick={loadProjects}
                >
                  {translate(lang, 'portfolio.retry')}
                </button>
              </div>
            )}

            {/* Projects Grid */}
            {!loading && !error && (
              <div className="projects-grid">
                {projects.map((project, i) => (
                  <ProjectCard key={project.name} project={project} index={i} lang={lang} />
                ))}
              </div>
            )}

            {/* Link to the full projects page */}
            {!loading && (
              <div className="see-all">
                <Link className="theme-btn" href={`/${lang}/projects`}>
                  {translate(lang, 'portfolio.seeAll')}
                  <i className="ri-arrow-right-line"></i>
                </Link>
              </div>
            )}

            {/* Empty state */}
            {!loading && !error && projects.length === 0 && (
              <div className="empty-state">
                <p>{translate(lang, 'portfolio.emptyState')}</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
