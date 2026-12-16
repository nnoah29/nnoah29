import Link from 'next/link';
import { Lang, translateWithOverrides } from '@/lib/i18n';
import { Project } from '@/lib/portfolio';
import { PROJECT_ICONS } from '@/lib/project-icons';

export function ProjectCard({
  project,
  index,
  lang,
  overrides,
}: {
  project: Project;
  index: number;
  lang: Lang;
  overrides?: Record<string, string>;
}) {
  const t = (key: string) => translateWithOverrides(lang, key, overrides);
  const iconHtml = PROJECT_ICONS[index % PROJECT_ICONS.length];
  const desc = project.descriptionKey
    ? t(project.descriptionKey)
    : project.description || t('portfolio.defaultDescription');

  return (
    <div data-scope="project-card">
      <div className="project-card group">
        {/* Icon & Title Row */}
        <div className="card-header">
          <div className="card-icon" dangerouslySetInnerHTML={{ __html: iconHtml }} />
          <h3 className="card-title" title={project.name}>
            {project.name}
          </h3>
        </div>

        {/* Description */}
        <p className="card-desc" title={desc}>
          {desc}
        </p>

        {/* Tech Badges */}
        {project.technologies.length > 0 && (
          <div className="tech-badges">
            {project.technologies.slice(0, 3).map((tech) => (
              <span key={tech} className="badge">
                [{tech.toUpperCase()}]
              </span>
            ))}
            {project.technologies.length > 3 && (
              <span className="badge more">[+{project.technologies.length - 3}]</span>
            )}
          </div>
        )}

        {/* Hover action */}
        <div className="card-action">
          <span>{t('portfolio.viewProject')}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
            strokeLinejoin="miter"
          >
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
          </svg>
        </div>

        {/* Link wrapper covering the whole card */}
        {project.route ? (
          <Link href={`/${lang}/${project.route}`} className="absolute-link">
            <span className="visually-hidden">
              {t('portfolio.viewProject')} {project.name}
            </span>
          </Link>
        ) : (
          <a
            href={project.homepage || project.url}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute-link"
          >
            <span className="visually-hidden">
              {t('portfolio.viewProject')} {project.name}
            </span>
          </a>
        )}
      </div>
    </div>
  );
}
