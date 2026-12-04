/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "fenster-anmelden": {
    "slug": "fenster-anmelden",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [
      {
        "role": "entries",
        "entity": "fenster_anmeldung",
        "columns": [
          "tag"
        ],
        "by": "none",
        "ref": null
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "fenster_anmeldung",
        "fields": [
          {
            "key": "gastgeber_vorname",
            "required": true
          },
          {
            "key": "gastgeber_nachname",
            "required": true
          },
          {
            "key": "telefon",
            "required": true
          },
          {
            "key": "email",
            "required": true
          },
          {
            "key": "tag",
            "required": true
          },
          {
            "key": "strasse",
            "required": true
          },
          {
            "key": "hausnummer",
            "required": true
          },
          {
            "key": "plz",
            "required": true
          },
          {
            "key": "ort",
            "required": true
          },
          {
            "key": "standort",
            "required": false
          },
          {
            "key": "punsch",
            "required": false
          },
          {
            "key": "barrierefrei",
            "required": false
          },
          {
            "key": "erwartung",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": null,
        "customBlocks": [
          {
            "id": "tageskalender",
            "kind": "input",
            "binds": "fenster_anmeldung.tag",
            "fields": [],
            "uses": [
              "fenster_anmeldung"
            ],
            "place": "after"
          }
        ]
      }
    ],
    "selections": [],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {},
    "choices": []
  },
  "adventskalender": {
    "slug": "adventskalender",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [
      {
        "role": "subject",
        "entity": "fenster_anmeldung",
        "parentRef": null,
        "mode": "all",
        "conditions": [
          {
            "field": "status",
            "value": "freigegeben"
          }
        ],
        "maxRecords": null,
        "title": "strasse",
        "body": [
          "tag",
          "hausnummer",
          "plz",
          "ort",
          "erwartung"
        ],
        "scopedByDoor": false
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "abstimmung_schoenstes_fenster",
        "fields": [
          {
            "key": "waehler_vorname",
            "required": true
          },
          {
            "key": "waehler_nachname",
            "required": true
          },
          {
            "key": "waehler_email",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": "fenster",
        "customBlocks": [
          {
            "id": "fenster_kalender_karte",
            "kind": "display",
            "binds": "",
            "fields": [],
            "uses": [
              "fenster_anmeldung"
            ],
            "place": "before"
          }
        ]
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "fenster",
        "source": "fenster_anmeldung"
      }
    ],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "fenster_anmeldung": [
        "status"
      ]
    },
    "choices": []
  }
};
