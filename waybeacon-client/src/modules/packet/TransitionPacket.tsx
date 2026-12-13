import { Printer, Lock, CheckSquare, Square } from 'lucide-react';
import { PrintView } from './PrintView';

export interface PacketChecklistItem {
  id: string;
  label: string;
  plainTip: string;
  easyRead: string;
}

export interface PacketSection {
  id: string;
  title: string;
  items: PacketChecklistItem[];
}

export const PACKET_SECTIONS: readonly PacketSection[] = [
  {
    id: 'vital_docs',
    title: 'Vital Documents',
    items: [
      {
        id: 'doc_birth_cert',
        label: 'Certified Birth Certificate',
        plainTip:
          'Ask your caseworker or county vital records office for a free fee-waiver copy for foster/unhoused youth.',
        easyRead: 'Get an official copy of your birth certificate.',
      },
      {
        id: 'doc_ssn',
        label: 'Social Security Card',
        plainTip:
          'Free replacement from the Social Security Administration; keep the card separate from your wallet.',
        easyRead: 'Get your Social Security card and keep it in a safe place.',
      },
      {
        id: 'doc_state_id',
        label: 'State ID or Driver’s License',
        plainTip:
          'Many states waive ID fees for youth experiencing homelessness or leaving foster care.',
        easyRead: 'Get a free or low-cost State ID.',
      },
      {
        id: 'doc_ward_letter',
        label: 'Foster Care / Ward of Court Verification Letter',
        plainTip:
          'Proves eligibility for Chafee/ETV grants, Medicaid to age 26, and FAFSA independent student status.',
        easyRead: 'Ask for your official letter proving you were in foster care.',
      },
    ],
  },
  {
    id: 'health_autonomy',
    title: 'Health Care Autonomy',
    items: [
      {
        id: 'health_medicaid_26',
        label: 'Enroll in Former Foster Youth Medicaid (to Age 26)',
        plainTip:
          'Federal law guarantees free Medicaid until age 26 if you aged out of foster care at 18+, regardless of income or state move.',
        easyRead: 'Sign up for free Medicaid health insurance until age 26.',
      },
      {
        id: 'health_rx',
        label: 'Transfer Prescriptions & Immunization Records',
        plainTip:
          'Write down medication names, doses, and pharmacy phone numbers before changing clinics.',
        easyRead: 'Write down your medicines and move them to a clinic you trust.',
      },
      {
        id: 'health_fqhc',
        label: 'Locate an FQHC (Community Clinic) for Medical, Dental & Vision',
        plainTip:
          'FQHC (Community Clinic): treats you for free or very low cost even without insurance, a job, or an ID.',
        easyRead: 'Save the phone number of a free community clinic nearby.',
      },
    ],
  },
  {
    id: 'education_stipends',
    title: 'Education, Disability & Cash Stipends',
    items: [
      {
        id: 'edu_chafee_etv',
        label: 'Apply for Chafee / ETV Grants',
        plainTip:
          'Chafee / ETV: Federal funding for youth who were in foster care at age 14+ to cover rent, groceries, books, and college or trade school.',
        easyRead: 'Apply for free Chafee / ETV money for school, rent, or food.',
      },
      {
        id: 'edu_fafsa',
        label: 'Request FAFSA Dependency Override / Independent Status',
        plainTip:
          'Former foster youth (at age 13+) and unaccompanied homeless youth do not need parent tax forms on FAFSA.',
        easyRead: 'Mark yourself as independent on FAFSA so you do not need parent forms.',
      },
      {
        id: 'edu_hcbs',
        label: 'Check HCBS Waiver & Independent Living Support (If Disabled)',
        plainTip:
          'HCBS Waiver: State-funded home and community care program that pays for independent living support so you do not have to live in an institution.',
        easyRead: 'Ask a local Center for Independent Living about HCBS Waiver support.',
      },
    ],
  },
];

