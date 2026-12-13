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

  const crisisElevated =
    state.triage.immediateDanger === true || state.triage.coercionOrConfiscatedDocs;

  return (
    <div className="min-h-screen bg-wb-bg text-wb-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-wb-brand focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <AccessibilityBar
        prefs={state.prefs}
        onToggleCalm={toggleCalmMode}
        onStepFont={stepFontScale}
        onToggleEasyRead={toggleEasyRead}
        onResetState={resetLocalState}
      />

      <CrisisBanner elevated={crisisElevated} easyRead={state.prefs.easyRead} />

      <Navigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        selectedState={state.triage.selectedState}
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
    </div>
  );
}
