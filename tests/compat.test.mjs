import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RELEASE,
  compareVersions,
  detectPlatform,
  formatMegabytes,
  isApkFileName,
  recommendationFor
} from '../js/compat.js';

const CHROMEOS_UA =
  'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const DESKTOP_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

test('detects ChromeOS before generic Linux', () => {
  const platform = detectPlatform(CHROMEOS_UA);
  assert.equal(platform.id, 'chromeos');
  assert.equal(platform.label, 'ChromeOS');
  assert.equal(platform.canInstallApk, true);
  assert.equal(recommendationFor('chromeos').method, 'files');
});

test('detects Android', () => {
  const platform = detectPlatform(ANDROID_UA);
  assert.equal(platform.id, 'android');
  assert.equal(platform.canInstallApk, true);
  assert.equal(platform.method, 'direct');
});

test('detects iOS and marks it unsupported', () => {
  const platform = detectPlatform(IOS_UA);
  assert.equal(platform.id, 'ios');
  assert.equal(platform.canInstallApk, false);
  assert.match(platform.title, /not supported/i);
});

test('detects desktop browsers', () => {
  const platform = detectPlatform(DESKTOP_UA);
  assert.equal(platform.id, 'desktop');
  assert.equal(platform.canInstallApk, false);
});

test('falls back safely for unknown user agents', () => {
  const platform = detectPlatform('SomeUnknownBrowser/1.0');
  assert.equal(platform.id, 'unknown');
  assert.equal(platform.canInstallApk, null);
});

test('compares numeric version segments correctly', () => {
  assert.equal(compareVersions('1.3.3', '1.3.3'), 0);
  assert.equal(compareVersions('1.3.10', '1.3.3') > 0, true);
  assert.equal(compareVersions('1.9.2', '1.10.0') < 0, true);
  assert.equal(compareVersions('v1.3.3', '1.3.2') > 0, true);
});

test('recognises APK filenames', () => {
  assert.equal(isApkFileName('granny-legacy-v1.3.3.apk'), true);
  assert.equal(isApkFileName('GrannyLegacy.APK'), true);
  assert.equal(isApkFileName('granny-legacy.zip'), false);
});

test('formats sizes for display', () => {
  assert.equal(formatMegabytes(200 * 1024 * 1024), '200 MB');
  assert.equal(formatMegabytes(0), '');
  assert.equal(formatMegabytes(Number.NaN), '');
});

test('release metadata is coherent', () => {
  assert.equal(RELEASE.mobile, '1.3.3');
  assert.equal(RELEASE.pc, '1.9.2');
  assert.equal(RELEASE.verifiedOn, '2026-12-15');
});
