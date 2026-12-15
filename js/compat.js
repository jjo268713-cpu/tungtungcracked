// Pure compatibility helpers. Kept free of DOM APIs so the logic can be unit-tested.

export const RELEASE = Object.freeze({
  mobile: '1.3.3',
  pc: '1.9.2',
  verifiedOn: '2026-12-15'
});

const PLATFORM_INFO = Object.freeze({
  chromeos: {
    id: 'chromeos',
    label: 'ChromeOS',
    canInstallApk: true,
    method: 'files',
    title: 'ChromeOS detected',
    detail:
      'Check Settings → Apps for Google Play Store. If it is present, install the APK with the Files app. If the installer is blocked, see the ADB steps; if Android apps are unavailable entirely, use another Android device.'
  },
  android: {
    id: 'android',
    label: 'Android',
    canInstallApk: true,
    method: 'direct',
    title: 'Android device detected',
    detail:
      'You can install the APK directly. Allow installs from your browser or Files app, then open the downloaded file.'
  },
  ios: {
    id: 'ios',
    label: 'iOS / iPadOS',
    canInstallApk: false,
    method: 'none',
    title: 'iOS detected — not supported',
    detail:
      'There is no official Granny Legacy Mobile build for iOS. An Android APK cannot be installed on iPhone or iPad.'
  },
  desktop: {
    id: 'desktop',
    label: 'Desktop',
    canInstallApk: false,
    method: 'emulator',
    title: 'Desktop browser detected',
    detail:
      'APKs are Android packages and won’t run natively in Windows, macOS, or Linux browsers. Use an Android device or a separate Android emulator.'
  },
  unknown: {
    id: 'unknown',
    label: 'Device not recognized',
    canInstallApk: null,
    method: 'check',
    title: 'Checking the install path',
    detail:
      'The steps below cover Chromebooks with Android app support and Android phones or tablets. If your device is different, check the FAQ before downloading.'
  }
});

export function detectPlatform(userAgent = '') {
  const ua = String(userAgent || '');
  if (/CrOS|Chrome OS/i.test(ua)) {
    return { ...PLATFORM_INFO.chromeos };
  }
  if (/Android/i.test(ua)) {
    return { ...PLATFORM_INFO.android };
  }
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return { ...PLATFORM_INFO.ios };
  }
  if (/Windows|Macintosh|Linux|X11/i.test(ua)) {
    return { ...PLATFORM_INFO.desktop };
  }
  return { ...PLATFORM_INFO.unknown };
}

export function recommendationFor(platformId) {
  return PLATFORM_INFO[platformId] || PLATFORM_INFO.unknown;
}

export function compareVersions(a = '', b = '') {
  const left = String(a).trim().replace(/^v/i, '').split(/[.-]/).map((part) => Number.parseInt(part, 10));
  const right = String(b).trim().replace(/^v/i, '').split(/[.-]/).map((part) => Number.parseInt(part, 10));
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    const l = Number.isFinite(left[i]) ? left[i] : 0;
    const r = Number.isFinite(right[i]) ? right[i] : 0;
    if (l > r) return 1;
    if (l < r) return -1;
  }
  return 0;
}

export function isApkFileName(name = '') {
  return /\.apk$/i.test(String(name));
}

export function formatMegabytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '';
  return `${Math.round(value / (1024 * 1024))} MB`;
}
