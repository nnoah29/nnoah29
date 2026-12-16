'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { Lang, translate } from '@/lib/i18n';

export function Contact({ lang }: { lang: Lang }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const isInvalid =
    !formData.name.trim() ||
    !formData.email.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) ||
    !formData.subject.trim() ||
    !formData.message.trim();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isInvalid || status === 'loading') return;
    setStatus('loading');
    const formspreeUrl = 'https://formspree.io/f/VOTRE_IDENTIFIANT_ICI';

    try {
      const res = await fetch(formspreeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error('Request failed');
      setStatus('success');
      setFormData({ name: '', email: '', subject: '', message: '' });
      timerRef.current = setTimeout(() => setStatus('idle'), 5000);
    } catch (error) {
      console.error('Error sending email', error);
      setStatus('error');
      timerRef.current = setTimeout(() => setStatus('idle'), 5000);
    }
  };

  return (
    <div data-scope="contact">
      <section id="contact" className="contact-area">
        <div className="container">
          <div className="row gx-5">
            <div className="col-lg-5 mb-5 mb-lg-0">
              <div className="contact-text-part wow fadeInUp delay-0-2s">
                <h2 className="massive-title">{translate(lang, 'contact.title')}</h2>
                <p className="subtitle mb-5">{translate(lang, 'contact.subtitle')}</p>

                <div className="contact-info-list">
                  <div className="single-contact-item wow fadeInUp" data-wow-delay=".2s">
                    <span className="circle-icon">
                      <i className="ri-map-pin-line"></i>
                    </span>
                    <div>
                      <h3>{translate(lang, 'contact.officeLocation')}</h3>
                      <p>{translate(lang, 'contact.officeLocationValue')}</p>
                    </div>
                  </div>
                  <div className="single-contact-item wow fadeInUp" data-wow-delay=".4s">
                    <span className="circle-icon">
                      <i className="ri-headphone-line"></i>
                    </span>
                    <div>
                      <h3>{translate(lang, 'contact.contactNumber')}</h3>
                      <p>{translate(lang, 'contact.contactNumberValue')}</p>
                    </div>
                  </div>
                  <div className="single-contact-item wow fadeInUp" data-wow-delay=".6s">
                    <span className="circle-icon">
                      <i className="ri-mail-line"></i>
                    </span>
                    <div>
                      <h3>{translate(lang, 'contact.emailAddress')}</h3>
                      <p>{translate(lang, 'contact.emailAddressValue')}</p>
                    </div>
                  </div>
                </div>

                <div className="contact-socials wow fadeInUp" data-wow-delay=".8s">
                  <h3>{translate(lang, 'contact.followMe')}</h3>
                  <ul className="social-links">
                    <li>
                      <a
                        href="https://www.linkedin.com/in/noah-toffa/"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <i className="ri-linkedin-fill"></i>
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://github.com/nnoah29"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <i className="ri-github-line"></i>
                      </a>
                    </li>
                    <li>
                      <a href="https://x.com/nnnoah29" target="_blank" rel="noopener noreferrer">
                        <i className="ri-twitter-x-line"></i>
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://www.instagram.com/_iam_nnoah/"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <i className="ri-instagram-line"></i>
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://web.facebook.com/arie.noah.666793"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <i className="ri-facebook-circle-fill"></i>
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://wa.me/2290142083553"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <i className="ri-whatsapp-line"></i>
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="contact-form-wrapper wow fadeInUp delay-0-4s">
                <form id="contactForm" className="modern-contact-form" onSubmit={onSubmit}>
                  <h3 className="form-title">{translate(lang, 'contact.form.title')}</h3>
                  <div className="row">
                    <div className="col-md-6">
                      <div className="form-group">
                        <input
                          type="text"
                          id="name"
                          name="name"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="form-control"
                          placeholder=" "
                          required
                        />
                        <label htmlFor="name">{translate(lang, 'contact.form.fullName')}</label>
                        <span className="focus-border"></span>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="form-group">
                        <input
                          type="email"
                          id="email"
                          name="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="form-control"
                          placeholder=" "
                          required
                        />
                        <label htmlFor="email">{translate(lang, 'contact.form.emailAddress')}</label>
                        <span className="focus-border"></span>
                      </div>
                    </div>
                    <div className="col-md-12">
                      <div className="form-group">
                        <input
                          type="text"
                          id="subject"
                          name="subject"
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          className="form-control"
                          placeholder=" "
                          required
                        />
                        <label htmlFor="subject">{translate(lang, 'contact.form.subject')}</label>
                        <span className="focus-border"></span>
                      </div>
                    </div>
                    <div className="col-md-12">
                      <div className="form-group">
                        <textarea
                          name="message"
                          id="message"
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          className="form-control"
                          rows={4}
                          placeholder=" "
                          required
                        />
                        <label htmlFor="message">{translate(lang, 'contact.form.message')}</label>
                        <span className="focus-border"></span>
                      </div>
                    </div>
                    <div className="col-md-12 mt-3">
                      <button
                        type="submit"
                        className="magnetic-btn"
                        disabled={status === 'loading' || isInvalid}
                      >
                        <span className="btn-text">
                          {status === 'loading'
                            ? translate(lang, 'contact.form.sending')
                            : translate(lang, 'contact.form.sendButton')}
                        </span>
                        <span className="btn-icon">
                          <i className="ri-arrow-right-up-line"></i>
                        </span>
                      </button>

                      {status === 'success' && (
                        <div className="mt-3 form-alert alert-success">
                          {translate(lang, 'contact.form.success')}
                        </div>
                      )}
                      {status === 'error' && (
                        <div className="mt-3 form-alert alert-error">
                          {translate(lang, 'contact.form.error')}
                        </div>
                      )}
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
