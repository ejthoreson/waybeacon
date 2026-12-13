import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import type { CoreNeed, IdentityTag, TriageState } from '../../state/useUserStore';
import {
  CORE_NEED_CHOICES,
  IDENTITY_CHOICES,
  SAFETY_CHOICES,
  US_STATES_AND_DC,
} from './TriageSteps';

interface TriageWizardProps {
  triage: TriageState;
  easyRead: boolean;
  onUpdate: (patch: Partial<TriageState>) => void;
  onFinish: () => void;
}

export function TriageWizard({
  triage,
  easyRead,
  onUpdate,
  onFinish,
}: TriageWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const toggleNeed = (need: CoreNeed) => {
    const exists = triage.needs.includes(need);
    if (exists) {
      onUpdate({ needs: triage.needs.filter((n) => n !== need) });
      return;
    }
    if (triage.needs.length >= 2) {
      // Keep max 2 core needs selected by replacing the oldest pick.
      onUpdate({ needs: [triage.needs[1], need] });
      return;
    }
    onUpdate({ needs: [...triage.needs, need] });
  };

  const toggleIdentity = (id: IdentityTag) => {
    const exists = triage.identities.includes(id);
    onUpdate({
      identities: exists
        ? triage.identities.filter((x) => x !== id)
        : [...triage.identities, id],
    });
  };

  return (
    <section aria-labelledby="triage-heading" className="space-y-6">
      <div className="rounded-2xl border border-wb-border bg-wb-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-wb-pill px-3 py-1 text-xs font-bold text-wb-brand">
            Step {step} of 3
          </span>
          <span className="text-xs text-wb-muted">
            Zero accounts · Nothing is sent to a server
          </span>
        </div>

        {step === 1 && (
          <div className="mt-4 space-y-5">
            <div>
              <h1 id="triage-heading" className="font-heading text-2xl font-bold text-wb-ink">
                Are you in immediate physical danger?
              </h1>
              <p className="mt-1 text-sm text-wb-muted">
                {easyRead
                  ? 'Pick the option that fits right now. You can change your answers anytime.'
                  : 'Choose one option below. If you are unsafe or someone is controlling you, we put free 24/7 hotlines at the very top.'}
              </p>
            </div>

            <div className="grid gap-3" role="group" aria-label="Immediate safety choices">
              {SAFETY_CHOICES.map((choice) => {
                const selected =
                  (choice.id === 'danger' && triage.immediateDanger === true) ||
                  (choice.id === 'coercion' &&
                    triage.immediateDanger === false &&
                    triage.coercionOrConfiscatedDocs) ||
                  (choice.id === 'safe' &&
                    triage.immediateDanger === false &&
                    !triage.coercionOrConfiscatedDocs);

                return (
                  <button
                    key={choice.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      if (choice.id === 'danger') {
                        onUpdate({ immediateDanger: true, coercionOrConfiscatedDocs: false });
                      } else if (choice.id === 'coercion') {
                        onUpdate({ immediateDanger: false, coercionOrConfiscatedDocs: true });
                      } else {
                        onUpdate({ immediateDanger: false, coercionOrConfiscatedDocs: false });
                      }
                    }}
                    className={`flex min-h-[68px] w-full items-start justify-between gap-3 rounded-xl border p-4 text-left ${
                      selected
                        ? 'border-wb-brand bg-wb-pill ring-2 ring-wb-brand/30'
                        : 'border-wb-border bg-wb-bg hover:bg-wb-pill/60'
                    }`}
                  >
                    <div>
                      <p className="font-heading text-base font-bold text-wb-ink">
                        {choice.title}
                      </p>
                      <p className="mt-1 text-sm text-wb-muted">
                        {easyRead ? choice.easyRead : choice.summary}
                      </p>
                    </div>
                    {selected && (
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-wb-brand"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-wb-border bg-wb-bg p-4">
              <label
                htmlFor="triage-state-select"
                className="block font-heading text-sm font-bold text-wb-ink"
              >
                Choose your state (loads offline-ready local resources)
              </label>
              <select
                id="triage-state-select"
                value={triage.selectedState}
                onChange={(e) => onUpdate({ selectedState: e.target.value })}
                className="mt-2 min-h-[44px] w-full rounded-lg border border-wb-border bg-wb-card px-3 py-2 text-base text-wb-ink"
              >
                {US_STATES_AND_DC.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.name}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-wb-muted">
                Milestone 1 includes full sample datasets for Ohio (OH), California (CA), and Texas
                (TX), plus rural fallback links for every ZIP code nationwide.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-wb-brand px-5 py-2.5 font-heading text-sm font-bold text-white hover:opacity-95"
              >
                <span>Next: What you need most</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-4 space-y-5">
            <div>
              <h1 id="triage-heading" className="font-heading text-2xl font-bold text-wb-ink">
                What do you need most right now?
              </h1>
              <p className="mt-1 text-sm text-wb-muted">
                {easyRead
                  ? 'Pick up to 2 cards below. You can skip if you want to see everything.'
                  : 'Select up to 2 priorities so we bring the most helpful verified places to the top.'}
              </p>
            </div>

            <div className="grid gap-3" role="group" aria-label="Core needs (select up to 2)">
              {CORE_NEED_CHOICES.map((choice) => {
                const selected = triage.needs.includes(choice.id);
                return (
                  <button
                    key={choice.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleNeed(choice.id)}
                    className={`w-full rounded-xl border p-4 text-left ${
                      selected
                        ? 'border-wb-brand bg-wb-pill ring-2 ring-wb-brand/30'
                        : 'border-wb-border bg-wb-bg hover:bg-wb-pill/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-heading text-base font-bold text-wb-ink">
                          {choice.title}
                        </p>
                        <p className="mt-1 text-sm text-wb-muted">
                          {easyRead ? choice.easyRead : choice.summary}
                        </p>
                      </div>
                      {selected && (
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0 text-wb-brand"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    {choice.plainDefinitions && (
                      <div className="mt-3 space-y-1.5 border-t border-wb-border pt-2.5">
                        {choice.plainDefinitions.map((item) => (
                          <p key={item.term} className="text-xs text-wb-ink">
                            <span className="font-bold text-wb-brand">{item.term}:</span>{' '}
                            {item.definition}
                          </p>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-wb-border bg-wb-bg px-4 py-2 text-sm font-semibold text-wb-ink"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-wb-brand px-5 py-2.5 font-heading text-sm font-bold text-white hover:opacity-95"
              >
                <span>Next: Optional Filters</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-4 space-y-5">
            <div>
              <h1 id="triage-heading" className="font-heading text-2xl font-bold text-wb-ink">
                Do any of these apply to you? (Optional)
              </h1>
              <p className="mt-1 text-sm text-wb-muted">
                {easyRead
                  ? 'Tap any that fit. This stays only on your phone.'
                  : 'Selecting these highlights specialized programs built for you. Everything stays in your browser.'}
              </p>
            </div>

            <div className="grid gap-3" role="group" aria-label="Identity and life stage filters">
              {IDENTITY_CHOICES.map((choice) => {
                const selected = triage.identities.includes(choice.id);
                return (
                  <button
                    key={choice.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleIdentity(choice.id)}
                    className={`w-full rounded-xl border p-4 text-left ${
                      selected
                        ? 'border-wb-brand bg-wb-pill ring-2 ring-wb-brand/30'
                        : 'border-wb-border bg-wb-bg hover:bg-wb-pill/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-heading text-base font-bold text-wb-ink">
                          {choice.title}
                        </p>
                        <p className="mt-1 text-sm text-wb-muted">
                          {easyRead ? choice.easyRead : choice.summary}
                        </p>
                      </div>
                      {selected && (
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0 text-wb-brand"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    {choice.plainDefinitions && (
                      <div className="mt-3 space-y-1.5 border-t border-wb-border pt-2.5">
                        {choice.plainDefinitions.map((item) => (
                          <p key={item.term} className="text-xs text-wb-ink">
                            <span className="font-bold text-wb-brand">{item.term}:</span>{' '}
                            {item.definition}
                          </p>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-wb-border bg-wb-bg px-4 py-2 text-sm font-semibold text-wb-ink"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdate({ completed: true });
                  onFinish();
                }}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-wb-brand px-5 py-2.5 font-heading text-sm font-bold text-white hover:opacity-95"
              >
                <span>See Verified Local Resources</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <aside className="rounded-xl border border-wb-border bg-wb-card p-4 text-xs text-wb-muted">
        <p className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-wb-brand" aria-hidden="true" />
          <span>
            <strong>Honest privacy note:</strong> WayBeacon uses no accounts and sends zero data to
            any server. <strong>Clear My Info / Quick Exit</strong> wipes WayBeacon data on this
            device and replaces this tab with weather.gov, but cannot erase earlier browser history
            tabs, router/Wi-Fi logs, or device-level spyware.
          </span>
        </p>
      </aside>
    </section>
  );
}
