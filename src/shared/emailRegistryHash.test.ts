import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  EMAIL_REGISTRY_PREFIX,
  LEGACY_DELETED_EMAIL_HASHES,
  computeEmailRegistryId,
  isLegacyDeletedEmailHash,
  isValidEmailRegistryId,
  normalizeRegistryEmail,
} from './emailRegistryHash';

test('normalizeRegistryEmail trims whitespace and lowercases consistently', () => {
  assert.equal(normalizeRegistryEmail('  User.Name@Example.COM \n'), 'user.name@example.com');
  assert.equal(normalizeRegistryEmail(''), '');
});

test('computeEmailRegistryId matches Node SHA-256 hex digest with domain prefix', () => {
  const raw = '  Pengguna@ArthaDigital.co.id ';
  const expected = createHash('sha256')
    .update(`${EMAIL_REGISTRY_PREFIX}pengguna@arthadigital.co.id`, 'utf8')
    .digest('hex');

  const actual = computeEmailRegistryId(raw);
  assert.equal(actual, expected);
  assert.equal(actual, computeEmailRegistryId('pengguna@arthadigital.co.id'));
  assert.equal(isValidEmailRegistryId(actual), true);
});

test('computeEmailRegistryId and isValidEmailRegistryId reject invalid inputs', () => {
  assert.equal(computeEmailRegistryId(''), '');
  assert.equal(computeEmailRegistryId('not-an-email'), '');
  assert.equal(isValidEmailRegistryId(''), false);
  assert.equal(isValidEmailRegistryId('ABCDEF'.repeat(10) + '1234'), false);
  assert.equal(isValidEmailRegistryId('g'.repeat(64)), false);
  assert.equal(isValidEmailRegistryId('a'.repeat(63)), false);
});

test('isLegacyDeletedEmailHash matches only valid blocked SHA-256 digests', () => {
  for (const hash of LEGACY_DELETED_EMAIL_HASHES) {
    assert.equal(isValidEmailRegistryId(hash), true);
    assert.equal(isLegacyDeletedEmailHash(hash), true);
  }
  assert.equal(isLegacyDeletedEmailHash(computeEmailRegistryId('active@example.com')), false);
  assert.equal(isLegacyDeletedEmailHash('not-a-hash'), false);
});

