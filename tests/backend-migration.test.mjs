import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..');

let tmpDir;
let linkedinPost;
let siteContentCatalog;
let validation;
let firestoreRest;
let stores;
let firestoreAssets;

function transpileFile(relPath, outName, replacements = []) {
  let source = fs.readFileSync(path.join(root, relPath), 'utf8');
  for (const [pattern, target] of replacements) {
    source = source.replace(pattern, target);
  }
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const outFile = path.join(tmpDir, outName);
  fs.writeFileSync(outFile, compiled.outputText, 'utf8');
  return import(pathToFileURL(outFile).href);
}

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nnoah-backend-test-'));
  linkedinPost = await transpileFile('src/lib/backend/linkedinPost.ts', 'linkedinPost.mjs');
  siteContentCatalog = await transpileFile(
    'src/lib/backend/siteContentCatalog.ts',
    'siteContentCatalog.mjs',
    [
      [
        /import frJson from '@\/i18n\/fr\.json';/,
        `const frJson = ${fs.readFileSync(path.join(root, 'src/i18n/fr.json'), 'utf8')};`,
      ],
    ]
  );
  validation = await transpileFile('src/lib/backend/validation.ts', 'validation.mjs', [
    [/from '\.\/linkedinPost'/, "from './linkedinPost.mjs'"],
  ]);
  firestoreRest = await transpileFile('src/lib/backend/firestoreRest.ts', 'firestoreRest.mjs', [
    [
      /import firebaseConfig from '@\/lib\/admin\/firebase-applet-config\.json';/,
      `const firebaseConfig = ${fs.readFileSync(path.join(root, 'src/lib/admin/firebase-applet-config.json'), 'utf8')};`,
    ],
  ]);
  stores = await transpileFile('src/lib/backend/stores.ts', 'stores.mjs');
  firestoreAssets = await transpileFile(
    'src/lib/backend/firestoreAssets.ts',
    'firestoreAssets.mjs',
    [[/from '\.\/firestoreRest'/, "from './firestoreRest.mjs'"]]
  );
});

