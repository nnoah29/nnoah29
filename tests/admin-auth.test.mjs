import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..');
const authCorePath = path.join(root, 'src/lib/admin/authCore.ts');

let tmpDir;
let authCore;

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nnoah-auth-test-'));
  const source = fs.readFileSync(authCorePath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const outFile = path.join(tmpDir, 'authCore.mjs');
  fs.writeFileSync(outFile, compiled.outputText, 'utf8');
  authCore = await import(pathToFileURL(outFile).href);
});

after(() => {
  if (tmpDir) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

function signTestJwt({ header, payload, privateKey }) {
  const h = Buffer.from(JSON.stringify(header)).toString('base64url');
  const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${h}.${p}`);
  const sig = signer.sign(privateKey).toString('base64url');
  return `${h}.${p}.${sig}`;
}

describe('admin allowlist', () => {
  it('fails closed when allowlist is missing or empty', () => {
    assert.equal(authCore.isAllowedAdminEmail('toffanoah@gmail.com', undefined), false);
    assert.equal(authCore.isAllowedAdminEmail('toffanoah@gmail.com', '   '), false);
  });

  it('allows only explicitly listed emails (case-insensitive)', () => {
    const allowed = 'toffanoah@gmail.com';
    assert.equal(authCore.isAllowedAdminEmail('toffanoah@gmail.com', allowed), true);
    assert.equal(authCore.isAllowedAdminEmail(' Toffanoah@GMAIL.com ', allowed), true);
    assert.equal(authCore.isAllowedAdminEmail('other@gmail.com', allowed), false);
    assert.equal(authCore.isAllowedAdminEmail('iam@toffanoah.com', allowed), false);
    assert.equal(authCore.isAllowedAdminEmail(null, allowed), false);
  });
});

describe('admin session HMAC tokens', () => {
  const secret = '0123456789abcdef0123456789abcdef';
  const allowed = 'toffanoah@gmail.com';
  const now = 1_700_000_000;

  it('signs and verifies a valid session token', () => {
    const token = authCore.signSessionToken(
      { email: 'Toffanoah@gmail.com', uid: 'uid-123' },
      secret,
      now,
      3600
    );
    const verified = authCore.verifySessionToken(token, secret, allowed, now + 100);
    assert.deepEqual(verified, {
      email: 'toffanoah@gmail.com',
      uid: 'uid-123',
      iat: now,
      exp: now + 3600,
    });
  });

  it('rejects expired, tampered, wrong-secret, or unallowlisted tokens', () => {
    const token = authCore.signSessionToken(
      { email: 'toffanoah@gmail.com', uid: 'uid-123' },
      secret,
      now,
      60
    );
    assert.equal(authCore.verifySessionToken(token, secret, allowed, now + 61), null);
    assert.equal(authCore.verifySessionToken(`${token}x`, secret, allowed, now + 10), null);
    assert.equal(
      authCore.verifySessionToken(token, 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', allowed, now + 10),
      null
    );
    assert.equal(authCore.verifySessionToken(token, secret, 'someoneelse@gmail.com', now + 10), null);
  });
});

describe('Firebase ID token verification', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const certs = { 'kid-1': publicPem };
  const projectId = 'kempt-theme-vvg3r';
  const now = 1_700_000_000;

  const basePayload = {
    aud: projectId,
    iss: `https://securetoken.google.com/${projectId}`,
    sub: 'firebase-uid-1',
    iat: now - 10,
    auth_time: now - 10,
    exp: now + 3600,
    email: 'toffanoah@gmail.com',
    email_verified: true,
  };

  it('accepts a valid RS256 Firebase ID token', () => {
    const jwt = signTestJwt({
      header: { alg: 'RS256', kid: 'kid-1' },
      payload: basePayload,
      privateKey,
    });
    const verified = authCore.verifyJwtWithCerts(jwt, certs, projectId, now);
    assert.deepEqual(verified, {
      uid: 'firebase-uid-1',
      email: 'toffanoah@gmail.com',
    });
  });

  it('rejects unverified emails, wrong audience, expired tokens, and missing kids', () => {
    const unverifiedJwt = signTestJwt({
      header: { alg: 'RS256', kid: 'kid-1' },
      payload: { ...basePayload, email_verified: false },
      privateKey,
    });
    assert.throws(
      () => authCore.verifyJwtWithCerts(unverifiedJwt, certs, projectId, now),
      /non vérifiée/
    );

    const wrongAudJwt = signTestJwt({
      header: { alg: 'RS256', kid: 'kid-1' },
      payload: { ...basePayload, aud: 'other-project' },
      privateKey,
    });
    assert.throws(
      () => authCore.verifyJwtWithCerts(wrongAudJwt, certs, projectId, now),
      /audience/
    );

    const expiredJwt = signTestJwt({
      header: { alg: 'RS256', kid: 'kid-1' },
      payload: { ...basePayload, exp: now - 1 },
      privateKey,
    });
    assert.throws(
      () => authCore.verifyJwtWithCerts(expiredJwt, certs, projectId, now),
      /expiré/
    );

    const unknownKidJwt = signTestJwt({
      header: { alg: 'RS256', kid: 'kid-missing' },
      payload: basePayload,
      privateKey,
    });
    assert.throws(
      () => authCore.verifyJwtWithCerts(unknownKidJwt, certs, projectId, now),
      /CERT_NOT_FOUND/
    );
  });
});