interface TransitionPacketProps {
  checked: Record<string, boolean>;
  notes: Record<string, string>;
  easyRead: boolean;
  selectedState: string;
  onToggleItem: (id: string) => void;
  onSetNote: (id: string, note: string) => void;
}

export function TransitionPacket({
  checked,
  notes,
  easyRead,
  selectedState,
  onToggleItem,
  onSetNote,
}: TransitionPacketProps) {
  const totalItems = PACKET_SECTIONS.reduce((sum, s) => sum + s.items.length, 0);
  const doneItems = PACKET_SECTIONS.reduce(
    (sum, s) => sum + s.items.filter((i) => checked[i.id]).length,
    0,
  );
  const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

  return (
    <section aria-labelledby="packet-heading" className="space-y-6">
      <div className="no-print overflow-hidden rounded-3xl border border-wb-border bg-wb-brandDeep p-5 text-[#E2DCD0] shadow-[0_12px_36px_-14px_rgba(21,53,43,0.22)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-wb-accent">
              Local-Only Personal Checklist
            </p>
            <h1 id="packet-heading" className="mt-1 font-heading text-2xl font-bold text-white">
              My Transition Packet
            </h1>
            <p className="mt-1 text-sm text-[#C8D6D0]">
              {doneItems} of {totalItems} steps complete ({pct}%) · Saved only on this device.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-wb-accent px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:brightness-110"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>
        </div>

        {/* Sleek Completion Bar */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-wb-accent transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <aside className="mt-4 rounded-2xl border border-white/15 bg-white/5 p-3.5 text-xs text-[#E2DCD0]">
          <p className="flex items-start gap-2">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-wb-accent" aria-hidden="true" />
            <span>
              <strong>Offline Document Locker Tips (no cloud needed):</strong> Photograph vital
              papers and store an encrypted copy on a small password-locked USB drive or a sealed
              paper envelope with a trusted caseworker—avoid saving IDs on shared devices.
            </span>
          </p>
        </aside>
      </div>

      <div className="no-print space-y-5">
        {PACKET_SECTIONS.map((section) => (
          <div key={section.id} className="wb-card-surface rounded-3xl p-5 sm:p-6">
            <h2 className="font-heading text-lg font-bold text-wb-brand">{section.title}</h2>
            <div className="mt-3.5 space-y-3">
              {section.items.map((item) => {
                const isChecked = Boolean(checked[item.id]);
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 transition ${
                      isChecked
                        ? 'border-wb-brand/30 bg-wb-pill/60'
                        : 'border-wb-border bg-wb-bg/70'
                    }`}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      onClick={() => onToggleItem(item.id)}
                      className="flex min-h-[44px] w-full items-start gap-3 text-left"
                    >
                      {isChecked ? (
                        <CheckSquare
                          className="mt-0.5 h-5 w-5 shrink-0 text-wb-brand"
                          aria-hidden="true"
                        />
                      ) : (
                        <Square
                          className="mt-0.5 h-5 w-5 shrink-0 text-wb-muted"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <span
                          className={`font-heading text-sm font-bold ${
                            isChecked ? 'line-through opacity-75' : 'text-wb-ink'
                          }`}
                        >
                          {item.label}
                        </span>
                        <p className="mt-0.5 text-xs text-wb-muted">
                          {easyRead ? item.easyRead : item.plainTip}
                        </p>
                      </div>
                    </button>

                    <div className="mt-2.5 pl-8">
                      <label htmlFor={`note-${item.id}`} className="sr-only">
                        Personal note for {item.label}
                      </label>
                      <input
                        id={`note-${item.id}`}
                        type="text"
                        placeholder="Optional local note (phone number, office hours, appointment)..."
                        value={notes[item.id] ?? ''}
                        onChange={(e) => onSetNote(item.id, e.target.value)}
                        className="min-h-[40px] w-full rounded-xl border border-wb-border bg-wb-card px-3 py-1.5 text-xs text-wb-ink"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <PrintView checked={checked} notes={notes} selectedState={selectedState} />
    </section>
  );
}
