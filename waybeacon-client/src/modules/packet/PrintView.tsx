import { PACKET_SECTIONS } from './TransitionPacket';

interface PrintViewProps {
  checked: Record<string, boolean>;
  notes: Record<string, string>;
  selectedState: string;
}

export function PrintView({ checked, notes, selectedState }: PrintViewProps) {
  return (
    <div className="print-only hidden space-y-5 text-black">
      <div className="border-b border-black pb-2">
        <h1 className="text-xl font-bold">WayBeacon — Personal Transition Packet</h1>
        <p className="text-xs">
          State: {selectedState} · Printed locally from your device (zero cloud account)
        </p>
        <p className="mt-1 text-xs">
          24/7 Free Hotlines: Crisis Lifeline 988 · Human Trafficking 1-888-373-7888 (Text HELP to
          233733) · Runaway Safeline 1-800-786-2929 · Local Resources: 211
        </p>
      </div>

      {PACKET_SECTIONS.map((section) => (
        <div key={section.id} className="space-y-2">
          <h2 className="text-base font-bold">{section.title}</h2>
          <ul className="space-y-1.5 text-sm">
            {section.items.map((item) => (
              <li key={item.id} className="leading-snug">
                <span>{checked[item.id] ? '[X]' : '[ ]'} </span>
                <strong>{item.label}</strong> — {item.plainTip}
                {notes[item.id] ? (
                  <div className="pl-6 text-xs">Note: {notes[item.id]}</div>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
