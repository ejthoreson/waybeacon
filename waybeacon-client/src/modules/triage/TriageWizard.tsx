import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  HeartPulse,
  Home,
  Info,
  MessageSquare,
  PhoneCall,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Users,
  Accessibility,
} from 'lucide-react';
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

const SAFETY_ICONS = {
  danger: ShieldAlert,
  coercion: ShieldAlert,
  safe: ShieldCheck,
};

const NEED_ICONS: Record<CoreNeed, typeof Home> = {
  housing: Home,
  health: HeartPulse,
  legal: Scale,
};

const IDENTITY_ICONS: Record<IdentityTag, typeof Users> = {
  foster_youth: Users,
  disability: Accessibility,
  housing_unstable: Compass,
};

const STEP_LABELS = ['Safety & State', 'Top Priorities', 'Tailored Support'] as const;

export function TriageWizard({
  triage,
  easyRead,
  onUpdate,
  onFinish,
}: TriageWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [crisisPanelMode, setCrisisPanelMode] = useState<'none' | 'danger' | 'coercion'>(() => {
    if (triage.immediateDanger === true) return 'danger';
    if (triage.coercionOrConfiscatedDocs) return 'coercion';
    return 'none';
  });

  const toggleNeed = (need: CoreNeed) => {
    const exists = triage.needs.includes(need);
    if (exists) {
      onUpdate({ needs: triage.needs.filter((n) => n !== need) });
      return;
    }
    if (triage.needs.length >= 2) {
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
    <section aria-labelledby="triage-heading" className="space-y-5">
      {/* Sleek Deep-Pine Progress Hero Card */}
      <div className="overflow-hidden rounded-3xl border border-wb-border bg-wb-card shadow-[0_12px_36px_-14px_rgba(21,53,43,0.18)]">
        <div className="bg-wb-brandDeep px-5 py-5 text-[#E2DCD0] sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-wb-accent">
              <span>Guided Wayfinding</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#E2DCD0]">Step {step} of 3</span>
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#E2DCD0]">
              Zero logins · Offline ready
            </span>
          </div>

          {/* 3-Step Visual Progress Track */}
          <ol className="mt-4 grid grid-cols-3 gap-2" aria-label="Triage progress">
            {STEP_LABELS.map((label, idx) => {
              const num = (idx + 1) as 1 | 2 | 3;
              const active = step === num;
              const done = step > num;
              return (
                <li key={label} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-all ${
                      active
                        ? 'bg-wb-accent'
                        : done
                          ? 'bg-[#E2DCD0]'
                          : 'bg-white/15'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCrisisPanelMode('none');
                      setStep(num);
                    }}
                    className={`text-left text-xs font-semibold transition ${
                      active ? 'text-white' : 'text-[#C5D2CC] hover:text-white'
                    }`}
                  >
                    {num}. {label}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="p-5 sm:p-7">
          {crisisPanelMode !== 'none' ? (
            <div
              role="region"
              aria-labelledby="crisis-panel-heading"
              className="space-y-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-wb-accent text-white">
                  <ShieldAlert className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h1
                    id="crisis-panel-heading"
                    className="font-heading text-2xl font-bold text-wb-ink"
                  >
                    {crisisPanelMode === 'danger'
                      ? 'Immediate 1-Tap Crisis & Emergency Help'
                      : 'Confidential Help for Coercion or Confiscated IDs'}
                  </h1>
                  <p className="mt-1 text-sm text-wb-muted">
                    {easyRead
                      ? 'Tap any button below to call or text for free right now. No account needed.'
                      : 'All numbers below are free, 24/7, and confidential. Calling 911 or 988 works on cell phones even without a data plan.'}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {crisisPanelMode === 'danger' ? (
                  <>
                    <a
                      href="tel:911"
                      className="flex min-h-[76px] items-center gap-3.5 rounded-2xl bg-wb-accent p-4 text-white shadow-sm transition hover:brightness-105"
                    >
                      <PhoneCall className="h-6 w-6 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-heading text-lg font-bold">Call 911 — Emergency</p>
                        <p className="text-xs text-white/90">
                          Immediate police, fire, or medical response
                        </p>
                      </div>
                    </a>

                    <a
                      href="tel:988"
                      className="flex min-h-[76px] items-center gap-3.5 rounded-2xl bg-wb-brandDeep p-4 text-white shadow-sm transition hover:opacity-95"
                    >
                      <PhoneCall className="h-6 w-6 shrink-0 text-wb-accent" aria-hidden="true" />
                      <div>
                        <p className="font-heading text-lg font-bold">Call or Text 988</p>
                        <p className="text-xs text-[#D5E0DB]">
                          24/7 Suicide &amp; Crisis Lifeline (free, confidential)
                        </p>
                      </div>
                    </a>
                  </>
                ) : (
                  <>
                    <a
                      href="tel:18883737888"
                      className="flex min-h-[76px] items-center gap-3.5 rounded-2xl bg-wb-accent p-4 text-white shadow-sm transition hover:brightness-105"
                    >
                      <PhoneCall className="h-6 w-6 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-heading text-lg font-bold">Call 1-888-373-7888</p>
                        <p className="text-xs text-white/90">
                          National Human Trafficking Hotline (24/7 confidential)
                        </p>
                      </div>
                    </a>

                    <a
                      href="sms:233733?&body=HELP"
                      className="flex min-h-[76px] items-center gap-3.5 rounded-2xl bg-wb-brandDeep p-4 text-white shadow-sm transition hover:opacity-95"
                    >
                      <MessageSquare className="h-6 w-6 shrink-0 text-wb-accent" aria-hidden="true" />
                      <div>
                        <p className="font-heading text-lg font-bold">Text HELP to 233733</p>
                        <p className="text-xs text-[#D5E0DB]">
                          Silent text support if it is not safe to talk aloud
                        </p>
                      </div>
                    </a>
                  </>
                )}

                <a
                  href="tel:18007862929"
                  className="flex min-h-[72px] items-center gap-3.5 rounded-2xl border border-wb-border bg-wb-bg p-4 text-wb-ink transition hover:bg-wb-pill"
                >
                  <PhoneCall className="h-5 w-5 shrink-0 text-wb-brand" aria-hidden="true" />
                  <div>
                    <p className="font-heading text-base font-bold">
                      National Runaway Safeline: 1-800-786-2929
                    </p>
                    <p className="text-xs text-wb-muted">
                      Free 24/7 youth shelter &amp; crisis navigation
                    </p>
                  </div>
                </a>

                {crisisPanelMode === 'danger' ? (
                  <a
                    href="tel:18883737888"
                    className="flex min-h-[72px] items-center gap-3.5 rounded-2xl border border-wb-border bg-wb-bg p-4 text-wb-ink transition hover:bg-wb-pill"
                  >
                    <PhoneCall className="h-5 w-5 shrink-0 text-wb-accent" aria-hidden="true" />
                    <div>
                      <p className="font-heading text-base font-bold">
                        Trafficking Hotline: 1-888-373-7888
                      </p>
                      <p className="text-xs text-wb-muted">Or text HELP / INFO to 233733</p>
                    </div>
                  </a>
                ) : (
                  <a
                    href="tel:988"
                    className="flex min-h-[72px] items-center gap-3.5 rounded-2xl border border-wb-border bg-wb-bg p-4 text-wb-ink transition hover:bg-wb-pill"
                  >
                    <PhoneCall className="h-5 w-5 shrink-0 text-wb-brand" aria-hidden="true" />
                    <div>
                      <p className="font-heading text-base font-bold">
                        Suicide &amp; Crisis Lifeline: 988
                      </p>
                      <p className="text-xs text-wb-muted">
                        Free 24/7 call or text (Emergency: 911)
                      </p>
                    </div>
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-wb-border pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setCrisisPanelMode('none');
                    onUpdate({ immediateDanger: null, coercionOrConfiscatedDocs: false });
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-wb-border bg-wb-bg px-4 py-2 text-sm font-semibold text-wb-ink hover:bg-wb-pill"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Step 1</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdate({ completed: true });
                    onFinish();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-wb-brandDeep px-5 py-2 text-sm font-bold text-white hover:opacity-95"
                >
                  <span>Browse Local Safe Shelters ({triage.selectedState})</span>
                  <ArrowRight className="h-4 w-4 text-wb-accent" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <>
              {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 id="triage-heading" className="font-heading text-2xl font-bold text-wb-ink">
                  Are you in immediate physical danger?
                </h1>
                <p className="mt-1 text-sm text-wb-muted">
                  {easyRead
                    ? 'Pick the card that fits right now. You can change your answer anytime.'
                    : 'Choose one option below. If you are unsafe or someone is controlling you, free 24/7 hotlines open immediately.'}
                </p>
              </div>

              <div className="grid gap-3" role="group" aria-label="Immediate safety choices">
                {SAFETY_CHOICES.map((choice) => {
                  const Icon = SAFETY_ICONS[choice.id];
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
                          setCrisisPanelMode('danger');
                        } else if (choice.id === 'coercion') {
                          onUpdate({ immediateDanger: false, coercionOrConfiscatedDocs: true });
                          setCrisisPanelMode('coercion');
                        } else {
                          onUpdate({ immediateDanger: false, coercionOrConfiscatedDocs: false });
                          setCrisisPanelMode('none');
                        }
                      }}
                      className={`group flex min-h-[76px] w-full items-start gap-4 rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-wb-brandDeep bg-wb-pill ring-2 ring-wb-accent/50'
                          : 'border-wb-border bg-wb-bg/70 hover:-translate-y-0.5 hover:border-wb-brand/40 hover:bg-wb-card'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          selected
                            ? 'bg-wb-brandDeep text-wb-accent'
                            : 'bg-wb-card text-wb-brand shadow-sm'
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="flex-1">
                        <p className="font-heading text-base font-bold text-wb-ink">
                          {choice.title}
                        </p>
                        <p className="mt-0.5 text-sm text-wb-muted">
                          {easyRead ? choice.easyRead : choice.summary}
                        </p>
                      </div>
                      {selected && (
                        <CheckCircle2
                          className="mt-1 h-5 w-5 shrink-0 text-wb-brand"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-wb-border bg-wb-bg/80 p-4">
                <label
                  htmlFor="triage-state-select"
                  className="block font-heading text-sm font-bold text-wb-ink"
                >
                  Choose your state (loads your offline local resource map)
                </label>
                <select
                  id="triage-state-select"
                  value={triage.selectedState}
                  onChange={(e) => onUpdate({ selectedState: e.target.value })}
                  className="mt-2 min-h-[46px] w-full rounded-xl border border-wb-border bg-wb-card px-3.5 py-2 text-base font-medium text-wb-ink shadow-sm"
                >
                  {US_STATES_AND_DC.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-wb-muted">
                  Sample shards are active now for Ohio (OH), California (CA), and Texas (TX), with
                  verified nationwide 211 / findhelp fallbacks for every ZIP code.
                </p>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-wb-brandDeep px-6 py-2.5 font-heading text-sm font-bold text-white shadow-sm transition hover:opacity-95"
                >
                  <span>Next: Top Priorities</span>
                  <ArrowRight className="h-4 w-4 text-wb-accent" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 id="triage-heading" className="font-heading text-2xl font-bold text-wb-ink">
                  What do you need most right now?
                </h1>
                <p className="mt-1 text-sm text-wb-muted">
                  {easyRead
                    ? 'Pick up to 2 cards below, or skip to see all local places.'
                    : 'Select up to 2 priorities to surface the most relevant verified programs first.'}
                </p>
              </div>

              <div className="grid gap-3" role="group" aria-label="Core needs (select up to 2)">
                {CORE_NEED_CHOICES.map((choice) => {
                  const Icon = NEED_ICONS[choice.id];
                  const selected = triage.needs.includes(choice.id);
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleNeed(choice.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-wb-brandDeep bg-wb-pill ring-2 ring-wb-accent/50'
                          : 'border-wb-border bg-wb-bg/70 hover:-translate-y-0.5 hover:border-wb-brand/40 hover:bg-wb-card'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <span
                          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            selected
                              ? 'bg-wb-brandDeep text-wb-accent'
                              : 'bg-wb-card text-wb-brand shadow-sm'
                          }`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="flex-1">
                          <p className="font-heading text-base font-bold text-wb-ink">
                            {choice.title}
                          </p>
                          <p className="mt-0.5 text-sm text-wb-muted">
                            {easyRead ? choice.easyRead : choice.summary}
                          </p>
                        </div>
                        {selected && (
                          <CheckCircle2
                            className="mt-1 h-5 w-5 shrink-0 text-wb-brand"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      {choice.plainDefinitions && (
                        <div className="mt-3 space-y-1.5 rounded-xl bg-wb-card/90 p-3 text-xs text-wb-ink">
                          {choice.plainDefinitions.map((item) => (
                            <p key={item.term}>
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

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-wb-border bg-wb-bg px-5 py-2 text-sm font-semibold text-wb-ink hover:bg-wb-pill"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-wb-brandDeep px-6 py-2.5 font-heading text-sm font-bold text-white shadow-sm transition hover:opacity-95"
                >
                  <span>Next: Tailored Support</span>
                  <ArrowRight className="h-4 w-4 text-wb-accent" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 id="triage-heading" className="font-heading text-2xl font-bold text-wb-ink">
                  Which support tracks fit your situation? (Optional)
                </h1>
                <p className="mt-1 text-sm text-wb-muted">
                  {easyRead
                    ? 'Tap any that fit. Everything stays only on this device.'
                    : 'Choose any tracks below to highlight specialized aging-out, disability, or shelter programs.'}
                </p>
              </div>

              <div className="grid gap-3" role="group" aria-label="Support track filters">
                {IDENTITY_CHOICES.map((choice) => {
                  const Icon = IDENTITY_ICONS[choice.id];
                  const selected = triage.identities.includes(choice.id);
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleIdentity(choice.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-wb-brandDeep bg-wb-pill ring-2 ring-wb-accent/50'
                          : 'border-wb-border bg-wb-bg/70 hover:-translate-y-0.5 hover:border-wb-brand/40 hover:bg-wb-card'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <span
                          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            selected
                              ? 'bg-wb-brandDeep text-wb-accent'
                              : 'bg-wb-card text-wb-brand shadow-sm'
                          }`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="flex-1">
                          <p className="font-heading text-base font-bold text-wb-ink">
                            {choice.title}
                          </p>
                          <p className="mt-0.5 text-sm text-wb-muted">
                            {easyRead ? choice.easyRead : choice.summary}
                          </p>
                        </div>
                        {selected && (
                          <CheckCircle2
                            className="mt-1 h-5 w-5 shrink-0 text-wb-brand"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      {choice.plainDefinitions && (
                        <div className="mt-3 space-y-1.5 rounded-xl bg-wb-card/90 p-3 text-xs text-wb-ink">
                          {choice.plainDefinitions.map((item) => (
                            <p key={item.term}>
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

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-wb-border bg-wb-bg px-5 py-2 text-sm font-semibold text-wb-ink hover:bg-wb-pill"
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
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-wb-accent px-6 py-2.5 font-heading text-sm font-bold text-white shadow-sm transition hover:brightness-105"
                >
                  <span>View Verified Local Resources</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>

      <aside className="rounded-2xl border border-wb-border bg-wb-card/80 px-4 py-3.5 text-xs text-wb-muted">
        <p className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-wb-brand" aria-hidden="true" />
          <span>
            <strong>Honest privacy note:</strong> WayBeacon uses zero accounts and zero cloud
            tracking. <strong>Quick Exit</strong> wipes WayBeacon data on this device and replaces
            this tab with weather.gov, but cannot erase earlier browser history tabs, Wi-Fi/router
            logs, or device-level spyware.
          </span>
        </p>
      </aside>
    </section>
  );
}
