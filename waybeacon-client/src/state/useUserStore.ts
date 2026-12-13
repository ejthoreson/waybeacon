import { useCallback, useEffect, useState } from 'react';

export type ActiveTab = 'triage' | 'resources' | 'packet';
export type CoreNeed = 'housing' | 'health' | 'legal';
export type IdentityTag = 'foster_youth' | 'disability' | 'housing_unstable';

export interface UserPreferences {
  calmMode: boolean;
  fontScale: number; // 0.9 | 1 | 1.15 | 1.3
  easyRead: boolean;
}

export interface TriageState {
  immediateDanger: boolean | null;
  coercionOrConfiscatedDocs: boolean;
  selectedState: string;
  needs: CoreNeed[];
  identities: IdentityTag[];
  zipCode: string;
  completed: boolean;
}

export interface WayBeaconLocalState {
  prefs: UserPreferences;
  triage: TriageState;
  packetChecked: Record<string, boolean>;
  packetNotes: Record<string, string>;
}

export const STORAGE_KEY = 'waybeacon.local.v1';

export const DEFAULT_STATE: WayBeaconLocalState = {
  prefs: {
    calmMode: false,
    fontScale: 1,
    easyRead: false,
  },
  triage: {
    immediateDanger: null,
    coercionOrConfiscatedDocs: false,
    selectedState: 'OH',
    needs: [],
    identities: [],
    zipCode: '',
    completed: false,
  },
  packetChecked: {},
  packetNotes: {},
};

const FONT_STEPS = [0.9, 1, 1.15, 1.3] as const;

function readStoredState(): WayBeaconLocalState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<WayBeaconLocalState>;
    return {
      prefs: { ...DEFAULT_STATE.prefs, ...(parsed.prefs ?? {}) },
      triage: { ...DEFAULT_STATE.triage, ...(parsed.triage ?? {}) },
      packetChecked: { ...(parsed.packetChecked ?? {}) },
      packetNotes: { ...(parsed.packetNotes ?? {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useUserStore() {
  const [state, setState] = useState<WayBeaconLocalState>(readStoredState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota or private browsing restriction; continue safely in memory.
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-calm', state.prefs.calmMode ? 'true' : 'false');
    root.style.setProperty('--wb-font-scale', String(state.prefs.fontScale));
  }, [state.prefs.calmMode, state.prefs.fontScale]);

  const toggleCalmMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      prefs: { ...prev.prefs, calmMode: !prev.prefs.calmMode },
    }));
  }, []);

  const toggleEasyRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      prefs: { ...prev.prefs, easyRead: !prev.prefs.easyRead },
    }));
  }, []);

  const stepFontScale = useCallback((direction: 'down' | 'reset' | 'up') => {
    setState((prev) => {
      if (direction === 'reset') {
        return { ...prev, prefs: { ...prev.prefs, fontScale: 1 } };
      }
      const idx = FONT_STEPS.findIndex((s) => s >= prev.prefs.fontScale - 0.01);
      const safeIdx = idx === -1 ? 1 : idx;
      const nextIdx =
        direction === 'up'
          ? Math.min(FONT_STEPS.length - 1, safeIdx + 1)
          : Math.max(0, safeIdx - 1);
      return { ...prev, prefs: { ...prev.prefs, fontScale: FONT_STEPS[nextIdx] } };
    });
  }, []);

  const updateTriage = useCallback((patch: Partial<TriageState>) => {
    setState((prev) => ({
      ...prev,
      triage: { ...prev.triage, ...patch },
    }));
  }, []);

  const togglePacketItem = useCallback((itemId: string) => {
    setState((prev) => ({
      ...prev,
      packetChecked: {
        ...prev.packetChecked,
        [itemId]: !prev.packetChecked[itemId],
      },
    }));
  }, []);

  const setPacketNote = useCallback((itemId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      packetNotes: {
        ...prev.packetNotes,
        [itemId]: note,
      },
    }));
  }, []);

  const resetLocalState = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  return {
    state,
    toggleCalmMode,
    toggleEasyRead,
    stepFontScale,
    updateTriage,
    togglePacketItem,
    setPacketNote,
    resetLocalState,
  };
}