after(() => {
  if (tmpDir) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

describe('LinkedIn URL validation & HTML parsing', () => {
  it('accepts https linkedin.com URLs and extracts numeric post id', () => {
    const url = 'https://www.linkedin.com/posts/noah-toffa_activity-7261234567890123456-AbCd';
    assert.equal(linkedinPost.validatePostUrl(url), url);
    assert.equal(linkedinPost.extractPostId(url), '7261234567890123456');
  });

  it('rejects non-LinkedIn hosts, http URLs, credentials, and missing ids', () => {
    assert.throws(() => linkedinPost.validatePostUrl('http://linkedin.com/posts/a'), /https/);
    assert.throws(() => linkedinPost.validatePostUrl('https://evil-linkedin.com/posts/a'), /linkedin\.com/);
    assert.throws(() => linkedinPost.validatePostUrl('https://user@www.linkedin.com/posts/a'), /https/);
    assert.throws(() => linkedinPost.extractPostId('https://www.linkedin.com/in/noah-toffa/'), /Identifiant/);
  });

  it('extracts articleBody, datePublished, and og:image from LinkedIn HTML', () => {
    const html = `
      <html>
        <head>
          <meta property="og:image" content="https://media.licdn.com/img.jpg?a=1&amp;b=2">
          <script type="application/ld+json">
            {"@context":"https://schema.org","articleBody":"  Nouveau projet Rust  ","datePublished":"2026-11-15T10:00:00Z"}
          </script>
        </head>
      </html>
    `;
    const parsed = linkedinPost.parsePostHtml(html);
    assert.deepEqual(parsed, {
      text: 'Nouveau projet Rust',
      created_at: '2026-11-15T10:00:00Z',
      image_url: 'https://media.licdn.com/img.jpg?a=1&b=2',
    });
  });
});

describe('site content catalog & overrides', () => {
  it('includes all portfolio keys across sections and ignores unknown stored keys', () => {
    const keys = siteContentCatalog.editableKeys();
    assert.ok(keys.has('hero.title'));
    assert.ok(keys.has('nav.blog'));
    assert.ok(keys.has('blog.title'));
    assert.ok(keys.has('contact.emailAddressValue'));
    assert.ok(keys.has('services.systemsProgramming.title'));
    assert.equal(keys.has('unknown.key'), false);

    const grouped = siteContentCatalog.textsByLanguage([
      { key: 'hero.title', fr: 'Ingénieur', en: '' },
      { key: 'unknown.key', fr: 'Pirate', en: 'Hack' },
    ]);
    assert.deepEqual(grouped, {
      fr: { 'hero.title': 'Ingénieur' },
      en: {},
    });
  });
});

describe('backend payload validation', () => {
  it('validates post, testimonial, and reorder payloads cleanly', () => {
    const post = validation.validatePostBody({
      url: 'https://www.linkedin.com/feed/update/urn:li:activity:7000000000000000001/',
      text: 'Hello LinkedIn',
      image_url: 'https://cdn.example.com/pic.png',
      created_at: '',
    });
    assert.equal(post.id, '7000000000000000001');
    assert.equal(post.text, 'Hello LinkedIn');
    assert.match(post.created_at, /^\d{4}-\d{2}-\d{2}T/);

    assert.throws(
      () => validation.checkImageUrl('javascript:alert(1)'),
      /URL http\(s\)/
    );

    const testi = validation.validateTestimonialBody({
      quote: 'Super travail',
      author: 'Léa',
    });
    assert.deepEqual(testi, {
      quote: 'Super travail',
      quote_en: null,
      author: 'Léa',
      role: '',
      company: '',
      image_url: null,
    });
  });
});

describe('Firestore REST document decoding & ordering', () => {
  it('decodes Firestore typed fields and sorts positioned rows properly', () => {
    const decoded = firestoreRest.decodeFirestoreDocument({
      name: 'projects/nnoah29-portfolio/databases/(default)/documents/linkedin_posts/726000',
      fields: {
        url: { stringValue: 'https://www.linkedin.com/posts/test' },
        text: { stringValue: 'Mon post' },
        image_url: { nullValue: null },
        position: { integerValue: '-2' },
        created_at: { stringValue: '2026-12-01T00:00:00Z' },
      },
    });
    assert.deepEqual(decoded, {
      id: '726000',
      url: 'https://www.linkedin.com/posts/test',
      text: 'Mon post',
      image_url: null,
      position: -2,
      created_at: '2026-12-01T00:00:00Z',
    });

    const sorted = stores.sortPositionedRows([
      { id: 'b', position: 1, created_at: '2026-12-10T00:00:00Z' },
      { id: 'a', position: 0, created_at: '2026-12-01T00:00:00Z' },
      { id: 'c', position: 0, created_at: '2026-12-15T00:00:00Z' },
    ]);
    assert.deepEqual(
      sorted.map((x) => x.id),
      ['c', 'a', 'b']
    );
  });
});

describe('Firestore chunked site assets (CV & Photo)', () => {
  it('splits base64 into chunks, decodes metadata, and reassembles binary cleanly', () => {
    const original = Buffer.from('%PDF-1.7 test content for CV upload and photo storage!');
    const b64 = original.toString('base64');
    const chunks = firestoreAssets.splitBase64Chunks(b64, 16);
    assert.ok(chunks.length > 1);

    const meta = firestoreAssets.decodeAssetMeta({
      kind: 'cv',
      fileName: 'mon_cv.pdf',
      contentType: 'application/pdf',
      sizeBytes: original.byteLength,
      chunkCount: chunks.length,
      updatedAt: '2026-12-16T20:00:00.000Z',
    });
    assert.ok(meta);
    assert.equal(meta.fileName, 'mon_cv.pdf');

    const docs = chunks
      .map((data, index) => ({ id: String(index), index, data }))
      .reverse(); // verify ordering by index regardless of Firestore order
    const reassembled = firestoreAssets.assembleAssetBuffer(meta, docs);
    assert.deepEqual(reassembled, original);
  });
});
