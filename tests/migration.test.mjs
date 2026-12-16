import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

// Import compiled logic or test equivalent expressions + assets/routes
const en = JSON.parse(fs.readFileSync(path.join(root, 'src/i18n/en.json'), 'utf8'));
const fr = JSON.parse(fs.readFileSync(path.join(root, 'src/i18n/fr.json'), 'utf8'));

function flattenKeys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) => {
    const full = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' ? flattenKeys(v, full) : [full];
  });
}

describe('i18n parity', () => {
  it('keeps identical translation keys between en and fr', () => {
    assert.deepEqual(flattenKeys(en).sort(), flattenKeys(fr).sort());
  });
});

describe('mira-release parity', () => {
  const miraReleaseSrc = fs.readFileSync(path.join(root, 'src/lib/mira-release.ts'), 'utf8');

  it('keeps fallback version 2.3.0 and GitHub Pages demo URL', () => {
    assert.match(miraReleaseSrc, /FALLBACK_VERSION = '2\.3\.0'/);
    assert.match(miraReleaseSrc, /DEMO_URL = 'https:\/\/nnoah29\.github\.io\/MIRA\/'/);
  });
});

describe('public assets', () => {
  it('includes all required images, fonts, scripts, and CV', () => {
    const required = [
      'public/favicon.png',
      'public/sitemap.xml',
      'public/assets/images/logo.webp',
      'public/assets/images/favicon.png',
      'public/assets/images/about/me_nb.webp',
      'public/assets/cv_noah_toffa_fr.pdf',
      'public/assets/mira/img/mira-app.webp',
      'public/assets/mira/img/mira-ai-settings.png',
      'public/assets/mira/fonts/Anton-Regular.ttf',
      'public/assets/js/gsap.min.js',
      'public/assets/js/ScrollTrigger.min.js',
      'public/assets/js/lenis.js',
      'public/assets/js/wow.min.js',
    ];
    for (const rel of required) {
      assert.ok(fs.existsSync(path.join(root, rel)), `Missing asset: ${rel}`);
    }
  });
});
