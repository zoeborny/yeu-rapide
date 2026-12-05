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

async function waitForControls(timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (
      [...document.querySelectorAll<HTMLSelectElement>('select')].some((node) =>
        [...node.options].some((option) => option.text.includes('Trajet Simple')),
      )
    )
      return;
    await waitFor(250);
  }
}

async function selectVoyageUi(label: string) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const select = [...document.querySelectorAll<HTMLSelectElement>('select')].find((node) =>
      [...node.options].some((option) => option.text.trim() === label),
    );
    if (select) {
      const option = [...select.options].find((node) => node.text.trim() === label);
      select.value = option?.value ?? '';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      select.dispatchEvent(new Event('input', { bubbles: true }));
      const jquery = (window as any).jQuery ?? (window as any).$;
      jquery?.(select).trigger('change');
      await waitFor(1200);
      return;
    }
    await waitFor(500);
  }
  throw new Error(`Voyage control not found: ${label}`);
}

async function selectDateUi(date: string) {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(date);
  if (!match) throw new Error(`Invalid date: ${date}`);
  const year = match[1]!;
  const month = match[2]!;
  const dayText = match[3]!;
  const day = String(Number(dayText));
  await waitFor(1000);

  const yearSelect = document.querySelector<HTMLSelectElement>('select.ui-datepicker-year');
  if (yearSelect) {
    yearSelect.value = year;
    yearSelect.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const monthSelect = document.querySelector<HTMLSelectElement>('select.ui-datepicker-month');
  if (monthSelect) {
    monthSelect.value = String(Number(month) - 1);
    monthSelect.dispatchEvent(new Event('change', { bubbles: true }));
  }
  await waitFor(800);

  const target = [
    ...document.querySelectorAll<HTMLElement>('table.ui-datepicker-calendar td a'),
  ].find(
    (node) => node.textContent?.trim() === day && !node.closest('.ui-datepicker-unselectable'),
  );
  if (!target) throw new Error(`Date control not found: ${date}`);
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await waitFor(1200);
}

async function selectScheduleUi(departureTime: string) {
  const normalized = departureTime.replace(':', '').padStart(4, '0');
  const display = `${normalized.slice(0, 2)}h${normalized.slice(2)}`;

  for (let attempt = 0; attempt < 30; attempt++) {
    const cards = [...document.querySelectorAll<HTMLElement>('.template-passage')].filter(
      (node) => getComputedStyle(node).display !== 'none',
    );
    const cardIndex = cards.findIndex((node) => {
      const text = node.textContent?.replace(/\s+/g, ' ') ?? '';
      return text.includes(`à ${display}`);
    });
    if (cardIndex >= 0) {
      const digits = normalized;
      const horaire = {
        id_croisiere: '',
        heure_depart: String(Number(digits)),
        date_depart: '',
        code_gare_depart: '2',
        rang: cardIndex,
        libelle: '',
        texte_heure_depart: '',
        places_dispos: 0,
        prix_min: 0,
        prix_max: 0,
      };
      const card = cards[cardIndex];
      const hiddenId = card?.id.match(/_([0-9]+)$/)?.[1];
      if (hiddenId) horaire.rang = Number(hiddenId);
      const select = (window as any).selectionner_horaire;
      if (typeof select === 'function') {
        select(0, cardIndex, horaire, '');
      } else {
        card?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        const jquery = (window as any).jQuery ?? (window as any).$;
        jquery?.(card).trigger('click');
      }
      await waitFor(3000);
      return;
    }
    await waitFor(500);
  }
  throw new Error(`Schedule control not found: ${display}`);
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

async function addAdultPassengerUi() {
  await waitFor(1000);
  const trigger = document.querySelector<HTMLElement>('#ajoutVoyageur');
  if (!trigger) return;
  trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const jquery = (window as any).jQuery ?? (window as any).$;
  jquery?.(trigger).trigger('click');
  await waitFor(800);

  const adult = document.querySelector<HTMLElement>(
    '#passager_P_0, a.code_tarif_121, a.code_tarif_101',
  );
  if (!adult) throw new Error('Adult passenger tariff control not found');
  jquery?.(adult).trigger('click');
  await waitFor(1200);
}

async function resetOfficialCartUi() {
  const reset = [...document.querySelectorAll<HTMLButtonElement>('button')].find((node) =>
    node.textContent?.includes('Réinitialiser mes choix'),
  );
  if (reset) {
    reset.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await waitFor(1000);
  }

  const clearCart = [...document.querySelectorAll<HTMLButtonElement>('button')].find((node) =>
    node.textContent?.includes('Vider mon panier'),
  );
  if (clearCart) {
    clearCart.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await waitFor(1000);
  }
}

async function main() {
  banner('Yeu Rapide: helper loaded');
  const intent = intentFromHash(location.hash);
  if (!intent) return;
  banner(`Yeu Rapide: preparing ${intent.routeId} — ${intent.date} at ${intent.departureTime}`);
  await waitForControls();
  const profile = await loadProfile();
  try {
    await resetOfficialCartUi();
    const routeLabel =
      intent.routeId === 'yeu-fromentine'
        ? 'Trajet Simple départ Yeu'
        : 'Trajet Simple départ Fromentine';
    await selectVoyageUi(routeLabel);
    await selectDateUi(intent.date);
    await selectScheduleUi(intent.departureTime);
    await prepareBooking(intent, profile, {
      origin: location.origin,
      onStep: (s) => banner(`Yeu Rapide: ${s}…`),
    });
    await openPrestationsUi();
    await addAdultPassengerUi();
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
