import { useEffect, useState } from 'react';
import { BookOpen, EyeOff, Volume2, VolumeX, Type } from 'lucide-react';
import type { UserPreferences } from '../state/useUserStore';
import { QuickExit } from './QuickExit';

interface AccessibilityBarProps {
  prefs: UserPreferences;
  onToggleCalm: () => void;
  onStepFont: (direction: 'down' | 'reset' | 'up') => void;
  onToggleEasyRead: () => void;
  onResetState: () => void;
  readAloudTargetId?: string;
}

export function AccessibilityBar({
  prefs,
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
      className="no-print sticky top-0 z-[100] border-b border-wb-border bg-wb-card/95 backdrop-blur-sm"
      role="region"
      aria-label="Accessibility and quick exit toolbar"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleCalm}
            aria-pressed={prefs.calmMode}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold ${
              prefs.calmMode
                ? 'border-wb-brand bg-wb-brand text-white'
                : 'border-wb-border bg-wb-bg text-wb-ink'
            }`}
          >
            <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{prefs.calmMode ? 'Calm Mode: On' : 'Calm Mode'}</span>
          </button>

          <div
            className="inline-flex min-h-[44px] items-center rounded-lg border border-wb-border bg-wb-bg px-1"
            role="group"
            aria-label="Text size controls"
          >
            <Type className="ml-2 mr-1 h-4 w-4 text-wb-muted" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onStepFont('down')}
              aria-label="Decrease text size"
              className="min-h-[40px] min-w-[36px] rounded px-2 text-sm font-bold text-wb-ink hover:bg-wb-pill"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onStepFont('reset')}
              aria-label={`Reset text size, currently ${scalePct} percent`}
              className="min-h-[40px] rounded px-2 text-xs font-semibold text-wb-muted hover:bg-wb-pill"
            >
              {scalePct}%
            </button>
            <button
              type="button"
              onClick={() => onStepFont('up')}
              aria-label="Increase text size"
              className="min-h-[40px] min-w-[36px] rounded px-2 text-sm font-bold text-wb-ink hover:bg-wb-pill"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleEasyRead}
            aria-pressed={prefs.easyRead}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold ${
              prefs.easyRead
                ? 'border-wb-brand bg-wb-brand text-white'
                : 'border-wb-border bg-wb-bg text-wb-ink'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{prefs.easyRead ? 'Easy Read: On' : 'Easy Read'}</span>
          </button>

          <button
            type="button"
            onClick={handleReadAloud}
            disabled={!speechSupported}
            aria-pressed={speaking}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-wb-border bg-wb-bg px-3 py-2 text-sm font-semibold text-wb-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            {speaking ? (
              <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{speaking ? 'Stop Reading' : 'Read Aloud'}</span>
          </button>
        </div>

        <QuickExit onBeforeExit={onResetState} />
      </div>
    </header>
  );
}
