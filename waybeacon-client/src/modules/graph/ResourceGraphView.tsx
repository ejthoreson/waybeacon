import { useEffect, useMemo, useState } from 'react';
import { Compass, ExternalLink, Layers, LocateFixed, PhoneCall, Search } from 'lucide-react';
import type { CoreNeed, TriageState } from '../../state/useUserStore';
import type { ResourceCategory, StateGraphShard } from '../../types/graph';
import { ResourceCard } from '../../components/ResourceCard';
import { haversineMiles } from './Haversine';
import { buildAnchorClusters } from './ProximityBundler';
import { US_STATES_AND_DC } from '../triage/TriageSteps';

interface ResourceGraphViewProps {
  triage: TriageState;
  easyRead: boolean;
  onUpdateTriage: (patch: Partial<TriageState>) => void;
}

const NEED_TO_CATEGORIES: Record<CoreNeed, ResourceCategory[]> = {
  housing: ['housing', 'food'],
  health: ['medical', 'mental_health'],
  legal: ['legal_rights'],
};

const CATEGORY_FILTERS: { id: 'all' | ResourceCategory; label: string }[] = [
  { id: 'all', label: 'All Services' },
  { id: 'housing', label: 'Housing & Shelter' },
  { id: 'medical', label: 'Free/Low-Cost Clinics' },
  { id: 'mental_health', label: 'Mental Health' },
  { id: 'legal_rights', label: 'Disability & Legal' },
  { id: 'food', label: 'Food & Drop-In' },
];

const PAGE_SIZE = 24;

