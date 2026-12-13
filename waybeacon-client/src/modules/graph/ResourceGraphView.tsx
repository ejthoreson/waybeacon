import { useEffect, useMemo, useState } from 'react';
import { Compass, ExternalLink, Layers, LocateFixed, PhoneCall } from 'lucide-react';
import type { CoreNeed, TriageState } from '../../state/useUserStore';
import type { ResourceNode, StateGraphShard } from '../../types/graph';
import { ResourceCard } from '../../components/ResourceCard';
import { haversineMiles } from './Haversine';
import { buildAnchorClusters } from './ProximityBundler';
import { US_STATES_AND_DC } from '../triage/TriageSteps';

interface ResourceGraphViewProps {
  triage: TriageState;
  easyRead: boolean;
  onUpdateTriage: (patch: Partial<TriageState>) => void;
}

const NEED_TO_CATEGORIES: Record<CoreNeed, ResourceNode['category'][]> = {
  housing: ['housing', 'food'],
  health: ['medical', 'mental_health'],
  legal: ['legal_rights'],
};

const SAMPLE_ZIP_COORDS: Record<string, { lat: number; lng: number }> = {
  '43215': { lat: 39.9612, lng: -82.9988 },
  '43222': { lat: 39.9584, lng: -83.0289 },
  '43201': { lat: 39.9839, lng: -82.9908 },
  '90028': { lat: 34.1003, lng: -118.3267 },
  '90038': { lat: 34.0933, lng: -118.3266 },
  '78702': { lat: 30.2625, lng: -97.721 },
  '78704': { lat: 30.2493, lng: -97.7689 },
};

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

  useEffect(() => {
    let cancelled = false;
    const loadShard = async () => {
      setLoading(true);
      setShardMissing(false);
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

  const activeOrigin = useMemo(() => {
    if (userCoords) return userCoords;
    const cleanZip = triage.zipCode.trim().slice(0, 5);
    if (cleanZip && SAMPLE_ZIP_COORDS[cleanZip]) {
      return SAMPLE_ZIP_COORDS[cleanZip];
    }
    return null;
  }, [userCoords, triage.zipCode]);

  const filteredNodes = useMemo(() => {
    if (!shard) return [];

    const allowedCategories =
      triage.needs.length > 0
        ? new Set(triage.needs.flatMap((n) => NEED_TO_CATEGORIES[n]))
        : null;

    const scored = shard.nodes.map((node) => {
      let score = 0;
      if (allowedCategories && allowedCategories.has(node.category)) score += 3;
      for (const id of triage.identities) {
        if (node.tags.includes(id)) score += 2;
      }
      const dist = activeOrigin
        ? haversineMiles(activeOrigin.lat, activeOrigin.lng, node.latitude, node.longitude)
        : null;
      return { node, score, dist };
    });

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.dist !== null && b.dist !== null) return a.dist - b.dist;
      return a.node.name.localeCompare(b.node.name);
    });

    return scored;
  }, [shard, triage.needs, triage.identities, activeOrigin]);

  const { clusters, standalone } = useMemo(
    () => buildAnchorClusters(filteredNodes.map((item) => item.node)),
    [filteredNodes],
  );

  const distById = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const item of filteredNodes) {
      map.set(item.node.id, item.dist);
    }
    return map;
  }, [filteredNodes]);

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
            </h1>
            <p className="mt-1 text-sm text-[#C8D6D0]">
              {easyRead
                ? 'Only verified clinics, public agencies, and nonprofits — never unvetted strangers or host boards.'
                : 'Verified federal registries, state/county agencies, FQHCs/CCBHCs, and established 501(c)(3)s. Zero host boards.'}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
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
              onChange={(e) => onUpdateTriage({ zipCode: e.target.value.replace(/[^0-9]/g, '') })}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/50"
            />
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
            Offline shard for {triage.selectedState} arrives in Milestone 4
          </h2>
          <p className="mt-1 text-sm text-wb-muted">
            Full sample shards are ready now for <strong>OH</strong>, <strong>CA</strong>, and{' '}
            <strong>TX</strong>. Switch states above to explore them, or use the verified national
            directories below right now.
          </p>
        </div>
      )}

      {!loading && shard && (
        <div className="space-y-6">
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
