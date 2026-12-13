import { CloudSun } from 'lucide-react';

export const QUICK_EXIT_URL = 'https://weather.gov';

export async function performQuickExit(
  redirectFn: (url: string) => void = (url) => window.location.replace(url),
): Promise<void> {
  try {
    window.localStorage.clear();
  } catch {
    // Ignore storage restriction errors during emergency exit.
  }

  try {
    window.sessionStorage.clear();
  } catch {
    // Ignore storage restriction errors during emergency exit.
  }

  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore speech API errors.
  }

  try {
    if ('caches' in window && typeof window.caches?.keys === 'function') {
      const keys = await Promise.race([
        window.caches.keys(),
        new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 120)),
      ]);
      await Promise.allSettled(
        keys
          .filter(
            (k) => k.toLowerCase().includes('user') || k.toLowerCase().includes('waybeacon-state'),
          )
          .map((k) => window.caches.delete(k)),
      );
    }
  } catch {
    // Proceed immediately to redirect regardless of cache purge errors.
  }

  redirectFn(QUICK_EXIT_URL);
}

interface QuickExitProps {
  onBeforeExit?: () => void;
  redirectFn?: (url: string) => void;
}

export function QuickExit({ onBeforeExit, redirectFn }: QuickExitProps) {
  const handleClick = () => {
    onBeforeExit?.();
    void performQuickExit(redirectFn);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-wb-accent px-4 py-1.5 text-xs font-bold tracking-wide text-white shadow-sm transition hover:brightness-110"
      title="Clears saved WayBeacon info on this device and opens weather.gov"
      aria-label="Clear My Info and Quick Exit to weather.gov"
    >
      <CloudSun className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Quick Exit</span>
    </button>
  );
}
