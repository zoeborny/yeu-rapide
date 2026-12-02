import { intentFromHash } from '@yeu-rapide/core';
import type { Profile } from '@yeu-rapide/core';
import { prepareBooking } from '@yeu-rapide/yeu-continent';

declare const chrome: any;
declare global {
  interface Window {
    __YR_PROFILE__?: Profile;
  }
}

function banner(text: string, isError = false) {
  let el = document.getElementById('yr-banner');
  if (!el) {
    el = document.createElement('div');
    el.id = 'yr-banner';
    el.style.cssText =
      'position:fixed;top:0;left:0;right:0;z-index:99999;padding:10px;font:14px sans-serif;color:#fff;text-align:center';
    document.body.appendChild(el);
  }
  el.style.background = isError ? '#b3261e' : '#0b5cab';
  el.textContent = text;
}

async function loadProfile(): Promise<Profile | null> {
  if (window.__YR_PROFILE__) return window.__YR_PROFILE__; // bookmarklet
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const { profile } = await chrome.storage.local.get('profile'); // extension
    return (profile as Profile) ?? null;
  }
  return null;
}

async function main() {
  const intent = intentFromHash(location.hash);
  if (!intent) return; // nothing to do: normal visit
  const profile = await loadProfile();
  try {
    await prepareBooking(intent, profile, {
      origin: location.origin,
      onStep: (s) => banner(`Yeu Rapide: ${s}…`),
    });
    history.replaceState(null, '', location.pathname + location.search);
    banner('Yeu Rapide: prefilling complete. Reloading the official reservation…');
    location.reload();
  } catch (e) {
    banner(`Yeu Rapide: ${(e as Error).message}`, true);
  }
}

void main();
