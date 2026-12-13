import { Compass, MapPin, ClipboardCheck, PhoneCall, ChevronDown, ChevronUp } from 'lucide-react';
import type { ActiveTab } from '../state/useUserStore';

interface NavigationProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  hotlinesOpen: boolean;
  onToggleHotlines: () => void;
}

const TABS: { id: ActiveTab; label: string; icon: typeof Compass }[] = [
  { id: 'triage', label: 'Start Here', icon: Compass },
  { id: 'resources', label: 'Local Resources', icon: MapPin },
  { id: 'packet', label: 'My Transition Packet', icon: ClipboardCheck },
];

export function Navigation({
  activeTab,
  onSelectTab,
  hotlinesOpen,
  onToggleHotlines,
}: NavigationProps) {
  return (
    <nav
      aria-label="Primary sections"
      className="no-print border-b border-wb-border bg-wb-card/90 backdrop-blur-sm"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        {/* Segmented Pill Navigation */}
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-2xl bg-wb-pill p-1"
          role="tablist"
          aria-label="WayBeacon sections"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-wb-brandDeep text-white shadow-sm'
                    : 'text-wb-ink hover:bg-wb-card/70'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Compact 24/7 Crisis Quick Access */}
        <div className="flex items-center gap-2">
          <a
            href="tel:988"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-wb-brand px-3.5 py-1.5 text-xs font-bold text-white transition hover:opacity-95"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            <span>988 Lifeline</span>
          </a>
          <button
            type="button"
            onClick={onToggleHotlines}
            aria-expanded={hotlinesOpen}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-wb-border bg-wb-bg px-3 py-1.5 text-xs font-semibold text-wb-ink transition hover:bg-wb-pill"
          >
            <span>24/7 Hotlines</span>
            {hotlinesOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </nav>
  );
}
