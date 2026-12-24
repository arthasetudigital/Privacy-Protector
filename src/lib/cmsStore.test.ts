import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveCmsText,
  sanitizeCmsOverrides,
  sanitizeCmsValue,
} from './cmsStore';
import {
  countActiveShieldLayers,
  DEFAULT_SECURITY_SHIELD_SETTINGS,
  sanitizeShieldSettings,
} from './securityShieldStore';

test('Read-only saved copy overrides sanitize values and fall back cleanly', () => {
  const cleaned = sanitizeCmsValue('brandName', '  PT Artha\u0000Works  ');
  assert.equal(cleaned, 'PT Artha Works');

  const tooLong = sanitizeCmsValue('brandName', 'A'.repeat(200));
  assert.equal(tooLong.length, 60);

  const overrides = sanitizeCmsOverrides({
    brandName: 'Custom Brand',
    heroHeadline: 'Secure\nLine Two',
    unknownField: 'should-be-dropped',
  });
  assert.equal('unknownField' in overrides, false);
  assert.equal(resolveCmsText(overrides, 'brandName', 'Default'), 'Custom Brand');
  assert.equal(resolveCmsText(overrides, 'heroHeadline', 'Default'), 'Secure\nLine Two');
  assert.equal(resolveCmsText(overrides, 'tagline', 'Default Tagline'), 'Default Tagline');
});

test('Security shield defaults and sanitization enforce all protective layers always on', () => {
  assert.equal(DEFAULT_SECURITY_SHIELD_SETTINGS.antiScreenshotCurtain, true);
  assert.equal(DEFAULT_SECURITY_SHIELD_SETTINGS.blurOnFocusLoss, true);
  assert.equal(DEFAULT_SECURITY_SHIELD_SETTINGS.blockCopyAndContextMenu, true);
  assert.equal(DEFAULT_SECURITY_SHIELD_SETTINGS.blockDevToolsShortcuts, true);
  assert.equal(DEFAULT_SECURITY_SHIELD_SETTINGS.watermarkOverlay, true);
  assert.equal(DEFAULT_SECURITY_SHIELD_SETTINGS.doubleEscPanicLock, true);
  assert.equal(DEFAULT_SECURITY_SHIELD_SETTINGS.strongerWatermark, false);
  assert.equal(countActiveShieldLayers(DEFAULT_SECURITY_SHIELD_SETTINGS), 6);

  const forced = sanitizeShieldSettings({
    antiScreenshotCurtain: false,
    blurOnFocusLoss: false,
    blockCopyAndContextMenu: false,
    blockDevToolsShortcuts: false,
    watermarkOverlay: false,
    strongerWatermark: true,
    doubleEscPanicLock: false,
  });
  assert.equal(forced.antiScreenshotCurtain, true);
  assert.equal(forced.blurOnFocusLoss, true);
  assert.equal(forced.blockCopyAndContextMenu, true);
  assert.equal(forced.blockDevToolsShortcuts, true);
  assert.equal(forced.watermarkOverlay, true);
  assert.equal(forced.doubleEscPanicLock, true);
  assert.equal(forced.strongerWatermark, false);
  assert.equal(countActiveShieldLayers(forced), 6);
});
