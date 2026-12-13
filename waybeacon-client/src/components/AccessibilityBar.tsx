import { useEffect, useState } from 'react';
import { BookOpen, EyeOff, Volume2, VolumeX, Type } from 'lucide-react';
import type { UserPreferences } from '../state/useUserStore';
import { QuickExit } from './QuickExit';
import { OfflineBadge } from './OfflineBadge';

interface AccessibilityBarProps {
  prefs: UserPreferences;
  selectedState: string;
  onToggleCalm: () => void;
  onStepFont: (direction: 'down' | 'reset' | 'up') => void;
  onToggleEasyRead: () => void;
  onResetState: () => void;
  readAloudTargetId?: string;
}

export function AccessibilityBar({
  prefs,
  selectedState,
  onToggleCalm,
  onStepFont,
  onToggleEasyRead,
  onResetState,
  readAloudTargetId = 'main-content',
}: AccessibilityBarProps) {
  const [speaking, setSpeaking] = useState(false);
  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  const handleReadAloud = () => {
    if (!speechSupported) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const container = document.getElementById(readAloudTargetId);
    const text = (container?.innerText ?? document.body.innerText).trim().slice(0, 4000);
    if (!text) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const scalePct = Math.round(prefs.fontScale * 100);

  return (
    <header
      className="no-print sticky top-0 z-[100] border-b border-white/10 bg-wb-brandDeep text-[#E2DCD0] shadow-md"
      aria-label="WayBeacon header and accessibility controls"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5">
        {/* Brand Identity */}
        <div className="flex items-center gap-2.5">
          <img
            src="/icons/favicon.svg"
            alt="WayBeacon logo"
            className="h-9 w-9 rounded-xl border border-white/15 shadow-sm"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-heading text-base font-bold tracking-tight text-white">
                WayBeacon
              </span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-[#E2DCD0]">
                {selectedState}
              </span>
            </div>
            <OfflineBadge />
          </div>
        </div>

        {/* Sleek Pill Accessibility Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleCalm}
            aria-pressed={prefs.calmMode}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              prefs.calmMode
                ? 'bg-[#E2DCD0] text-[#15352B]'
                : 'bg-white/10 text-[#E2DCD0] hover:bg-white/15'
            }`}
          >
            <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{prefs.calmMode ? 'Calm Mode: On' : 'Calm Mode'}</span>
          </button>

          <div
            className="inline-flex min-h-[40px] items-center rounded-full bg-white/10 px-1"
            role="group"
            aria-label="Text size controls"
          >
            <Type className="ml-2 mr-0.5 h-3.5 w-3.5 opacity-75" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onStepFont('down')}
              aria-label="Decrease text size"
              className="min-h-[34px] min-w-[30px] rounded-full px-1.5 text-xs font-bold hover:bg-white/15"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onStepFont('reset')}
              aria-label={`Reset text size, currently ${scalePct} percent`}
              className="min-h-[34px] rounded-full px-1.5 text-[11px] font-semibold opacity-90 hover:bg-white/15"
            >
              {scalePct}%
            </button>
            <button
              type="button"
              onClick={() => onStepFont('up')}
              aria-label="Increase text size"
              className="min-h-[34px] min-w-[30px] rounded-full px-1.5 text-xs font-bold hover:bg-white/15"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleEasyRead}
            aria-pressed={prefs.easyRead}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              prefs.easyRead
                ? 'bg-[#E2DCD0] text-[#15352B]'
                : 'bg-white/10 text-[#E2DCD0] hover:bg-white/15'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{prefs.easyRead ? 'Easy Read: On' : 'Easy Read'}</span>
          </button>

          <button
            type="button"
            onClick={handleReadAloud}
            disabled={!speechSupported}
            aria-pressed={speaking}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#E2DCD0] transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {speaking ? (
              <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{speaking ? 'Stop' : 'Listen'}</span>
          </button>

          <QuickExit onBeforeExit={onResetState} />
        </div>
      </div>
    </header>
  );
}
