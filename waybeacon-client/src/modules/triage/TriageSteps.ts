import type { CoreNeed, IdentityTag } from '../../state/useUserStore';

export interface TriageChoice<T extends string> {
  id: T;
  title: string;
  summary: string;
  easyRead: string;
  plainDefinitions?: { term: string; definition: string }[];
}

export const PLAIN_ENGLISH_GLOSSARY = {
  hcbs: {
    term: 'HCBS Waiver',
    definition:
      'State-funded home and community care program that pays for independent living support so you do not have to live in an institution or nursing home.',
  },
  chafee: {
    term: 'Chafee / ETV',
    definition:
      'Federal funding for youth who were in foster care at age 14 or older to cover rent, groceries, books, and college or trade school costs.',
  },
  fqhc: {
    term: 'FQHC (Community Clinic)',
    definition:
      'Community clinic that treats you for free or very low cost even if you have no health insurance, no job, or no ID.',
  },
} as const;

// Hard UX rule: strictly at most 3 choices per triage step.
export const SAFETY_CHOICES: readonly TriageChoice<'danger' | 'coercion' | 'safe'>[] = [
  {
    id: 'danger',
    title: 'Yes — I am in immediate physical danger',
    summary: 'Show 1-tap crisis hotlines and emergency steps right now.',
    easyRead: 'I need urgent safety help right now.',
  },
  {
    id: 'coercion',
    title: 'Someone is controlling me or holding my ID',
    summary: 'Show free confidential trafficking and runaway safety support first.',
    easyRead: 'Someone took my papers, money, or will not let me leave.',
  },
  {
    id: 'safe',
    title: 'I am safe right now — help me find resources',
    summary: 'Continue to pick your state and what you need most today.',
    easyRead: 'I am safe right now. Show me local help.',
  },
] as const;

export const CORE_NEED_CHOICES: readonly TriageChoice<CoreNeed>[] = [
  {
    id: 'housing',
    title: 'Safe Shelter & Housing',
    summary: 'Verified youth shelters, Coordinated Entry intake, and emergency food support.',
    easyRead: 'A safe place to sleep tonight, housing help, or food.',
  },
  {
    id: 'health',
    title: 'Free Medical & Mental Health Care',
    summary: 'Free or low-cost community health clinics and youth mental health care.',
    easyRead: 'Free doctors, prescriptions, or someone to talk to.',
    plainDefinitions: [PLAIN_ENGLISH_GLOSSARY.fqhc],
  },
  {
    id: 'legal',
    title: 'Aging Out / Legal Rights / Documents',
    summary: 'Vital IDs, independent living support, disability waivers, and foster stipends.',
    easyRead: 'Birth certificate, state ID, cash grants, and your legal rights.',
    plainDefinitions: [PLAIN_ENGLISH_GLOSSARY.chafee, PLAIN_ENGLISH_GLOSSARY.hcbs],
  },
] as const;

export const IDENTITY_CHOICES: readonly TriageChoice<IdentityTag>[] = [
  {
    id: 'foster_youth',
    title: 'Former Foster Youth (Age 14–26)',
    summary: 'Prioritize Chafee / ETV grants, Medicaid to 26, and independent living offices.',
    easyRead: 'I am in foster care or left foster care.',
    plainDefinitions: [PLAIN_ENGLISH_GLOSSARY.chafee],
  },
  {
    id: 'disability',
    title: 'Youth with Disabilities / Neurodivergent',
    summary: 'Prioritize Centers for Independent Living (CILs) and HCBS Waiver navigation.',
    easyRead: 'I have a disability, ADHD, autism, or need extra living support.',
    plainDefinitions: [PLAIN_ENGLISH_GLOSSARY.hcbs],
  },
  {
    id: 'housing_unstable',
    title: 'Housing-Unstable or Unaccompanied Youth',
    summary: 'Prioritize immediate safe shelter intake, 24/7 youth drop-in centers, and hot meals.',
    easyRead: 'I do not have a steady place to sleep right now.',
  },
] as const;

export const US_STATES_AND_DC: readonly { code: string; name: string }[] = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California (Mock shard ready)' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio (Mock shard ready)' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas (Mock shard ready)' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
];
