/**
 * Required-field messages — WRITTEN BY THE BUILD AGENT, never by a heuristic.
 *
 * The layer knows two things about an empty required field: that it is
 * required and what its label is. Out of that it can only say „„Anreise" ist
 * ein Pflichtfeld". What the person should do instead („Bitte einen Gast
 * auswählen.") is meaning, and meaning is the agent's: the Phase-2 orchestrator
 * writes one short instruction per required field — what is needed, not why — to
 * `.intents-staging/messages.json`, the integration step validates it against
 * the app metadata and renders it into the block below. Scaffold updates keep
 * the block. Do not edit outside the markers.
 *
 * Every door reads this and nothing else: `useStepForm` (flows and public
 * pages), the generated {Entity}Dialog and the public form's server-error line.
 * A field without a sentence falls back to the label sentence — never to a
 * bare „Dieses Feld ist erforderlich".
 *
 * Required fields per entity (from the base view):
 *   - fenster_anmeldung: gastgeber_vorname (Vorname), gastgeber_nachname (Nachname), telefon (Telefon), email (E-Mail), tag (Tag im Dezember), strasse (Straße), hausnummer (Hausnummer), plz (Postleitzahl), ort (Ort), erwartung (Was erwartet die Besucher?)
 *   - abstimmung_schoenstes_fenster: fenster (Schönstes Fenster), waehler_vorname (Vorname), waehler_nachname (Nachname), waehler_email (E-Mail)
 */
import { t, tx } from '@/i18n';
import { labelOf, type EntityKey } from './rules';

/** The writable fields of each entity — the keys a message may address (generated). */
export interface MessageFields {
  "fenster_anmeldung": "gastgeber_vorname" | "gastgeber_nachname" | "telefon" | "email" | "tag" | "strasse" | "hausnummer" | "plz" | "ort" | "standort" | "punsch" | "barrierefrei" | "erwartung" | "status";
  "abstimmung_schoenstes_fenster": "fenster" | "waehler_vorname" | "waehler_nachname" | "waehler_email";
}
export type MessageFieldKey<E extends EntityKey> = E extends keyof MessageFields ? MessageFields[E] : never;

export const REQUIRED_MESSAGES: { [E in EntityKey]?: Partial<Record<MessageFieldKey<E>, string>> } = {
  // <custom:messages>
  fenster_anmeldung: { gastgeber_vorname: "Bitte den Vornamen eingeben.", gastgeber_nachname: "Bitte den Nachnamen eingeben.", telefon: "Bitte eine Telefonnummer eingeben.", email: "Bitte eine E-Mail-Adresse eingeben.", tag: "Bitte einen Tag im Dezember wählen.", strasse: "Bitte die Straße eingeben.", hausnummer: "Bitte die Hausnummer eingeben.", plz: "Bitte die Postleitzahl eingeben.", ort: "Bitte den Ort eingeben.", erwartung: "Bitte kurz beschreiben, was die Besucher erwartet." },
  abstimmung_schoenstes_fenster: { fenster: "Bitte ein Fenster auswählen.", waehler_vorname: "Bitte den Vornamen eingeben.", waehler_nachname: "Bitte den Nachnamen eingeben.", waehler_email: "Bitte eine E-Mail-Adresse eingeben." },
  // </custom:messages>
};

/** The sentence shown when `key` of `entity` is required and empty — the
 *  agent's own text (translated at runtime like every page string), else the
 *  label sentence. Call it while rendering, not at module scope. */
export function requiredMessage(entity: EntityKey, key: string): string {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  if (own && own.trim()) return tx(own);
  return t('v_required', { label: labelOf(entity, key) });
}

/** True when the agent wrote a sentence for the field. */
export function hasOwnMessage(entity: EntityKey, key: string): boolean {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  return Boolean(own && own.trim());
}
