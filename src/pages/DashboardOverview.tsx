import { useMemo } from 'react';
import { format } from 'date-fns';
import { IconPlus, IconCalendarOff, IconCheck, IconMessage2 } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor } from '@/config/plan';
import { lookupKey } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { CalendarWidget, type CalendarEvent } from '@/components/widgets/CalendarWidget';
import { MapWidget, type MapMarker } from '@/components/widgets/MapWidget';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';
import type { EnrichedAbstimmungSchoenstesFenster } from '@/types/enriched';
import type { FensterAnmeldung } from '@/types/app';

const LAST_DAY = 23;

function dayOf(r: FensterAnmeldung): number {
  const k = lookupKey(r.fields.tag) ?? '';
  return parseInt(k.replace('tag_', ''), 10) || 0;
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { fensterAnmeldung } = data;
  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'fensterAnmeldung') return undefined;
      const rec = top.record as FensterAnmeldung;
      if (lookupKey(rec.fields.status) !== 'offen') return undefined;
      const go = flowActionFor('fenster_anmeldung', 'status', rec.record_id, 'freigegeben');
      return go ? { label: tx('Prüfen und freigeben'), onClick: go } : undefined;
    },
  });
  const abstimmungen: EnrichedAbstimmungSchoenstesFenster[] = crud.enriched.abstimmungSchoenstesFenster;
  const clock = useClock();
  const year = clock.getFullYear();

  const name = (r: FensterAnmeldung) =>
    `${r.fields.gastgeber_vorname ?? ''} ${r.fields.gastgeber_nachname ?? ''}`.trim();

  const open = useMemo(() => fensterAnmeldung.filter(r => lookupKey(r.fields.status) === 'offen'), [fensterAnmeldung]);
  const approved = useMemo(() => fensterAnmeldung.filter(r => lookupKey(r.fields.status) === 'freigegeben'), [fensterAnmeldung]);

  const isSunday = (d: Date) => d.getDay() === 0;
  const takenDays = useMemo(() => {
    const s = new Set<number>();
    fensterAnmeldung.forEach(r => {
      if (lookupKey(r.fields.status) !== 'abgelehnt') s.add(dayOf(r));
    });
    return s;
  }, [fensterAnmeldung]);
  const freeDays = useMemo(() => {
    const out: number[] = [];
    for (let d = 1; d <= LAST_DAY; d++) {
      if (!isSunday(new Date(year, 11, d)) && !takenDays.has(d)) out.push(d);
    }
    return out;
  }, [takenDays, year]);

  const events = useMemo<CalendarEvent[]>(() =>
    fensterAnmeldung
      .filter(r => dayOf(r) > 0 && lookupKey(r.fields.status) !== 'abgelehnt')
      .map(r => {
        const st = lookupKey(r.fields.status);
        return {
          id: `anmeldung:${r.record_id}`,
          start: format(new Date(year, 11, dayOf(r)), 'yyyy-MM-dd'),
          allDay: true,
          title: name(r),
          subtitle: [r.fields.strasse, r.fields.hausnummer].filter(Boolean).join(' '),
          tone: st === 'freigegeben' ? 'success' : 'warning',
        } as CalendarEvent;
      }), [fensterAnmeldung, year]);

  const markers = useMemo<MapMarker[]>(() =>
    fensterAnmeldung.flatMap(r => {
      const geo = r.fields.standort;
      const st = lookupKey(r.fields.status);
      if (!geo || st === 'abgelehnt') return [];
      return [{
        id: `anmeldung:${r.record_id}`,
        lat: geo.lat,
        long: geo.long,
        title: name(r),
        subtitle: geo.info,
        tone: st === 'freigegeben' ? 'success' : 'warning',
      } as MapMarker];
    }), [fensterAnmeldung]);

  const voteRows: ChartRow<EnrichedAbstimmungSchoenstesFenster>[] = abstimmungen.map(a => ({
    id: `abstimmung:${a.record_id}`,
    data: a,
  }));

  const openRecord = (id: string) => {
    const rec = fensterAnmeldung.find(r => r.record_id === id);
    if (rec) crud.fensterAnmeldung.openDetail(rec);
  };

  const hasData = fensterAnmeldung.length > 0;
  const context = open.length > 0
    ? tx`${namen(open.map(r => r.fields.gastgeber_vorname ?? ''))} wartet auf die Prüfung im Pfarrbüro.`
    : approved.length > 0
      ? tx`Alle Anmeldungen sind geprüft — ${namen(approved.map(r => r.fields.gastgeber_vorname ?? ''))} öffnet ein Fenster.`
      : tx`Noch keine Anmeldung — teile den Link zur Anmeldeseite mit den Gastgebern.`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        {crud.fensterAnmeldung.canWrite && (
          <Button onClick={() => crud.fensterAnmeldung.openCreate({ status: 'offen' })}>
            <IconPlus size={16} className="shrink-0" />
            {tx('Fenster eintragen')}
          </Button>
        )}
      </div>

      <DashboardGrid
        variant="wide"
        kpis={hasData ? (
          <StatStrip>
            <StatStripItem
              title={tx('Freigegebene Fenster')}
              value={`${approved.length} / ${LAST_DAY}`}
              icon={<IconCheck size={18} className="text-muted-foreground" />}
              tone={approved.length > 0 ? 'success' : 'default'}
            />
            <StatStripItem
              title={tx('Freie Tage')}
              value={freeDays.length}
              icon={<IconCalendarOff size={18} className="text-muted-foreground" />}
              tone={freeDays.length > 0 ? 'primary' : 'default'}
            />
            <StatStripItem
              title={tx('Stimmen')}
              value={abstimmungen.length}
              icon={<IconMessage2 size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        ) : undefined}
        primary={
          <CalendarWidget
            events={events}
            defaultView="month"
            defaultDate={new Date(year, 11, 1)}
            views={['month', 'agenda']}
            locale={dateFnsLocale()}
            onEventClick={ev => openRecord(ev.id.split(':')[1] ?? '')}
            onEmptyClick={date => {
              if (date.getMonth() !== 11 || date.getDate() > LAST_DAY || isSunday(date)) return;
              if (takenDays.has(date.getDate())) return;
              if (!crud.fensterAnmeldung.canWrite) return;
              crud.fensterAnmeldung.openCreate({
                tag: `tag_${String(date.getDate()).padStart(2, '0')}`,
                status: 'offen',
              });
            }}
            dayClassName={date =>
              date.getMonth() === 11 && (isSunday(date) || date.getDate() > LAST_DAY) ? 'bg-muted/60' : ''
            }
            renderDayBadge={date => {
              if (date.getMonth() !== 11) return null;
              if (isSunday(date)) return <span className="text-[10px] text-muted-foreground">{tx('gesperrt')}</span>;
              if (date.getDate() <= LAST_DAY && !takenDays.has(date.getDate())) {
                return <span className="text-[10px] font-medium text-emerald-700">{tx('frei')}</span>;
              }
              return null;
            }}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Zu prüfen')}
              items={open.map(r => {
                const go = flowActionFor('fenster_anmeldung', 'status', r.record_id, 'freigegeben');
                return {
                  id: r.record_id,
                  title: name(r),
                  secondLine: (
                    <>
                      <span className="font-medium text-amber-600">{tx('Offen')}</span>
                      <span className="text-muted-foreground"> · {r.fields.tag?.label}</span>
                    </>
                  ),
                  action: go ? { label: tx('Freigeben'), onClick: go } : undefined,
                };
              })}
              onItemClick={openRecord}
              empty={{
                text: freeDays.length > 0
                  ? tx`Alles geprüft — noch ${freeDays.length} Tage frei`
                  : tx('Alles geprüft — alle Tage sind vergeben'),
              }}
            />
            <MapWidget
              markers={markers}
              onMarkerClick={m => openRecord(m.id.split(':')[1] ?? '')}
            />
            <ChartWidget
              title={tx('Stimmen je Fenster')}
              rows={voteRows}
              dimension={{ kind: 'category', accessor: r => r.data.fensterName }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