export function ResourceGraphView({
  triage,
  easyRead,
  onUpdateTriage,
}: ResourceGraphViewProps) {
  const [shard, setShard] = useState<StateGraphShard | null>(null);
  const [loading, setLoading] = useState(false);
  const [shardMissing, setShardMissing] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMessage, setGeoMessage] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ResourceCategory>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    let cancelled = false;
    const loadShard = async () => {
      setLoading(true);
      setShardMissing(false);
      setVisibleLimit(PAGE_SIZE);
      try {
        const res = await fetch(`/data/${triage.selectedState}.json`);
        if (!res.ok) {
          if (!cancelled) {
            setShard(null);
            setShardMissing(true);
          }
          return;
        }
        const data = (await res.json()) as StateGraphShard;
        if (!cancelled) {
          setShard(data);
        }
      } catch {
        if (!cancelled) {
          setShard(null);
          setShardMissing(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadShard();
    return () => {
      cancelled = true;
    };
  }, [triage.selectedState]);

  // Derive local coordinates from any 5-digit ZIP present in the active state shard (100% offline).
  const activeOrigin = useMemo(() => {
    if (userCoords) return userCoords;
    const cleanZip = triage.zipCode.trim().slice(0, 5);
    if (!cleanZip || !shard || cleanZip.length < 3) return null;

    const exact = shard.nodes.filter((n) => n.zip_code === cleanZip);
    const pool =
      exact.length > 0
        ? exact
        : shard.nodes.filter((n) => n.zip_code.startsWith(cleanZip.slice(0, 3)));
    if (pool.length === 0) return null;

    const lat = pool.reduce((sum, n) => sum + n.latitude, 0) / pool.length;
    const lng = pool.reduce((sum, n) => sum + n.longitude, 0) / pool.length;
    return { lat, lng };
  }, [userCoords, triage.zipCode, shard]);

  const filteredNodes = useMemo(() => {
    if (!shard) return [];

    const allowedCategories =
      triage.needs.length > 0
        ? new Set(triage.needs.flatMap((n) => NEED_TO_CATEGORIES[n]))
        : null;
    const q = searchQuery.trim().toLowerCase();
    const cleanZip = triage.zipCode.trim();

    const matching = shard.nodes.filter((node) => {
      if (categoryFilter !== 'all' && node.category !== categoryFilter) return false;
      if (q) {
        const haystack =
          `${node.name} ${node.city} ${node.zip_code} ${node.address} ${node.description_plain}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const scored = matching.map((node) => {
      let score = 0;
      if (allowedCategories && allowedCategories.has(node.category)) score += 3;
      for (const id of triage.identities) {
        if (node.tags.includes(id)) score += 2;
      }
      if (cleanZip.length === 5 && node.zip_code === cleanZip) score += 4;
      const dist = activeOrigin
        ? haversineMiles(activeOrigin.lat, activeOrigin.lng, node.latitude, node.longitude)
        : null;
      return { node, score, dist };
    });

    scored.sort((a, b) => {
      if (activeOrigin && a.dist !== null && b.dist !== null) {
        // When the user gave a ZIP or on-device GPS, keep nearby services first,
        // breaking ties by triage relevance score.
        const aNear = a.dist <= 25 ? 1 : 0;
        const bNear = b.dist <= 25 ? 1 : 0;
        if (aNear !== bNear) return bNear - aNear;
        if (Math.abs(a.dist - b.dist) > 1.5) return a.dist - b.dist;
      }
      if (b.score !== a.score) return b.score - a.score;
      if (a.dist !== null && b.dist !== null) return a.dist - b.dist;
      return a.node.name.localeCompare(b.node.name);
    });

    return scored;
  }, [shard, triage.needs, triage.identities, triage.zipCode, activeOrigin, searchQuery, categoryFilter]);

  const visibleSlice = useMemo(
    () => filteredNodes.slice(0, visibleLimit),
    [filteredNodes, visibleLimit],
  );

  const { clusters, standalone } = useMemo(
    () => buildAnchorClusters(visibleSlice.map((item) => item.node)),
    [visibleSlice],
  );

  const distById = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const item of visibleSlice) {
      map.set(item.node.id, item.dist);
    }
    return map;
  }, [visibleSlice]);

  const handleUseLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoMessage('Location is not available in this browser. Enter a ZIP code instead.');
      return;
    }
    setGeoMessage('Checking your location on this device only (never sent to a server)...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoMessage('Location set locally on this device to sort nearby resources.');
      },
      () => {
        setGeoMessage('Location permission declined. You can type a 5-digit ZIP code instead.');
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const safeZip = encodeURIComponent(triage.zipCode.trim() || triage.selectedState);

  return (
    <section aria-labelledby="resources-heading" className="space-y-6">
      {/* Sleek Deep-Pine Filter Control Deck */}
      <div className="overflow-hidden rounded-3xl border border-wb-border bg-wb-brandDeep p-5 text-[#E2DCD0] shadow-[0_12px_36px_-14px_rgba(21,53,43,0.22)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-wb-accent">
              Offline Local Resource Graph
            </p>
            <h1 id="resources-heading" className="mt-1 font-heading text-2xl font-bold text-white">
              Verified Services in {triage.selectedState}
              {shard && (
                <span className="ml-2 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-[#E2DCD0] align-middle">
                  {shard.nodes.length.toLocaleString()} local connections
                </span>
              )}
            </h1>
            <p className="mt-1 text-sm text-[#C8D6D0]">
              {easyRead
                ? 'Only verified clinics, public agencies, and nonprofits — never unvetted strangers or host boards.'
                : 'Verified federal registries, state/county agencies, FQHCs/CCBHCs, and established 501(c)(3)s. Zero host boards.'}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="graph-state-select" className="block text-xs font-bold text-[#E2DCD0]">
              State Shard
            </label>
            <select
              id="graph-state-select"
              value={triage.selectedState}
              onChange={(e) => onUpdateTriage({ selectedState: e.target.value })}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-semibold text-white [&>option]:text-[#15352B]"
            >
              {US_STATES_AND_DC.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="graph-zip-input" className="block text-xs font-bold text-[#E2DCD0]">
              ZIP Code (stays on device)
            </label>
            <input
              id="graph-zip-input"
              type="text"
              inputMode="numeric"
              maxLength={5}
              placeholder="e.g. 43215, 90028, 78702"
              value={triage.zipCode}
              onChange={(e) => {
                setVisibleLimit(PAGE_SIZE);
                onUpdateTriage({ zipCode: e.target.value.replace(/[^0-9]/g, '') });
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/50"
            />
          </div>

          <div>
            <label htmlFor="graph-search-input" className="block text-xs font-bold text-[#E2DCD0]">
              Search City or Service
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
                aria-hidden="true"
              />
              <input
                id="graph-search-input"
                type="search"
                placeholder="City, clinic, or keyword"
                value={searchQuery}
                onChange={(e) => {
                  setVisibleLimit(PAGE_SIZE);
                  setSearchQuery(e.target.value);
                }}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/10 py-2 pl-9 pr-3 text-sm text-white placeholder:text-white/50"
              />
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={handleUseLocation}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-wb-accent px-4 py-2 text-sm font-bold text-white transition hover:brightness-110"
            >
              <LocateFixed className="h-4 w-4" aria-hidden="true" />
              <span>Sort by On-Device GPS</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div
          className="mt-4 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter services by category"
        >
          {CATEGORY_FILTERS.map((cat) => {
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setVisibleLimit(PAGE_SIZE);
                  setCategoryFilter(cat.id);
                }}
                className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-wb-accent text-white shadow-sm'
                    : 'border border-white/15 bg-white/10 text-[#E2DCD0] hover:bg-white/20'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {geoMessage && <p className="mt-2.5 text-xs text-[#E2DCD0]">{geoMessage}</p>}
      </div>

      {loading && (
        <div className="wb-card-surface rounded-2xl p-6 text-sm text-wb-muted">
          Loading {triage.selectedState} resource shard...
        </div>
      )}

      {!loading && shardMissing && (
        <div className="wb-card-surface rounded-2xl p-6">
          <h2 className="font-heading text-lg font-bold text-wb-ink">
            Offline shard for {triage.selectedState} is not cached yet
          </h2>
          <p className="mt-1 text-sm text-wb-muted">
            Reconnect briefly once to download and cache {triage.selectedState} for offline use, or
            dial <strong>211</strong> / <strong>988</strong> right now.
          </p>
        </div>
      )}

      {!loading && shard && filteredNodes.length === 0 && (
        <div className="wb-card-surface rounded-2xl p-6">
          <h2 className="font-heading text-base font-bold text-wb-ink">
            No listings matched that search in {shard.state}
          </h2>
          <p className="mt-1 text-sm text-wb-muted">
            Try clearing the search box or switching back to <strong>All Services</strong>.
          </p>
        </div>
      )}

      {!loading && shard && filteredNodes.length > 0 && (
        <div className="space-y-6">
          <p className="text-xs font-semibold text-wb-muted">
            Showing {visibleSlice.length.toLocaleString()} of{' '}
            {filteredNodes.length.toLocaleString()} verified services in {shard.state}
            {activeOrigin ? ' (sorted nearest to your ZIP / device)' : ''}.
          </p>

          {clusters.map((cluster) => (
            <div
              key={cluster.id}
              className="overflow-hidden rounded-3xl border border-wb-border bg-wb-pill/55 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-wb-border bg-wb-card px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-wb-brandDeep text-wb-accent">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-heading text-base font-bold text-wb-ink">
                      Community Anchor Cluster — {cluster.city}
                    </h2>
                    <p className="text-xs text-wb-muted">
                      Grouped within ~{Math.max(cluster.maxSpanMiles, 0.5)} straight-line miles
                      (same area; check transit or safe walking routes)
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-wb-brandDeep px-3 py-1 text-xs font-bold text-[#E2DCD0]">
                  {cluster.nodes.length} services · Within ~3 miles (same area)
                </span>
              </div>

              <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-2">
                {cluster.nodes.map((node) => (
                  <ResourceCard
                    key={node.id}
                    node={node}
                    easyRead={easyRead}
                    distanceMiles={distById.get(node.id)}
                  />
                ))}
              </div>
            </div>
          ))}

          {standalone.length > 0 && (
            <div className="space-y-3">
              <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-wb-ink">
                <Compass className="h-5 w-5 text-wb-brand" aria-hidden="true" />
                <span>Additional Verified Services in {shard.state}</span>
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {standalone.map((node) => (
                  <ResourceCard
                    key={node.id}
                    node={node}
                    easyRead={easyRead}
                    distanceMiles={distById.get(node.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {visibleSlice.length < filteredNodes.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                className="min-h-[44px] rounded-full border border-wb-border bg-wb-card px-6 py-2.5 text-sm font-bold text-wb-ink shadow-sm transition hover:bg-wb-pill"
              >
                Show {Math.min(PAGE_SIZE, filteredNodes.length - visibleSlice.length)} more verified
                services ({(filteredNodes.length - visibleSlice.length).toLocaleString()} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Rural & Live Fallback Links */}
      <aside className="wb-card-surface rounded-2xl p-5">
        <h2 className="font-heading text-base font-bold text-wb-ink">
          In a rural area or need live shelter openings?
        </h2>
        <p className="mt-1 text-sm text-wb-muted">
          Dialing <strong>211</strong> or <strong>988</strong> works on most cell phones even
          without a data plan. When online, search your ZIP code directly across verified national
          networks:
        </p>
        <div className="mt-3.5 flex flex-wrap gap-2">
          <a
            href="tel:211"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-wb-brandDeep px-4 py-2 text-xs font-bold text-white"
          >
            <PhoneCall className="h-3.5 w-3.5 text-wb-accent" aria-hidden="true" />
            <span>Dial 211</span>
          </a>
          <a
            href="https://www.211.org/get-help/housing-expenses"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-wb-border bg-wb-bg px-3.5 py-2 text-xs font-semibold text-wb-ink hover:bg-wb-pill"
          >
            <span>211.org Housing</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href={`https://www.findhelp.org/search_results/${safeZip}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-wb-border bg-wb-bg px-3.5 py-2 text-xs font-semibold text-wb-ink hover:bg-wb-pill"
          >
            <span>findhelp.org</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href={`https://www.feedingamerica.org/find-your-local-foodbank?zip=${safeZip}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-wb-border bg-wb-bg px-3.5 py-2 text-xs font-semibold text-wb-ink hover:bg-wb-pill"
          >
            <span>Feeding America</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </aside>
    </section>
  );
}
