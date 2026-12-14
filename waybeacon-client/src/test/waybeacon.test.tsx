import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import axe from 'axe-core';
import { haversineMiles } from '../modules/graph/Haversine';
import { buildAnchorClusters } from '../modules/graph/ProximityBundler';
import { performQuickExit, QUICK_EXIT_URL } from '../components/QuickExit';
import { OfflineBadge } from '../components/OfflineBadge';
import {
  CORE_NEED_CHOICES,
  IDENTITY_CHOICES,
  SAFETY_CHOICES,
} from '../modules/triage/TriageSteps';
import { ResourceCard } from '../components/ResourceCard';
import App from '../App';
import type { ResourceNode } from '../types/graph';

const MOCK_NODES: ResourceNode[] = [
  {
    id: 'n1',
    name: 'Clinic A (FQHC)',
    category: 'medical',
    organization_type: 'fqhc',
    description_plain: 'Free clinic.',
    easy_read_bullets: ['Free doctors.'],
    address: '100 Main St',
    address_confidential: false,
    city: 'Columbus',
    state: 'OH',
    zip_code: '43215',
    latitude: 39.9612,
    longitude: -82.9988,
    phone: '614-555-0100',
    free_or_low_cost: true,
    no_id_required: true,
    no_fixed_address_allowed: true,
    tags: ['fqhc'],
    source_name: 'HRSA Test',
    source_verified_iso: '2026-12-13T00:00:00Z',
  },
  {
    id: 'n2',
    name: 'Confidential Youth Shelter Intake',
    category: 'housing',
    organization_type: 'federal',
    description_plain: 'Safe emergency shelter intake.',
    address: 'Confidential — Call for intake location',
    address_confidential: true,
    city: 'Columbus',
    state: 'OH',
    zip_code: '43215',
    latitude: 39.972,
    longitude: -82.995,
    phone: '614-555-0199',
    free_or_low_cost: true,
    no_id_required: true,
    no_fixed_address_allowed: true,
    tags: ['coordinated_entry'],
    source_name: 'HUD Test',
    source_verified_iso: '2026-12-13T00:00:00Z',
  },
  {
    id: 'n3',
    name: 'Far Regional Center',
    category: 'legal_rights',
    organization_type: 'nonprofit',
    description_plain: 'Independent living center.',
    address: '900 Far Rd',
    address_confidential: false,
    city: 'Cleveland',
    state: 'OH',
    zip_code: '44114',
    latitude: 41.4993,
    longitude: -81.6944,
    phone: '216-555-0144',
    free_or_low_cost: true,
    no_id_required: true,
    no_fixed_address_allowed: true,
    tags: ['disability'],
    source_name: 'ACL Test',
    source_verified_iso: '2026-12-13T00:00:00Z',
  },
];

describe('WayBeacon core invariants', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('enforces max 3 choices on every guided triage screen', () => {
    expect(SAFETY_CHOICES.length).toBeLessThanOrEqual(3);
    expect(CORE_NEED_CHOICES.length).toBeLessThanOrEqual(3);
    expect(IDENTITY_CHOICES.length).toBeLessThanOrEqual(3);
  });

  it('computes accurate Haversine distances and 3-mile same-area clusters', () => {
    const closeDist = haversineMiles(39.9612, -82.9988, 39.972, -82.995);
    expect(closeDist).toBeGreaterThan(0.5);
    expect(closeDist).toBeLessThan(1.5);

    const { clusters, standalone } = buildAnchorClusters(MOCK_NODES, 3.0);
    expect(clusters).toHaveLength(1);
    expect(clusters[0].nodes.map((n) => n.id).sort()).toEqual(['n1', 'n2']);
    expect(standalone.map((n) => n.id)).toEqual(['n3']);
  });

  it('wipes localStorage, sessionStorage, and replaces location with weather.gov on Quick Exit', async () => {
    window.localStorage.setItem('waybeacon.local.v1', '{"test":true}');
    window.sessionStorage.setItem('temp', 'secret');
    const redirectMock = vi.fn();

    await performQuickExit(redirectMock);

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(redirectMock).toHaveBeenCalledWith(QUICK_EXIT_URL);
  });

  it('hides street address and renders tel: URI for confidential shelters', () => {
    render(<ResourceCard node={MOCK_NODES[1]} easyRead={false} />);
    expect(screen.getByText(/Confidential address/i)).toBeInTheDocument();
    const callLink = screen.getByRole('link', { name: /Call 614-555-0199/i });
    expect(callLink).toHaveAttribute('href', 'tel:6145550199');
  });

  it('toggles Calm Mode and persists Transition Packet checkboxes in localStorage', () => {
    render(<App />);

    const calmBtn = screen.getByRole('button', { name: /Calm Mode/i });
    fireEvent.click(calmBtn);
    expect(document.documentElement.getAttribute('data-calm')).toBe('true');

    fireEvent.click(screen.getByRole('tab', { name: /My Transition Packet/i }));
    const checkbox = screen.getByRole('checkbox', { name: /Certified Birth Certificate/i });
    fireEvent.click(checkbox);
    expect(checkbox).toHaveAttribute('aria-checked', 'true');

    const stored = window.localStorage.getItem('waybeacon.local.v1') ?? '';
    expect(stored).toContain('"calmMode":true');
    expect(stored).toContain('"doc_birth_cert":true');
  });

  it('shows a calm offline status badge when the browser disconnects', () => {
    const onLineSpy = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    render(<OfflineBadge />);
    expect(screen.getByRole('status')).toHaveTextContent(/Offline mode/i);
    onLineSpy.mockRestore();
  });

  it('immediately opens 1-tap crisis numbers when immediate danger is selected', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Yes — I am in immediate physical danger/i }));
    expect(screen.getByRole('heading', { name: /Immediate 1-Tap Crisis/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Call 911/i })).toHaveAttribute('href', 'tel:911');
    expect(screen.getByRole('link', { name: /Call or Text 988/i })).toHaveAttribute('href', 'tel:988');
  });

  it('renders the safety-scoped resource update email footer cleanly', () => {
    render(<App />);
    const link = screen.getByRole('link', { name: /updates@waybeacon\.org/i });
    expect(link).toHaveAttribute(
      'href',
      'mailto:updates@waybeacon.org?subject=WayBeacon%20Resource%20Update',
    );
    expect(document.body.textContent ?? '').not.toMatch(/personal situation/i);
  });

  it('passes axe-core WCAG accessibility checks across all tabs and Calm Mode', async () => {
    const { container } = render(<App />);

    // Triage view (Warm Daylight)
    const triageAudit = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } }, // jsdom does not compute CSS vars
    });
    expect(triageAudit.violations).toEqual([]);

    // Transition Packet view in Calm Mode
    fireEvent.click(screen.getByRole('button', { name: /Calm Mode/i }));
    fireEvent.click(screen.getByRole('tab', { name: /My Transition Packet/i }));
    const packetAudit = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(packetAudit.violations).toEqual([]);
  });
});
