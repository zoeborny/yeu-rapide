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

function waitFor(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function selectVoyageUi(label: string) {
  const select = [...document.querySelectorAll<HTMLSelectElement>('select')].find((node) =>
    [...node.options].some((option) => option.text.trim() === label),
  );
  if (!select) throw new Error(`Voyage control not found: ${label}`);
  const option = [...select.options].find((node) => node.text.trim() === label);
  select.value = option?.value ?? '';
  select.dispatchEvent(new Event('change', { bubbles: true }));
  await waitFor(1200);
}

async function selectDateUi(date: string) {
  const day = String(Number(date.slice(-2)));
  await waitFor(1000);
  const target = [...document.querySelectorAll<HTMLElement>('table a')].find(
    (node) => node.textContent?.trim() === day,
  );
  if (!target) throw new Error(`Date control not found: ${date}`);
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await waitFor(1200);
}

async function selectScheduleUi(departureTime: string) {
  const normalized = departureTime.replace(':', '').padStart(4, '0');
  const display = `${normalized.slice(0, 2)}h${normalized.slice(2)}`;
  await waitFor(800);
  const cards = [...document.querySelectorAll<HTMLElement>('.template-passage')].filter(
    (node) => getComputedStyle(node).display !== 'none',
  );
  const card = cards.find((node) => node.textContent?.includes(display));
  if (!card) throw new Error(`Schedule control not found: ${display}`);
  card.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await waitFor(1500);
}

async function openPrestationsUi() {
  await waitFor(800);
  const heading = [...document.querySelectorAll<HTMLElement>('h2')].find((node) =>
    node.textContent?.includes('Choisissez vos prestations'),
  );
  heading?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await waitFor(1200);
}

async function fillProfileUi(profile: Profile) {
  const setValue = (
    element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
    value: string,
  ) => {
    element.value = value;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const controls = [
    ...document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      'input,select,textarea',
    ),
  ];
  const find = (patterns: string[]) =>
    controls.find((node) => {
      const text =
        `${node.id} ${node.name ?? ''} ${node.getAttribute('placeholder') ?? ''}`.toLowerCase();
      return patterns.some((pattern) => text.includes(pattern));
    });

  const civility = find(['civilite', 'civilité']);
  if (civility instanceof HTMLSelectElement) setValue(civility, profile.civility);
  const last = find(['nom', 'lastname']);
  if (last) setValue(last, profile.lastName);
  const first = find(['prenom', 'prénom', 'firstname']);
  if (first) setValue(first, profile.firstName);
  const email = find(['email', 'mail']);
  if (email) setValue(email, profile.email);
  const mobile = find(['mobile', 'telephone', 'téléphone', 'tel']);
  if (mobile) setValue(mobile, profile.mobile);
  const address = find(['adresse1', 'address1', 'adresse']);
  if (address) setValue(address, profile.address1);
  const postal = find(['cp', 'postal']);
  if (postal) setValue(postal, profile.postalCode);
  const city = find(['ville', 'city']);
  if (city) setValue(city, profile.city);
  const country = find(['pays', 'country']);
  if (country) setValue(country, profile.country);
}

async function main() {
  const intent = intentFromHash(location.hash);
  if (!intent) return; // nothing to do: normal visit
  const profile = await loadProfile();
  try {
    const routeLabel =
      intent.routeId === 'yeu-fromentine'
        ? 'Trajet Simple départ Yeu'
        : 'Trajet Simple départ Fromentine';
    await selectVoyageUi(routeLabel);
    await selectDateUi(intent.date);
    await prepareBooking(intent, profile, {
      origin: location.origin,
      onStep: (s) => banner(`Yeu Rapide: ${s}…`),
    });
    await selectScheduleUi(intent.departureTime);
    await openPrestationsUi();
    if (profile) {
      await fillProfileUi(profile);
    }
    history.replaceState(null, '', location.pathname + location.search);
    banner('Yeu Rapide: prefilling complete. Reloading the official reservation…');
    location.reload();
  } catch (e) {
    banner(`Yeu Rapide: ${(e as Error).message}`, true);
  }
}

void main();
