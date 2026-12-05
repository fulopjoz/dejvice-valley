// Dejvická Valley — name adapters (render-time language binding).
// ONE place that turns a contract record into the right display string for the
// current language. Every consumer of a location / zone / tier name MUST go
// through here — never read .name / .name_en / .name_cs raw.
//
// Contract records:
//   zones:     { id, name_cs, name_en, bounds: {x0,y0,x1,y1} }  (no subtitle)
//   landmarks: { id, kind, name_cs, name_en, zone, ... }
//   buildings: { id, category, name_cs, name_en, zone, ... }
//   interiors tiers: { id, unlock, name_cs, name_en, ... }
import { getLang, t } from './i18n.js';
import { MAJORS } from './gameplay/startup.js';
import contract from '../docs/contract/world-contract.json' with { type: 'json' };

const isEn = () => getLang() === 'en';

/** Display name of a building/landmark (loc.nameKey preferred, then loc.name_cs/name_en). */
export function locName(loc) {
  if (!loc) return '';
  if (loc.nameKey) return t(loc.nameKey);
  if (isEn()) return loc.name_en || loc.shortName || loc.name || loc.id || '';
  return loc.name_cs || loc.shortName || loc.name || loc.id || '';
}

/** Short display name of a location (fall back to full name). */
export function locShortName(loc) {
  if (!loc) return '';
  if (loc.shortNameKey) return t(loc.shortNameKey);
  if (loc.nameKey) return t(loc.nameKey);
  if (isEn()) return loc.shortName_en || loc.shortName || locName(loc);
  return loc.shortName_cs || loc.shortName || locName(loc);
}

/** Description of a location (from art_notes / notes), in the current language. */
export function locDescription(loc) {
  if (!loc) return '';
  if (loc.descKey) return t(loc.descKey);
  if (isEn()) return loc.description_en || loc.notes_en || loc.description || loc.notes || '';
  return loc.description_cs || loc.notes_cs || loc.description || loc.notes || '';
}

/** Display name of a zone record ({id, name_cs, name_en}). */
export function zoneName(zone) {
  if (!zone) return '';
  if (isEn()) return zone.name_en || zone.name || zone.id || '';
  return zone.name_cs || zone.name || zone.id || '';
}

/**
 * Subtitle line under the zone banner. The contract carries no subtitle for
 * zones; this returns '' (or the record's own subtitle if present) so callers
 * never invent one.
 */
export function zoneSubtitle(zone) {
  if (!zone) return '';
  if (isEn()) return zone.subtitle_en || zone.subtitle || '';
  return zone.subtitle_cs || zone.subtitle || '';
}

const TIER_BY_UNLOCK = Object.fromEntries(
  (contract.interiors?.tiers || []).map((t) => [Number(t.unlock), t])
);

/** Tier name for a 1-based interior tier (contract tier records carry name_cs/name_en). */
export function tierName(tier) {
  const t = TIER_BY_UNLOCK[Number(tier)];
  if (!t) return tier ? `Tier ${tier}` : '';
  if (isEn()) return t.name_en || t.name_cs || `Tier ${tier}`;
  return t.name_cs || t.name_en || `Tier ${tier}`;
}

/** Short tier label for badges ('T1' / 'Tier 1'). */
export function tierLabel(tier) {
  const t = Number(tier);
  if (!Number.isFinite(t) || t < 1) return '';
  return isEn() ? `Tier ${t}` : `T${t}`;
}

export function majorName(major) {
  const m = MAJORS[major] || MAJORS.hybrid;
  return getLang() === 'en' ? (m.name_en || m.name) : (m.name_cs || m.name);
}

export function majorShortName(major) {
  const m = MAJORS[major] || MAJORS.hybrid;
  return getLang() === 'en' ? (m.shortName_en || m.shortName) : (m.shortName_cs || m.shortName);
}
