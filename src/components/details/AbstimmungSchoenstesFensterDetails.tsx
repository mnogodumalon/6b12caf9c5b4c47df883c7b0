import type { AbstimmungSchoenstesFenster, FensterAnmeldung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface AbstimmungSchoenstesFensterDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: AbstimmungSchoenstesFenster;
  /** N:1-Ziel „FensterAnmeldung": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  fensterAnmeldungList: FensterAnmeldung[];
  /** Klick auf die FensterAnmeldung-Relation → overlay.push auf dessen Detail. */
  onOpenFensterAnmeldung?: (record: FensterAnmeldung) => void;
}

export function AbstimmungSchoenstesFensterDetails({
  record,
  fensterAnmeldungList,
  onOpenFensterAnmeldung,
}: AbstimmungSchoenstesFensterDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const fensterTarget = fensterAnmeldungList.find(r => r.record_id === extractRecordId(record.fields.fenster));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('abstimmung_schoenstes_fenster', 'waehler_vorname')} value={record.fields.waehler_vorname} format="text" />
        <RecordField label={fieldLabel('abstimmung_schoenstes_fenster', 'waehler_nachname')} value={record.fields.waehler_nachname} format="text" />
        <RecordField label={fieldLabel('abstimmung_schoenstes_fenster', 'waehler_email')} value={record.fields.waehler_email} format="email" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('abstimmung_schoenstes_fenster', 'fenster')}
          name={fensterTarget ? (displayNameOf('fenster_anmeldung', fensterTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[fensterTarget?.fields.telefon, fensterTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={fensterTarget && onOpenFensterAnmeldung ? () => onOpenFensterAnmeldung!(fensterTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ABSTIMMUNG_SCHOENSTES_FENSTER} recordId={record.record_id} readOnly={!perms.canWrite('abstimmung_schoenstes_fenster')} />
    </>
  );
}
