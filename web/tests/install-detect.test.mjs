import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStandalone, isIos, isInApp, isSafariMac, isFirefoxDesktop, installKind } from '../src/install-detect.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const IPAD_NEW = { ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', platform: 'MacIntel', maxTouchPoints: 5 };
const ZALO = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1 Zalo/1.0';
const FB = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/1.0]';
const SAFARI_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const FF = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0';
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const EDGE_AND = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 EdgA/131.0.0.0';

test('standalone ẩn nút cài', () => {
  assert.equal(isStandalone({ displayMode: 'standalone' }), true);
  assert.equal(isStandalone({ standalone: true, displayMode: 'browser' }), true);
  assert.equal(isStandalone({ referrer: 'android-app://com.android.chrome' }), true);
  assert.equal(isStandalone({ displayMode: 'browser', standalone: false, referrer: '' }), false);
  assert.equal(installKind({ displayMode: 'standalone', hasPrompt: true }), 'standalone');
});
test('iPhone / iPadOS', () => {
  assert.equal(isIos(IPHONE), true);
  assert.equal(isIos(IPAD_NEW.ua, IPAD_NEW), true);
  assert.equal(isIos(SAFARI_MAC, { platform: 'MacIntel', maxTouchPoints: 0 }), false);
  assert.equal(installKind({ ua: IPHONE }), 'ios');
});
test('trình duyệt trong Zalo / Facebook', () => {
  assert.equal(isInApp(ZALO), true);
  assert.equal(isInApp(FB), true);
  assert.equal(isInApp(IPHONE), false);
  assert.equal(installKind({ ua: ZALO }), 'inapp');
  assert.equal(installKind({ ua: FB }), 'inapp');
});
test('Safari macOS và Firefox máy tính → hướng dẫn, không phải prompt gốc', () => {
  assert.equal(isSafariMac(SAFARI_MAC, { platform: 'MacIntel', maxTouchPoints: 0 }), true);
  assert.equal(isFirefoxDesktop(FF), true);
  assert.equal(installKind({ ua: SAFARI_MAC, platform: 'MacIntel', maxTouchPoints: 0 }), 'safari-mac');
  assert.equal(installKind({ ua: FF }), 'firefox');
});
test('Chrome / Edge: menu khi chưa có prompt, native khi đã bắt beforeinstallprompt', () => {
  assert.equal(installKind({ ua: CHROME }), 'menu');
  assert.equal(installKind({ ua: EDGE_AND, hasPrompt: true }), 'native');
  // prompt có thì luôn ưu tiên native, kể cả iPhone (phòng khi iOS sau này hỗ trợ)
  assert.equal(installKind({ ua: IPHONE, hasPrompt: true }), 'native');
});
