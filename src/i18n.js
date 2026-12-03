// Dejvická Valley — i18n core.
// Flat key → string locale resources in /locales/*.js (identical key sets; parity enforced by scripts/check-i18n.mjs).
// API: t(key) · L(cs, en) · getLang() · setLang(lang) · onChange(fn).
// 'cs' is the default language. Never imports game state directly (only state.js's localStorage helpers).
import { loadStoredLanguage, saveStoredLanguage } from './gameplay/state.js';
import cs from '../locales/cs.js';
import en from '../locales/en.js';

const LOCALES = { cs, en };
const DEFAULT_LANG = 'cs';

let lang = loadStoredLanguage() || DEFAULT_LANG;
const listeners = new Set();

function normalize(next) {
  if (typeof next !== 'string') return null;
  const lower = next.toLowerCase().trim();
  if (lower === 'cs' || lower === 'czech' || lower.startsWith('cs-') || lower.startsWith('cs_')) return 'cs';
  if (lower === 'en' || lower === 'english' || lower.startsWith('en-') || lower.startsWith('en_')) return 'en';
  return null;
}

export function getLang() {
  return lang;
}

export function t(key) {
  const dict = LOCALES[lang] || LOCALES[DEFAULT_LANG];
  const value = dict[key];
  if (value !== undefined && value !== null && value !== '') return value;
  const fallback = LOCALES[DEFAULT_LANG][key];
  return fallback !== undefined && fallback !== null && fallback !== '' ? fallback : key;
}

export function L(csStr, enStr) {
  return lang === 'en' ? enStr : csStr;
}

export function setLang(next) {
  const norm = normalize(next);
  if (!norm) return lang;
  if (norm === lang) return lang;
  lang = norm;
  saveStoredLanguage(lang);
  for (const fn of [...listeners]) {
    try {
      fn(lang);
    } catch (err) {
      console.error('i18n listener error', err);
    }
  }
  return lang;
}

export function onChange(fn) {
  if (typeof fn !== 'function') return () => {};
  listeners.add(fn);
  return () => listeners.delete(fn);
}
