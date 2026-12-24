import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createFakeFirebase } from '../../src/demo/fakeFirebase.js';

const page = readFileSync(new URL('../../src/index.html', import.meta.url), 'utf8')
  .replace(/<script[\s\S]*?<\/script>/g, '');

export const waitFor = async (check, what = 'the expected change') => {
  const limit = Date.now() + 2000;
  for (;;) {
    const result = check();
    if (result) return result;
    if (Date.now() > limit) throw new Error(`Timed out waiting for ${what}`);
    await new Promise((resolve) => { setTimeout(resolve, 5); });
  }
};

let loads = 0;

// Opens the real app in a new document. Each load gets its own copy of main.js.
export const openApp = async ({ hash = '', user, prepare } = {}) => {
  const { window } = new JSDOM(page, { url: `https://funk-ook.test/${hash}`, pretendToBeVisual: true });
  const backend = createFakeFirebase();
  // jsdom does not implement these browser APIs.
  window.scrollTo = () => {};
  window.HTMLDialogElement.prototype.showModal ??= function showModal() { this.open = true; };
  window.HTMLDialogElement.prototype.close ??= function close() {
    this.open = false;
    this.dispatchEvent(new window.Event('close'));
  };

  Object.assign(globalThis, {
    window, document: window.document, firebase: backend.sdk, Event: window.Event,
  });
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => {};

  const member = user && backend.createAccount({ emailVerified: true, password: 'secret1', ...user });
  prepare?.(backend, member);
  if (member) backend.setCurrentUser(member);

  loads += 1;
  await import(`../../src/main.js?load=${loads}`);
  const { document } = window;
  await waitFor(() => document.querySelector('main'), 'the first screen');

  const find = (selector) => document.querySelector(selector);
  return {
    window,
    document,
    backend,
    member,
    find,
    findAll: (selector) => [...document.querySelectorAll(selector)],
    text: () => document.body.textContent.replace(/\s+/g, ' '),
    click: (target) => (typeof target === 'string' ? find(target) : target).click(),
    type: (selector, value) => {
      const field = find(selector);
      field.value = value;
      field.dispatchEvent(new window.Event('input', { bubbles: true }));
    },
    choosePhoto: (selector, name = 'photo.jpg', type = 'image/jpeg') => {
      const field = find(selector);
      const file = new window.File(['pixels'], name, { type });
      let chosen = [file];
      Object.defineProperty(field, 'files', { configurable: true, get: () => chosen });
      Object.defineProperty(field, 'value', { configurable: true, get: () => '', set: () => { chosen = []; } });
      field.form.addEventListener('reset', () => { chosen = []; });
      field.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    submit: (selector) => find(selector).dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })),
    goTo: async (newHash) => {
      window.location.hash = newHash;
      await waitFor(() => window.location.hash === newHash);
    },
  };
};
