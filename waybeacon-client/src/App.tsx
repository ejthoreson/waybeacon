import { useState } from 'react';
import { AccessibilityBar } from './components/AccessibilityBar';
import { CrisisBanner } from './components/CrisisBanner';
import { Navigation } from './components/Navigation';
import { TriageWizard } from './modules/triage/TriageWizard';
import { ResourceGraphView } from './modules/graph/ResourceGraphView';
import { TransitionPacket } from './modules/packet/TransitionPacket';
import { type ActiveTab, useUserStore } from './state/useUserStore';

export default function App() {
  const {
    state,
    toggleCalmMode,
    toggleEasyRead,
    stepFontScale,
    updateTriage,
    togglePacketItem,
    setPacketNote,
    resetLocalState,
  } = useUserStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('triage');
  const [hotlinesOpen, setHotlinesOpen] = useState(false);

  const crisisElevated =
    state.triage.immediateDanger === true || state.triage.coercionOrConfiscatedDocs;

  return (
    <div className="min-h-screen bg-wb-bg text-wb-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-full focus:bg-wb-brandDeep focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <AccessibilityBar
        prefs={state.prefs}
        selectedState={state.triage.selectedState}
        onToggleCalm={toggleCalmMode}
        onStepFont={stepFontScale}
        onToggleEasyRead={toggleEasyRead}
        onResetState={resetLocalState}
      />

      <Navigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hotlinesOpen={hotlinesOpen || crisisElevated}
        onToggleHotlines={() => setHotlinesOpen((v) => !v)}
      />

      <CrisisBanner
        open={hotlinesOpen}
        elevated={crisisElevated}
        easyRead={state.prefs.easyRead}
      />

      <main id="main-content" className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        {activeTab === 'triage' && (
          <TriageWizard
            triage={state.triage}
            easyRead={state.prefs.easyRead}
            onUpdate={updateTriage}
            onFinish={() => setActiveTab('resources')}
          />
        )}

        {activeTab === 'resources' && (
          <ResourceGraphView
            triage={state.triage}
            easyRead={state.prefs.easyRead}
            onUpdateTriage={updateTriage}
          />
        )}

        {activeTab === 'packet' && (
          <TransitionPacket
            checked={state.packetChecked}
            notes={state.packetNotes}
            easyRead={state.prefs.easyRead}
            selectedState={state.triage.selectedState}
            onToggleItem={togglePacketItem}
            onSetNote={setPacketNote}
          />
        )}
      </main>

      <footer className="no-print mt-10 border-t border-wb-border bg-wb-card/60 px-4 py-6 text-xs text-wb-muted">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <strong className="text-wb-ink">Suggest a resource update:</strong>{' '}
            <a
              href="mailto:updates@waybeacon.org?subject=WayBeacon%20Resource%20Update"
              className="font-semibold text-wb-brand underline hover:text-wb-ink"
            >
              updates@waybeacon.org
            </a>{' '}
            — report a broken phone number, closed clinic, or verified local program.
          </p>
          <p className="text-[11px] text-wb-muted">
            Email is not monitored 24/7 for emergencies — dial <strong>911</strong>,{' '}
            <strong>988</strong>, or <strong>211</strong> for immediate help.
          </p>
        </div>
      </footer>
    </div>
  );
}
