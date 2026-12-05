// Dejvická Valley — i18n core.
// Flat key → string locale resources in /locales/*.js (identical key sets; parity enforced by scripts/check-i18n.mjs).
// API: t(key) · L(cs, en) · formatDayLabel(info) · formatWeekday(weekday) · getLang() · setLang(lang) · onChange(fn).
// 'cs' is the default language. Never imports game state directly (only state.js's localStorage helpers).
import { loadStoredLanguage, saveStoredLanguage } from './gameplay/state.js';
import cs from '../locales/cs.js';
import en from '../locales/en.js';

const LOCALES = { cs, en };
const DEFAULT_LANG = 'cs';

// Weekday names as produced by state.js WEEKDAYS ('Mon'..'Sun'), mapped to keys.
const WEEKDAY_KEY = { Mon: 'mon', Tue: 'tue', Wed: 'wed', Thu: 'thu', Fri: 'fri', Sat: 'sat', Sun: 'sun' };
const SEASON_KEY = { Fall: 'fall', Winter: 'winter', Spring: 'spring', Summer: 'summer' };

let lang = loadStoredLanguage() || DEFAULT_LANG;
const listeners = new Set();

function normalize(next) {
  if (typeof next !== 'string') return null;
  const lower = next.toLowerCase().trim();
  if (lower === 'cs' || lower === 'czech' || lower.startsWith('cs-') || lower.startsWith('cs_')) return 'cs';
  if (lower === 'en' || lower === 'english' || lower.startsWith('en-') || lower.startsWith('en_')) return 'en';
  return null;
}

function formatSeason(season) {
  const key = SEASON_KEY[season];
  if (key) return t(`calendar.season.${key}`);
  return typeof season === 'string' && season ? season : t('calendar.season.fall');
}

export function formatWeekday(weekday) {
  const key = WEEKDAY_KEY[weekday];
  if (key) return t(`calendar.weekday.${key}`);
  return typeof weekday === 'string' && weekday ? weekday : t('calendar.weekday.mon');
}

// 24h clock helper — Czech renders 24h; English renders 12h AM/PM.
// {hour24, hour12, minute, ampm} — pass the getTimeOfDayInfo() result.
export function formatGameClock(info = {}) {
  const mm = String(info?.minute ?? 0).padStart(2, '0');
  if (getLang() === 'cs') return `${info?.hour24 ?? 0}:${mm}`;
  return `${info?.hour12 ?? 0}:${mm} ${info?.ampm ?? ''}`.trim();
}

export function formatDayLabel({ season, day, weekday } = {}) {
  const dayNum = Number.isFinite(Number(day)) ? Math.max(1, Math.floor(Number(day))) : 1;
  return t('calendar.dayLabel')
    .replace('{season}', formatSeason(season))
    .replace('{day}', String(dayNum))
    .replace('{weekday}', formatWeekday(weekday));
}

// Locale-invariant number formatting (Czech thousands-space, thin nbsp-safe).
// Numbers stay identical in both languages; currency symbols/labels stay localized.
export function formatNumber(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  return String(Math.floor(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
}

// Koruny render (bible §4.1) — "1 250 Kč", locale-invariant digits.
export function formatKoruny(n) {
  return `${formatNumber(n)} Kč`;
}

export function formatTagBanner(name, secs) {
  return t('hud.tag.match').replace('{name}', name || '').replace('{secs}', String(secs));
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

function syncDocumentLang(next) {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = next;
  }
}

export function setLang(next) {
  const norm = normalize(next);
  if (!norm) return lang;
  if (norm === lang) return lang;
  lang = norm;
  saveStoredLanguage(lang);
  syncDocumentLang(lang);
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

// Boot init: keep <html lang> in sync with the stored language before first paint.
syncDocumentLang(lang);
