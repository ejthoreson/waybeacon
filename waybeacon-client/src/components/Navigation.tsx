import { Compass, MapPin, ClipboardCheck } from 'lucide-react';
import type { ActiveTab } from '../state/useUserStore';
import { OfflineBadge } from './OfflineBadge';

interface NavigationProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  selectedState: string;
}

const TABS: { id: ActiveTab; label: string; icon: typeof Compass }[] = [
  { id: 'triage', label: 'Start Here', icon: Compass },
  { id: 'resources', label: 'Local Resources', icon: MapPin },
  { id: 'packet', label: 'My Transition Packet', icon: ClipboardCheck },
];

export function Navigation({ activeTab, onSelectTab, selectedState }: NavigationProps) {
  return (
    <nav
      aria-label="Primary sections"
      className="no-print border-b border-wb-border bg-wb-card"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <img
            src="/icons/favicon.svg"
            alt="WayBeacon logo"
            className="h-10 w-10 rounded-lg border border-wb-border"
          />
          <div>
            <p className="font-heading text-lg font-bold leading-tight text-wb-brand">
              WayBeacon
            </p>
            <p className="text-xs text-wb-muted">
              No login · Saved only on this device · State: {selectedState}
            </p>
            <div className="mt-1">
              <OfflineBadge />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="WayBeacon sections">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold ${
                  active
                    ? 'border-wb-brand bg-wb-brand text-white'
                    : 'border-wb-border bg-wb-bg text-wb-ink hover:bg-wb-pill'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
