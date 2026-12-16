'use client';

import { useEffect, useState } from 'react';
import { Lang, translateWithOverrides } from '@/lib/i18n';

export interface LinkedInPost {
  id: string;
  url: string;
  text: string;
  created_at: string;
  created_relative: string;
  image_url: string;
}

function formatDate(isoDate: string, lang: Lang): string {
  const date = new Date(isoDate);
  if (isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString(lang, { month: 'long', year: 'numeric' });
}

export function Blog({
  lang,
  initialPosts,
  overrides,
}: {
  lang: Lang;
  initialPosts?: LinkedInPost[];
  overrides?: Record<string, string>;
}) {
  const t = (key: string) => translateWithOverrides(lang, key, overrides);
  const [posts, setPosts] = useState<LinkedInPost[]>(() => initialPosts ?? []);
  const [loading, setLoading] = useState(initialPosts === undefined);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (initialPosts !== undefined) return;
    let cancelled = false;
    fetch('/api/linkedin/posts')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed'))))
      .then((data: { posts: LinkedInPost[]; total: number; cached: boolean }) => {
        if (!cancelled) {
          setPosts(data.posts ?? []);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Error fetching LinkedIn posts', err);
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialPosts]);

  if (!loading && !error && posts.length === 0) {
    return null;
  }

  return (
    <div data-scope="blog">
      <section className="blog-area" id="blog">
        <div className="container">
          <div className="row">
            <div className="col-xl-12 col-lg-12">
              <div className="section-title wow fadeInUp delay-0-2s">
                <h2>{t('blog.title')}</h2>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="row">
              <div className="col-12 text-center" style={{ padding: '50px 0' }}>
                <p style={{ color: 'var(--white-color)' }}>{t('blog.loading')}</p>
              </div>
            </div>
          ) : error ? (
            <div className="row">
              <div className="col-12 text-center" style={{ padding: '50px 0' }}>
                <p className="text-danger" style={{ color: 'red' }}>
                  {t('blog.error')}
                </p>
              </div>
            </div>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="row blog-post-box align-items-center">
                <div className="col-lg-6">
                  <div className="blog-post-img">
                    <a href={post.url} target="_blank" rel="noopener noreferrer">
                      <img
                        src={post.image_url || '/assets/images/blog/blog2.jpg'}
                        alt={t('blog.postAlt')}
                      />
                    </a>
                    <div className="blog-post-category">
                      <a href={post.url} target="_blank" rel="noopener noreferrer">
                        LinkedIn
                      </a>
                    </div>
                  </div>
                </div>
                <div className="col-lg-6">
                  <div className="blog-post-caption">
                    <h3 style={{ textTransform: 'none' }}>
                      {t('blog.posted')} · {formatDate(post.created_at, lang)}
                    </h3>
                    <h2>
                      <a
                        className="link-decoration"
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontSize: '24px',
                          textTransform: 'none',
                          lineHeight: 1.5,
                          fontWeight: 'normal',
                        }}
                      >
                        {post.text.length > 120 ? `${post.text.slice(0, 120)}...` : post.text}
                      </a>
                    </h2>
                    <a
                      className="theme-btn theme-btn-two"
                      href={post.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t('blog.readMore')}
                      <i className="ri-arrow-right-line"></i>
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
