import { PhoneCall, ExternalLink, MapPin, ShieldCheck, Lock } from 'lucide-react';
import type { ResourceNode } from '../types/graph';

interface ResourceCardProps {
  node: ResourceNode;
  easyRead: boolean;
  distanceMiles?: number | null;
}

const CATEGORY_LABELS: Record<ResourceNode['category'], string> = {
  housing: 'Safe Shelter & Housing',
  medical: 'Medical Care',
  mental_health: 'Mental Health',
  legal_rights: 'Legal Rights & Independence',
  food: 'Food & Daily Basics',
};

const ORG_LABELS: Record<ResourceNode['organization_type'], string> = {
  federal: 'Verified Federal Registry',
  state_agency: 'State / County Agency',
  fqhc: 'FQHC Community Clinic',
  nonprofit: 'Verified 501(c)(3) Nonprofit',
};

function sanitizeTelHref(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, '');
  return `tel:${digits}`;
}

export function ResourceCard({ node, easyRead, distanceMiles }: ResourceCardProps) {
  return (
    <article className="rounded-xl border border-wb-border bg-wb-card p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-wb-pill px-2.5 py-0.5 text-xs font-bold text-wb-brand">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{ORG_LABELS[node.organization_type]}</span>
          </span>
          <span className="ml-2 inline-block rounded-full border border-wb-border px-2.5 py-0.5 text-xs font-semibold text-wb-muted">
            {CATEGORY_LABELS[node.category]}
          </span>
        </div>

        {typeof distanceMiles === 'number' && (
          <span className="rounded-md bg-wb-bg px-2 py-0.5 text-xs font-bold text-wb-ink">
            ~{distanceMiles.toFixed(1)} mi away
          </span>
        )}
      </div>

      <h3 className="mt-2 font-heading text-lg font-bold text-wb-ink">{node.name}</h3>

      {easyRead && node.easy_read_bullets && node.easy_read_bullets.length > 0 ? (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-wb-ink">
          {node.easy_read_bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-wb-muted">{node.description_plain}</p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
        {node.free_or_low_cost && (
          <span className="rounded bg-wb-pill px-2 py-0.5 font-semibold text-wb-ink">
            Free / Low-Cost
          </span>
        )}
        {node.no_id_required && (
          <span className="rounded bg-wb-pill px-2 py-0.5 font-semibold text-wb-ink">
            No ID Required
          </span>
        )}
        {node.no_fixed_address_allowed && (
          <span className="rounded bg-wb-pill px-2 py-0.5 font-semibold text-wb-ink">
            No Fixed Address Needed
          </span>
        )}
      </div>

      <div className="mt-3 flex items-start gap-2 text-sm text-wb-ink">
        {node.address_confidential ? (
          <>
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-wb-accent" aria-hidden="true" />
            <span>
              <strong>Confidential address</strong> — Call for safe intake location ({node.city},{' '}
              {node.state} {node.zip_code})
            </span>
          </>
        ) : (
          <>
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-wb-brand" aria-hidden="true" />
            <span>
              {node.address}, {node.city}, {node.state} {node.zip_code}
            </span>
          </>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a
          href={sanitizeTelHref(node.phone)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-wb-brand px-4 py-2 text-sm font-bold text-white hover:opacity-95"
        >
          <PhoneCall className="h-4 w-4" aria-hidden="true" />
          <span>Call {node.phone}</span>
        </a>

        {node.website && (
          <a
            href={node.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-wb-border bg-wb-bg px-3.5 py-2 text-sm font-semibold text-wb-ink hover:bg-wb-pill"
          >
            <span>Official Website</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        )}
      </div>

      <p className="mt-3 text-xs text-wb-muted">
        Hours and bed availability can change — please call ahead when possible. Source:{' '}
        {node.source_name}.
      </p>
    </article>
  );
}
