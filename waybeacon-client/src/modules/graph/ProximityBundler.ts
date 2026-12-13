import type { ResourceNode } from '../../types/graph';
import { haversineMiles } from './Haversine';

export interface AnchorCluster {
  id: string;
  city: string;
  nodes: ResourceNode[];
  maxSpanMiles: number;
}

export const CLUSTER_RADIUS_MILES = 3.0;

/**
 * Group resources within 3.0 straight-line miles into "Community Anchor Clusters"
 * (connected components) so users can see multi-service hubs in the same area.
 */
export function buildAnchorClusters(
  nodes: ResourceNode[],
  radiusMiles: number = CLUSTER_RADIUS_MILES,
): { clusters: AnchorCluster[]; standalone: ResourceNode[] } {
  const visited = new Set<string>();
  const clusters: AnchorCluster[] = [];
  const standalone: ResourceNode[] = [];

  for (const start of nodes) {
    if (visited.has(start.id)) continue;

    const queue: ResourceNode[] = [start];
    const group: ResourceNode[] = [];
    visited.add(start.id);

    while (queue.length > 0) {
      const current = queue.shift()!;
      group.push(current);

      for (const candidate of nodes) {
        if (visited.has(candidate.id)) continue;
        const dist = haversineMiles(
          current.latitude,
          current.longitude,
          candidate.latitude,
          candidate.longitude,
        );
        if (dist <= radiusMiles) {
          visited.add(candidate.id);
          queue.push(candidate);
        }
      }
    }

    if (group.length >= 2) {
      let maxSpan = 0;
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          const d = haversineMiles(
            group[i].latitude,
            group[i].longitude,
            group[j].latitude,
            group[j].longitude,
          );
          if (d > maxSpan) maxSpan = d;
        }
      }
      clusters.push({
        id: `cluster-${group.map((n) => n.id).sort().join('-')}`,
        city: group[0].city,
        nodes: group,
        maxSpanMiles: Number(maxSpan.toFixed(1)),
      });
    } else {
      standalone.push(group[0]);
    }
  }

  return { clusters, standalone };
}
