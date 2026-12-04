/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'fensterAnmeldung'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.fensterAnmeldung.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.fensterAnmeldung.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.fensterAnmeldung.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.fensterAnmeldung              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   fenster_anmeldung: gastgeber_vorname, gastgeber_nachname, telefon, email, tag, strasse, hausnummer, plz, …  ·  ← abstimmung_schoenstes_fenster (list + contextual +)
 *   abstimmung_schoenstes_fenster: fenster, waehler_vorname, waehler_nachname, waehler_email  ·  → fenster_anmeldung
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { FensterAnmeldung, AbstimmungSchoenstesFenster } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichAbstimmungSchoenstesFenster } from '@/lib/enrich';
import type { EnrichedAbstimmungSchoenstesFenster } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { FensterAnmeldungDialog, type FensterAnmeldungDialogDefaults } from '@/components/dialogs/FensterAnmeldungDialog';
import { FensterAnmeldungDetails } from '@/components/details/FensterAnmeldungDetails';
import { AbstimmungSchoenstesFensterDialog, type AbstimmungSchoenstesFensterDialogDefaults } from '@/components/dialogs/AbstimmungSchoenstesFensterDialog';
import { AbstimmungSchoenstesFensterDetails } from '@/components/details/AbstimmungSchoenstesFensterDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf } from '@/lib/journey/rules';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'fensterAnmeldung'; record: FensterAnmeldung }
  | { type: 'abstimmungSchoenstesFenster'; record: EnrichedAbstimmungSchoenstesFenster };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  fensterAnmeldung: EntityCrudApi<FensterAnmeldung, FensterAnmeldungDialogDefaults>;
  abstimmungSchoenstesFenster: EntityCrudApi<AbstimmungSchoenstesFenster, AbstimmungSchoenstesFensterDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { fensterAnmeldung: FensterAnmeldung[]; abstimmungSchoenstesFenster: EnrichedAbstimmungSchoenstesFenster[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [fensterAnmeldungDialog, setFensterAnmeldungDialog] = useState<{ defaults?: FensterAnmeldungDialogDefaults; editing?: FensterAnmeldung } | null>(null);
  const [abstimmungSchoenstesFensterDialog, setAbstimmungSchoenstesFensterDialog] = useState<{ defaults?: AbstimmungSchoenstesFensterDialogDefaults; editing?: AbstimmungSchoenstesFenster } | null>(null);
  const enrichedAbstimmungSchoenstesFenster = useMemo(() => enrichAbstimmungSchoenstesFenster(data.abstimmungSchoenstesFenster, { fensterAnmeldungMap: data.fensterAnmeldungMap }), [data.abstimmungSchoenstesFenster, data.fensterAnmeldungMap]);

  function detailFensterAnmeldung(record: FensterAnmeldung, push = false) {
    const item: OverlayItem = { type: 'fensterAnmeldung', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitFensterAnmeldung(fields: FensterAnmeldung['fields']) {
    const editing = fensterAnmeldungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setFensterAnmeldung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateFensterAnmeldungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('fenster_anmeldung')} — ${t('crud_updated')}`, async () => {
        data.setFensterAnmeldung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateFensterAnmeldungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('fenster_anmeldung', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createFensterAnmeldungEntry(fields);
      undoToast(`${appLabel('fenster_anmeldung')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('fenster_anmeldung', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailAbstimmungSchoenstesFenster(record: AbstimmungSchoenstesFenster, push = false) {
    const rec = enrichedAbstimmungSchoenstesFenster.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'abstimmungSchoenstesFenster', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitAbstimmungSchoenstesFenster(fields: AbstimmungSchoenstesFenster['fields']) {
    const editing = abstimmungSchoenstesFensterDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setAbstimmungSchoenstesFenster(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateAbstimmungSchoenstesFensterEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('abstimmung_schoenstes_fenster')} — ${t('crud_updated')}`, async () => {
        data.setAbstimmungSchoenstesFenster(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateAbstimmungSchoenstesFensterEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('abstimmung_schoenstes_fenster', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createAbstimmungSchoenstesFensterEntry(fields);
      undoToast(`${appLabel('abstimmung_schoenstes_fenster')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('abstimmung_schoenstes_fenster', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <FensterAnmeldungDialog
        open={fensterAnmeldungDialog !== null}
        onClose={() => setFensterAnmeldungDialog(null)}
        onSubmit={submitFensterAnmeldung}
        defaultValues={fensterAnmeldungDialog?.defaults}
        recordId={fensterAnmeldungDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['FensterAnmeldung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['FensterAnmeldung']}
      />
      <AbstimmungSchoenstesFensterDialog
        open={abstimmungSchoenstesFensterDialog !== null}
        onClose={() => setAbstimmungSchoenstesFensterDialog(null)}
        onSubmit={submitAbstimmungSchoenstesFenster}
        defaultValues={abstimmungSchoenstesFensterDialog?.defaults}
        recordId={abstimmungSchoenstesFensterDialog?.editing?.record_id}
        fensterAnmeldungList={data.fensterAnmeldung}
        enablePhotoScan={AI_PHOTO_SCAN['AbstimmungSchoenstesFenster']}
        enablePhotoLocation={AI_PHOTO_LOCATION['AbstimmungSchoenstesFenster']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'fensterAnmeldung') {
            return (
              <>
                <RecordHeader title={displayNameOf('fenster_anmeldung', top.record.fields as Record<string, unknown>) || appLabel('fenster_anmeldung')} subtitle={undefined} />
                <FensterAnmeldungDetails
                  record={top.record}
                  abstimmungSchoenstesFensterList={data.abstimmungSchoenstesFenster}
                  onOpenAbstimmungSchoenstesFenster={(r) => detailAbstimmungSchoenstesFenster(r, true)}
                  onAddAbstimmungSchoenstesFenster={perms.canWrite('abstimmung_schoenstes_fenster') ? () => setAbstimmungSchoenstesFensterDialog({ defaults: { fenster: createRecordUrl(APP_IDS.FENSTER_ANMELDUNG, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'abstimmungSchoenstesFenster') {
            return (
              <>
                <RecordHeader title={displayNameOf('abstimmung_schoenstes_fenster', top.record.fields as Record<string, unknown>) || appLabel('abstimmung_schoenstes_fenster')} subtitle={undefined} />
                <AbstimmungSchoenstesFensterDetails
                  record={top.record}
                  fensterAnmeldungList={data.fensterAnmeldung}
                  onOpenFensterAnmeldung={(r) => detailFensterAnmeldung(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'fensterAnmeldung') return perms.canWrite('fenster_anmeldung');
          if (top.type === 'abstimmungSchoenstesFenster') return perms.canWrite('abstimmung_schoenstes_fenster');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'fensterAnmeldung') setFensterAnmeldungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'abstimmungSchoenstesFenster') setAbstimmungSchoenstesFensterDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    fensterAnmeldung: {
      openCreate: (defaults?: FensterAnmeldungDialogDefaults) => (perms.canWrite('fenster_anmeldung') ? setFensterAnmeldungDialog({ defaults }) : refuse()),
      openEdit: (record: FensterAnmeldung) => (perms.canWrite('fenster_anmeldung') ? setFensterAnmeldungDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: FensterAnmeldung) => detailFensterAnmeldung(record, false),
      canWrite: perms.canWrite('fenster_anmeldung'),
    },
    abstimmungSchoenstesFenster: {
      openCreate: (defaults?: AbstimmungSchoenstesFensterDialogDefaults) => (perms.canWrite('abstimmung_schoenstes_fenster') ? setAbstimmungSchoenstesFensterDialog({ defaults }) : refuse()),
      openEdit: (record: AbstimmungSchoenstesFenster) => (perms.canWrite('abstimmung_schoenstes_fenster') ? setAbstimmungSchoenstesFensterDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: AbstimmungSchoenstesFenster) => detailAbstimmungSchoenstesFenster(record, false),
      canWrite: perms.canWrite('abstimmung_schoenstes_fenster'),
    },
    enriched: { fensterAnmeldung: data.fensterAnmeldung, abstimmungSchoenstesFenster: enrichedAbstimmungSchoenstesFenster },
  };
}
