// Auto-generated. Per-entity form-enhancements config for "Fenster-Anmeldung".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["gastgeber_vorname", "gastgeber_nachname"], "cols": "1fr 1fr"}, {"row": ["telefon", "email"], "cols": "1fr 1fr"}, "tag", {"row": ["strasse", "hausnummer"], "cols": "2fr 1fr"}, {"row": ["plz", "ort"], "cols": "1fr 2fr"}, {"row": ["punsch", "barrierefrei"], "cols": "1fr 1fr"}, "status", "erwartung"],
  defaults: {},
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
