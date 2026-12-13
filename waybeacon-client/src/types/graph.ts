export type ResourceCategory =
  | 'housing'
  | 'medical'
  | 'mental_health'
  | 'legal_rights'
  | 'food';

export type OrganizationType = 'federal' | 'state_agency' | 'fqhc' | 'nonprofit';

export type RelationshipType =
  | 'co_located'
  | 'referral_partner'
  | 'within_nearby_cluster';

export interface ResourceNode {
  id: string;
  name: string;
  category: ResourceCategory;
  organization_type: OrganizationType;
  description_plain: string;
  easy_read_bullets?: string[];
  address: string;
  address_confidential?: boolean;
  city: string;
  state: string;
  zip_code: string;
  latitude: number;
  longitude: number;
  phone: string;
  website?: string;
  free_or_low_cost: boolean;
  no_id_required: boolean;
  no_fixed_address_allowed: boolean;
  tags: string[];
  source_name: string;
  source_verified_iso: string;
}

export interface ResourceEdge {
  source_id: string;
  target_id: string;
  relationship_type: RelationshipType;
  distance_miles?: number;
}

export interface StateGraphShard {
  state: string;
  last_updated_iso: string;
  nodes: ResourceNode[];
  edges: ResourceEdge[];
}

export interface StateIndexEntry {
  code: string;
  name: string;
  center_lat: number;
  center_lng: number;
  resource_count: number;
  has_shard: boolean;
  file_bytes?: number;
}

export interface StatesIndex {
  generated_iso: string;
  states: StateIndexEntry[];
}
