/** Nhận diện thiết bị / trình duyệt để chọn cách cài PWA. Hàm thuần, dễ kiểm thử. */
export function isStandalone({ standalone, displayMode, referrer } = {}) {
  const dm = displayMode ?? (typeof matchMedia === 'function'
    ? (matchMedia('(display-mode: standalone)').matches && 'standalone')
      || (matchMedia('(display-mode: fullscreen)').matches && 'fullscreen')
      || (matchMedia('(display-mode: minimal-ui)').matches && 'minimal-ui')
      || 'browser'
    : 'browser');
  if (dm === 'standalone' || dm === 'fullscreen' || dm === 'minimal-ui') return true;
  if (standalone ?? (typeof navigator !== 'undefined' && navigator.standalone)) return true;
  const ref = referrer ?? (typeof document !== 'undefined' ? document.referrer : '');
  return String(ref).startsWith('android-app://');
}

export function isIos(ua, { platform, maxTouchPoints } = {}) {
  ua = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (/iPad|iPhone|iPod/i.test(ua)) return true;
  // iPadOS 13+ giả dạng Macintosh
  const plat = platform ?? (typeof navigator !== 'undefined' ? navigator.platform : '');
  const mt = maxTouchPoints ?? (typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0);
  return plat === 'MacIntel' && mt > 1;
}

export function isInApp(ua) {
  ua = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (/FBAN|FBAV|FB_IAB|FBIOS|FBLite|Instagram|Zalo|MicroMessenger|TikTok|Bytedance|Snapchat|Line\/|Twitter|Pinterest|LinkedInApp|GSA\//i.test(ua)) return true;
  // Android WebView (không phải Chrome thường)
  if (/Android/i.test(ua) && /(\sWV|; wv)/i.test(ua)) return true;
  return false;
}

export function isSafariMac(ua, opts = {}) {
  ua = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (isIos(ua, opts)) return false;
  const isMac = /Macintosh|Mac OS X/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|CriOS|FxiOS|EdgiOS/i.test(ua);
  return isMac && isSafari;
}

export function isFirefoxDesktop(ua) {
  ua = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  return /Firefox/i.test(ua) && !/Android|iPhone|iPad|Mobile/i.test(ua);
}

/**
 * kind: standalone | native | ios | inapp | safari-mac | firefox | menu
 * `native` khi đã bắt được sự kiện beforeinstallprompt (Chrome/Edge/Android).
 */
export function installKind({ ua, hasPrompt, ...rest } = {}) {
  if (isStandalone(rest)) return 'standalone';
  if (hasPrompt) return 'native';
  ua = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (isInApp(ua)) return 'inapp';
  if (isIos(ua, rest)) return 'ios';
  if (isSafariMac(ua, rest)) return 'safari-mac';
  if (isFirefoxDesktop(ua)) return 'firefox';
  return 'menu';
}
