import { useState } from 'react';
import { PhoneCall, ShieldAlert, ChevronDown, ChevronUp } from 'lucide-react';

interface CrisisBannerProps {
  elevated?: boolean;
  easyRead: boolean;
}

export function CrisisBanner({ elevated = false, easyRead }: CrisisBannerProps) {
  const [expanded, setExpanded] = useState(elevated);
  const showDetails = elevated || expanded;

  return (
    <section
      aria-label="Free 24/7 crisis and safety hotlines"
      className={`no-print border-b border-wb-border ${
        elevated ? 'bg-wb-brandDeep text-white' : 'bg-wb-pill text-wb-ink'
      }`}
    >
      <div className="mx-auto max-w-5xl px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-heading text-sm font-bold">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {elevated
                ? 'Immediate Free 24/7 Safety & Crisis Support'
                : 'Need someone right now? Free 24/7 confidential hotlines'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <a
              href="tel:988"
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 py-1 font-bold underline-offset-2 hover:underline ${
                elevated ? 'bg-wb-accent text-white' : 'bg-wb-brand text-white'
              }`}
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Call/Text 988</span>
            </a>

            {!elevated && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={showDetails}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-md border border-wb-border bg-wb-card px-2.5 py-1 text-xs font-semibold text-wb-ink"
              >
                <span>{showDetails ? 'Hide Hotlines' : 'All Hotlines'}</span>
                {showDetails ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>

        {showDetails && (
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div
              className={`rounded-lg border p-3 text-sm ${
                elevated
                  ? 'border-white/20 bg-white/10 text-white'
                  : 'border-wb-border bg-wb-card text-wb-ink'
              }`}
            >
              <p className="font-heading font-bold">Human Trafficking Hotline</p>
              <p className="mt-0.5 text-xs opacity-90">
                {easyRead
                  ? 'Free help if someone controls you, takes your ID, or forces you to stay.'
                  : '24/7 confidential help for coercion, forced work, or confiscated documents.'}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a
                  href="tel:18883737888"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded bg-wb-accent px-2.5 py-1 text-xs font-bold text-white"
                >
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>1-888-373-7888</span>
                </a>
                <span className="self-center text-xs font-semibold">
                  Text HELP or INFO to 233733
                </span>
              </div>
            </div>

            <div
              className={`rounded-lg border p-3 text-sm ${
                elevated
                  ? 'border-white/20 bg-white/10 text-white'
                  : 'border-wb-border bg-wb-card text-wb-ink'
              }`}
            >
              <p className="font-heading font-bold">Suicide &amp; Crisis Lifeline</p>
              <p className="mt-0.5 text-xs opacity-90">
                {easyRead
                  ? 'Free 24/7 talk or text when you feel overwhelmed or unsafe.'
                  : '24/7 emotional crisis support; works on cell phones even without a data plan.'}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a
                  href="tel:988"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded bg-wb-brand px-2.5 py-1 text-xs font-bold text-white"
                >
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Call or Text 988</span>
                </a>
                <a
                  href="tel:911"
                  className="inline-flex min-h-[40px] items-center rounded border border-current px-2.5 py-1 text-xs font-bold"
                >
                  Emergency: 911
                </a>
              </div>
            </div>

            <div
              className={`rounded-lg border p-3 text-sm ${
                elevated
                  ? 'border-white/20 bg-white/10 text-white'
                  : 'border-wb-border bg-wb-card text-wb-ink'
              }`}
            >
              <p className="font-heading font-bold">National Runaway Safeline</p>
              <p className="mt-0.5 text-xs opacity-90">
                {easyRead
                  ? 'Free help for teens and young adults who left home or need safe shelter.'
                  : '24/7 crisis line and local youth shelter connection for runaway or unhoused youth.'}
              </p>
              <div className="mt-2">
                <a
                  href="tel:18007862929"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded bg-wb-brand px-2.5 py-1 text-xs font-bold text-white"
                >
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>1-800-786-2929</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
