/**
 * Anmeldung prüfen und freigeben — 3-Schritt-Wizard.
 * Steps: 1) Offene Anmeldung wählen → 2) Angaben prüfen → 3) Entscheiden: freigeben oder ablehnen.
 * Reads: fenster_anmeldung. Writes: fenster_anmeldung (update status via flow.actions).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IconCheck, IconX, IconMapPin, IconCalendar, IconPhone, IconMail } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup } from '@/lib/journey';
import { useAnmeldungPruefenUndFreigebenFlow } from '@/lib/journey/flows/AnmeldungPruefenUndFreigeben';
import { tx } from '@/i18n';

export default function AnmeldungPruefenUndFreigebenPage() {
  const [step, setStep] = useState(1);
  const flow = useAnmeldungPruefenUndFreigebenFlow({
    steps: { fenster_anmeldung: 1 },
    items: {
      fenster_anmeldung: r => ({
        id: r.id,
        title: `${fieldText(r, 'gastgeber_vorname')} ${fieldText(r, 'gastgeber_nachname')}`.trim(),
        subtitle: `${fieldLookup(r, 'tag')?.label ?? ''} · ${fieldText(r, 'strasse')} ${fieldText(r, 'hausnummer')}, ${fieldText(r, 'ort')}`,
      }),
    },
    where: {
      fenster_anmeldung: r => fieldLookup(r, 'status')?.key === 'offen',
    },
  });

  const rec = flow.targets.fenster_anmeldung.record;
  const yes = tx('Ja');
  const no = tx('Nein');

  return (
    <IntentWizardShell
      title={tx('Anmeldung prüfen und freigeben')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine offene Fenster-Anmeldung prüfen und freigeben oder ablehnen.'),
        needs: [tx('Die Angaben der Anmeldung')],
      }}
    >
      <WizardStep label={tx('Anmeldung')} description={tx('Welche offene Anmeldung möchtest du prüfen?')}>
        <EntitySelectStep
          {...flow.picks.fenster_anmeldung.select}
          {...flow.pick('fenster_anmeldung')}
          avatar="initials"
          searchPlaceholder={tx('Name oder Straße …')}
          emptyText={tx('Es gibt keine offenen Anmeldungen.')}
        />
      </WizardStep>

      <WizardStep label={tx('Angaben')} description={tx('Gastgeber, Adresse, Tag und Erwartung ansehen.')}>
        {rec ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-4 min-w-0">
                <p className="text-xs text-muted-foreground">{tx('Gastgeber')}</p>
                <p className="font-medium truncate">
                  {fieldText(rec, 'gastgeber_vorname')} {fieldText(rec, 'gastgeber_nachname')}
                </p>
                <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground min-w-0">
                  <IconPhone size={16} className="shrink-0" />
                  <span className="truncate">{fieldText(rec, 'telefon') || '—'}</span>
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground min-w-0">
                  <IconMail size={16} className="shrink-0" />
                  <span className="truncate">{fieldText(rec, 'email') || '—'}</span>
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4 min-w-0">
                <p className="text-xs text-muted-foreground">{tx('Adresse')}</p>
                <p className="flex items-start gap-2 font-medium min-w-0">
                  <IconMapPin size={16} className="mt-1 shrink-0" />
                  <span className="min-w-0">
                    {fieldText(rec, 'strasse')} {fieldText(rec, 'hausnummer')}
                    <br />
                    {fieldText(rec, 'plz')} {fieldText(rec, 'ort')}
                  </span>
                </p>
                <p className="mt-2 flex items-center gap-2 text-sm min-w-0">
                  <IconCalendar size={16} className="shrink-0" />
                  <span className="truncate">{fieldLookup(rec, 'tag')?.label ?? '—'}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-muted px-3 py-1">
                {tx('Punsch')}: {rec.fields.punsch === true ? yes : no}
              </span>
              <span className="rounded-full bg-muted px-3 py-1">
                {tx('Barrierefrei')}: {rec.fields.barrierefrei === true ? yes : no}
              </span>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">{tx('Was erwartet die Besucher?')}</p>
              <p className="mt-1 whitespace-pre-wrap break-words">{fieldText(rec, 'erwartung') || '—'}</p>
            </div>
            <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Entscheiden')} />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>

      <WizardStep label={tx('Entscheiden')} description={tx('Freigeben oder ablehnen.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Nur freigegebene Fenster erscheinen öffentlich. Du kannst die Entscheidung danach zurücknehmen.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Zum Dashboard'), href: '#/', icon: <span className="flex gap-1"><IconCheck size={16} className="shrink-0" /><IconX size={16} className="shrink-0" /></span> },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
