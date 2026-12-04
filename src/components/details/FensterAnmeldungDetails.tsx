import type { FensterAnmeldung, AbstimmungSchoenstesFenster } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MapRouteLinks } from '@/components/widgets/MapWidget';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface FensterAnmeldungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: FensterAnmeldung;
  /** 1:N „Abstimmung Schönstes Fenster" (fenster): VOLLE Liste — der Block filtert auf diesen Record. */
  abstimmungSchoenstesFensterList: AbstimmungSchoenstesFenster[];
  /** Zeilen-Klick → overlay.push auf das AbstimmungSchoenstesFenster-Detail (nie der Edit-Dialog). */
  onOpenAbstimmungSchoenstesFenster: (record: AbstimmungSchoenstesFenster) => void;
  /** Kontextuelles „+": öffnet den AbstimmungSchoenstesFenster-Dialog mit diesem Record vorgesetzt. */
  onAddAbstimmungSchoenstesFenster?: () => void;
}

export function FensterAnmeldungDetails({
  record,
  abstimmungSchoenstesFensterList,
  onOpenAbstimmungSchoenstesFenster,
  onAddAbstimmungSchoenstesFenster,
}: FensterAnmeldungDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('fenster_anmeldung', 'gastgeber_vorname')} value={record.fields.gastgeber_vorname} format="text" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'gastgeber_nachname')} value={record.fields.gastgeber_nachname} format="text" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'tag')} value={record.fields.tag} format="pill" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'strasse')} value={record.fields.strasse} format="text" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'hausnummer')} value={record.fields.hausnummer} format="text" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'plz')} value={record.fields.plz} format="text" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'ort')} value={record.fields.ort} format="text" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'standort')}>
          {record.fields.standort ? (
            <div className="space-y-1">
              <div>{record.fields.standort.info ?? `${record.fields.standort.lat}, ${record.fields.standort.long}`}</div>
              {/* Directions links — the map popup is hover-fleeting; the overlay
                  is the only mobile-reachable place for navigation. */}
              <MapRouteLinks lat={record.fields.standort.lat} long={record.fields.standort.long} />
            </div>
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('fenster_anmeldung', 'punsch')} value={record.fields.punsch} format="bool" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'barrierefrei')} value={record.fields.barrierefrei} format="bool" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'erwartung')} value={record.fields.erwartung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('fenster_anmeldung', 'status')} value={record.fields.status} format="pill" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('abstimmung_schoenstes_fenster')}
        items={abstimmungSchoenstesFensterList.filter(r => extractRecordId(r.fields.fenster) === record.record_id)}
        map={r => ({ name: displayNameOf('abstimmung_schoenstes_fenster', r.fields as Record<string, unknown>) || appLabel('abstimmung_schoenstes_fenster'), meta: undefined })}
        onOpen={onOpenAbstimmungSchoenstesFenster}
        onAdd={onAddAbstimmungSchoenstesFenster}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.FENSTER_ANMELDUNG} recordId={record.record_id} readOnly={!perms.canWrite('fenster_anmeldung')} />
    </>
  );
}
