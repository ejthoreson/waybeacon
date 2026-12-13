import { PhoneCall, ShieldAlert } from 'lucide-react';

interface CrisisBannerProps {
  open: boolean;
  elevated?: boolean;
  easyRead: boolean;
}

export function CrisisBanner({ open, elevated = false, easyRead }: CrisisBannerProps) {
  if (!open && !elevated) return null;

  return (
    <section
      aria-label="Free 24/7 crisis and safety hotlines"
      className="no-print border-b border-white/10 bg-[#1B3D32] text-[#F4F0E8]"
    >
      <div className="mx-auto max-w-5xl px-4 py-4">
        <div className="mb-3 flex items-center gap-2 font-heading text-sm font-bold text-white">
          <ShieldAlert className="h-4 w-4 shrink-0 text-wb-accent" aria-hidden="true" />
          <span>
            {elevated
              ? 'Immediate Free 24/7 Confidential Safety & Crisis Support'
              : 'Free 24/7 Confidential Hotlines (No Account or Data Plan Required for 988 / 911)'}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/15 bg-white/5 p-3.5 text-sm">
            <p className="font-heading font-bold text-white">Human Trafficking Hotline</p>
            <p className="mt-1 text-xs text-[#D5E0DB]">
              {easyRead
                ? 'Free help if someone controls you, takes your ID, or forces you to stay.'
                : '24/7 confidential help for coercion, forced work, or confiscated documents.'}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <a
                href="tel:18883737888"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-wb-accent px-3 py-1 text-xs font-bold text-white hover:brightness-110"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                <span>1-888-373-7888</span>
              </a>
              <span className="text-[11px] font-semibold text-[#E2DCD0]">
                Text HELP to 233733
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-white/15 bg-white/5 p-3.5 text-sm">
            <p className="font-heading font-bold text-white">Suicide &amp; Crisis Lifeline</p>
            <p className="mt-1 text-xs text-[#D5E0DB]">
              {easyRead
                ? 'Free 24/7 talk or text when you feel overwhelmed or unsafe.'
                : '24/7 emotional crisis support; works on cell phones even without a data plan.'}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <a
                href="tel:988"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#15352B]"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Call/Text 988</span>
              </a>
              <a
                href="tel:911"
                className="inline-flex min-h-[38px] items-center rounded-full border border-white/30 px-3 py-1 text-xs font-bold text-white hover:bg-white/10"
              >
                911 Emergency
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-white/15 bg-white/5 p-3.5 text-sm">
            <p className="font-heading font-bold text-white">National Runaway Safeline</p>
            <p className="mt-1 text-xs text-[#D5E0DB]">
              {easyRead
                ? 'Free help for teens and young adults who left home or need safe shelter.'
                : '24/7 crisis line and local youth shelter connection for runaway or unhoused youth.'}
            </p>
            <div className="mt-2.5">
              <a
                href="tel:18007862929"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#15352B]"
              >
                <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                <span>1-800-786-2929</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
