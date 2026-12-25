import {
  AffidavitParagraph,
  CasePackExtras,
  CaseProfile,
  ChecklistItem,
  ClaimCalculationSettings,
  ClaimLineItem,
  EvidenceExhibit,
  HygieneFinding,
  JurisdictionCode,
  JurisdictionSpec,
  MatterCategory,
  OralOutline,
  ServiceFilingEntry,
  SubpoenaRecord,
  WitnessQuestion,
  WitnessRecord,
  WitnessStatement,
} from '../types/legal';

export const JURISDICTIONS: Record<JurisdictionCode, JurisdictionSpec> = {
  NSW: {
    code: 'NSW',
    name: 'New South Wales',
    courtTiers: [
      'NCAT (NSW Civil & Administrative Tribunal)',
      'Local Court of NSW (Small Claims / General)',
      'District Court of NSW',
      'Supreme Court of NSW',
    ],
    proceduralRules: 'Uniform Civil Procedure Rules 2005 (NSW) & Civil Procedure Act 2005 (NSW)',
    evidenceAct: 'Evidence Act 1995 (NSW)',
    feeWaiverNote:
      'Eligible concession card holders or litigants experiencing financial hardship may apply for postponement or waiver of filing fees under the Civil Procedure Regulation 2017 (NSW).',
    legalAidName: 'LawAccess NSW',
    legalAidPhone: '1300 888 529',
    legalAidHours: 'Mon–Fri, 9:00 am – 5:00 pm AEST',
    dutyLawyerNote:
      'Local Court duty solicitors assist with criminal, AVO, and select civil mentions. Arrive at least 45 minutes prior to list call.',
  },
  VIC: {
    code: 'VIC',
    name: 'Victoria',
    courtTiers: [
      'VCAT (Victorian Civil & Administrative Tribunal)',
      "Magistrates' Court of Victoria",
      'County Court of Victoria',
      'Supreme Court of Victoria',
    ],
    proceduralRules: "Magistrates' Court General Civil Procedure Rules 2020 (Vic) & Civil Procedure Act 2010 (Vic)",
    evidenceAct: 'Evidence Act 2008 (Vic)',
    feeWaiverNote:
      'Health Care Card holders and applicants facing financial hardship may submit a Fee Waiver Application with supporting income evidence at the registry.',
    legalAidName: 'Victoria Legal Aid',
    legalAidPhone: '1300 792 387',
    legalAidHours: 'Mon–Fri, 8:00 am – 6:00 pm AEST',
    dutyLawyerNote:
      'Overarching obligations under the Civil Procedure Act 2010 (Vic) apply to self-represented parties, including acting honestly and narrowing issues in dispute.',
  },
  QLD: {
    code: 'QLD',
    name: 'Queensland',
    courtTiers: [
      'QCAT (Queensland Civil & Administrative Tribunal)',
      'Magistrates Court of Queensland',
      'District Court of Queensland',
      'Supreme Court of Queensland',
    ],
    proceduralRules: 'Uniform Civil Procedure Rules 1999 (Qld)',
    evidenceAct: 'Evidence Act 1977 (Qld)',
    feeWaiverNote:
      'Form 49 (QCAT) or Supreme/District/Magistrates fee reduction applications are available for concession holders and financial hardship.',
    legalAidName: 'Legal Aid Queensland',
    legalAidPhone: '1300 651 188',
    legalAidHours: 'Mon–Fri, 8:30 am – 5:00 pm AEST',
    dutyLawyerNote:
      'QCAT minor civil disputes generally require parties to represent themselves unless leave for legal representation is granted.',
  },
  WA: {
    code: 'WA',
    name: 'Western Australia',
    courtTiers: [
      'State Administrative Tribunal (SAT)',
      'Magistrates Court of Western Australia',
      'District Court of Western Australia',
      'Supreme Court of Western Australia',
    ],
    proceduralRules: 'Magistrates Court (Civil Proceedings) Rules 2005 (WA)',
    evidenceAct: 'Evidence Act 1906 (WA)',
    feeWaiverNote:
      'Eligible individuals may lodge a Form 1A Application to Reduce Fee on financial hardship or concession grounds.',
    legalAidName: 'Legal Aid WA',
    legalAidPhone: '1300 650 579',
    legalAidHours: 'Mon–Fri, 9:00 am – 4:00 pm AWST',
    dutyLawyerNote:
      'Minor Case Claims (up to $10,000) in the Magistrates Court are conducted informally without strict rules of evidence unless ordered otherwise.',
  },
  SA: {
    code: 'SA',
    name: 'South Australia',
    courtTiers: [
      'SACAT (South Australian Civil & Administrative Tribunal)',
      'Magistrates Court of South Australia',
      'District Court of South Australia',
      'Supreme Court of South Australia',
    ],
    proceduralRules: 'Uniform Civil Rules 2020 (SA)',
    evidenceAct: 'Evidence Act 1929 (SA)',
    feeWaiverNote:
      'Registrars may remit or waive court fees where payment would cause undue financial hardship under the Courts Administration Regulations.',
    legalAidName: 'Legal Services Commission SA',
    legalAidPhone: '1300 366 424',
    legalAidHours: 'Mon–Fri, 9:00 am – 4:30 pm ACST',
    dutyLawyerNote:
      'Pre-action notice steps under the Uniform Civil Rules 2020 (SA) should be completed and documented before filing a civil claim.',
  },
  TAS: {
    code: 'TAS',
    name: 'Tasmania',
    courtTiers: [
      'TASCAT (Tasmanian Civil & Administrative Tribunal)',
      'Magistrates Court of Tasmania',
      'Supreme Court of Tasmania',
    ],
    proceduralRules: 'Magistrates Court (Civil Division) Rules 1998 (Tas)',
    evidenceAct: 'Evidence Act 2001 (Tas)',
    feeWaiverNote:
      'Fee remission applications may be made directly to the Registrar with proof of Centrelink concession or hardship.',
    legalAidName: 'Tasmania Legal Aid',
    legalAidPhone: '1300 366 611',
    legalAidHours: 'Mon–Fri, 9:00 am – 5:00 pm AEST',
    dutyLawyerNote:
      'Minor civil claims up to $5,000 are heard in the Minor Civil Claims stream with emphasis on conciliation prior to hearing.',
  },
  ACT: {
    code: 'ACT',
    name: 'Australian Capital Territory',
    courtTiers: [
      'ACAT (ACT Civil & Administrative Tribunal)',
      'ACT Magistrates Court',
      'Supreme Court of the ACT',
    ],
    proceduralRules: 'Court Procedures Rules 2006 (ACT)',
    evidenceAct: 'Evidence Act 2011 (ACT)',
    feeWaiverNote:
      'Fee waivers and deferrals are available through the ACT Courts and ACAT registry on concession or financial hardship grounds.',
    legalAidName: 'Legal Aid ACT',
    legalAidPhone: '1300 654 314',
    legalAidHours: 'Mon–Fri, 8:30 am – 5:00 pm AEST',
    dutyLawyerNote:
      'ACAT handles civil disputes up to $25,000 as well as residential tenancy and strata matters.',
  },
  NT: {
    code: 'NT',
    name: 'Northern Territory',
    courtTiers: [
      'NTCAT (Northern Territory Civil & Administrative Tribunal)',
      'Local Court of the Northern Territory',
      'Supreme Court of the Northern Territory',
    ],
    proceduralRules: 'Local Court (Civil Procedure) Act 1989 (NT)',
    evidenceAct: 'Evidence (National Uniform Legislation) Act 2011 (NT)',
    feeWaiverNote:
      'Application for waiver of filing fees may be lodged with the Registrar with supporting financial statements.',
    legalAidName: 'Northern Territory Legal Aid Commission',
    legalAidPhone: '1800 019 343',
    legalAidHours: 'Mon–Fri, 8:00 am – 4:30 pm ACST',
    dutyLawyerNote:
      'NTCAT provides accessible small claims procedures up to $25,000 with compulsory mediation conferences.',
  },
  FED: {
    code: 'FED',
    name: 'Commonwealth / Federal',
    courtTiers: [
      'Federal Circuit and Family Court of Australia (FCFCOA)',
      'Fair Work Commission (FWC)',
      'Administrative Review Tribunal (ART)',
      'Federal Court of Australia',
    ],
    proceduralRules:
      'Federal Circuit and Family Court of Australia (Family Law / General Federal Law) Rules 2021 (Cth)',
    evidenceAct: 'Evidence Act 1995 (Cth)',
    feeWaiverNote:
      'General or Financial Hardship Fee Exemption forms apply across FCFCOA, Federal Court, and Fair Work Commission filings.',
    legalAidName: 'National Legal Aid Directory / Family Relationship Advice Line',
    legalAidPhone: '1800 050 321',
    legalAidHours: 'Mon–Fri, 8:00 am – 8:00 pm; Sat 10:00 am – 4:00 pm AEST',
    dutyLawyerNote:
      'Strict statutory time limits apply in Federal jurisdictions (e.g., 21 calendar days for Fair Work unfair dismissal applications).',
  },
};

export const MATTER_CATEGORIES: MatterCategory[] = [
  'Tenancy & Residential',
  'Civil Debt & Contract',
  'Consumer & Tribunal',
  'Employment & Workplace',
  'Family & Parenting',
  'Personal Safety / Intervention',
];

export const CATEGORY_STATUTE_GUIDANCE: Record<
  MatterCategory,
  { primaryAct: string; keyFocus: string; statutoryCaution: string }
> = {
  'Tenancy & Residential': {
    primaryAct:
      'State Residential Tenancies Acts (2025–2026 National Renter Reforms: NSW No-Grounds Ban May 2025, VIC 90-Day Notice & No-Fault Ban Nov 2025, QLD Property-Tied 12-Month Cap)',
    keyFocus:
      'Condition reports (ingoing & outgoing), dated repair requests, rent ledger, valid statutory termination ground with documentary proof, and rent increase notice compliance.',
    statutoryCaution:
      'No-grounds evictions are banned in NSW (19 May 2025) & VIC (25 Nov 2025), rent increases are capped at once every 12 months nationally (property-tied in QLD; 90 days notice in VIC), and bond dispute windows are commonly 14 days.',
  },
  'Civil Debt & Contract': {
    primaryAct: 'Australian Consumer Law (Schedule 2, Competition and Consumer Act 2010 (Cth)) & State Civil Procedure Acts',
    keyFocus:
      'Signed agreement or written offer/acceptance, invoices, bank transfer receipts, and formal Letter of Demand proving pre-action notice.',
    statutoryCaution:
      'Simple contract limitation periods are generally 6 years from breach (3 years in NT). Verify interest calculations under court practice notes.',
  },
  'Consumer & Tribunal': {
    primaryAct: 'Australian Consumer Law (ss 54–62 Consumer Guarantees) & State Tribunal Acts',
    keyFocus:
      'Proof of purchase, independent defect inspection report, timeline of repair attempts, and written request for refund or remedy.',
    statutoryCaution:
      'Tribunals require concise paginated bundles served on both the registry and the respondent ahead of the directions hearing.',
  },
  'Employment & Workplace': {
    primaryAct:
      'Fair Work Act 2009 (Cth) (Closing Loopholes Reforms: $100k Small Claims s 548, Wage Theft Criminalisation 1 Jan 2025 & Small Business Right to Disconnect 26 Aug 2025)',
    keyFocus:
      'Employment contract, payslips, rosters/hours logs, termination letter, out-of-hours contact logs (Right to Disconnect), and itemised underpayment shortfall calculations.',
    statutoryCaution:
      'Unfair dismissal & general protections dismissal claims MUST be lodged within 21 calendar days. Unpaid wage claims up to $100,000 can use the informal Fair Work Small Claims process (s 548), and intentional wage theft is a criminal offence from 1 Jan 2025.',
  },
  'Family & Parenting': {
    primaryAct:
      'Family Law Act 1975 (Cth) (Part VII s 60CC Best Interests & Family Law Amendment Act 2024 Property Reforms — in force 10 June 2025)',
    keyFocus:
      'Section 60I FDR certificate (unless exempt), statutory Duty of Financial Disclosure (now elevated directly into the Act), economic/financial abuse factors (s 4AB), companion animal (pet) welfare criteria, and child-focused care proposals.',
    statutoryCaution:
      'Under the 10 June 2025 reforms, courts explicitly weigh how family violence and economic abuse (withholding autonomy, coerced debt, dowry abuse) impacted contributions and future needs. FCFCOA Division 2 interim affidavits are strictly page-limited (typically 10 pages).',
  },
  'Personal Safety / Intervention': {
    primaryAct: 'State Domestic & Personal Violence Legislation (e.g. Crimes (Domestic and Personal Violence) Act 2007 (NSW))',
    keyFocus:
      'Dated incident chronology with specific locations, police event numbers, medical records, and preserved electronic communications.',
    statutoryCaution:
      'Strict confidentiality and non-publication restrictions may apply. Contact 1800RESPECT (1800 737 732) or a court duty lawyer for immediate safety planning.',
  },
};

export const FORMS_OF_ADDRESS = [
  {
    court: 'High Court / Federal Court / Supreme Court',
    officer: 'Justice / Chief Justice',
    spokenAddress: 'Your Honour',
    writtenSalutation: 'The Honourable Justice [Surname]',
    etiquetteNote: 'Bow slightly at the Bar table upon entering or leaving while the Bench is seated.',
  },
  {
    court: 'District Court / County Court / FCFCOA',
    officer: 'Judge',
    spokenAddress: 'Your Honour',
    writtenSalutation: 'His / Her Honour Judge [Surname]',
    etiquetteNote: 'Stand whenever addressing the Judge or when the Judge speaks directly to you.',
  },
  {
    court: 'Local Court / Magistrates Court',
    officer: 'Magistrate',
    spokenAddress: 'Your Honour',
    writtenSalutation: 'Magistrate [Surname]',
    etiquetteNote: 'Wait for your matter number to be called; announce your name clearly for the transcript recording.',
  },
  {
    court: 'NCAT / VCAT / QCAT / ACAT / SAT / SACAT / ART',
    officer: 'Tribunal Member / Senior Member',
    spokenAddress: 'Member [Surname] or Senior Member',
    writtenSalutation: 'Member [Surname]',
    etiquetteNote: 'Proceedings are typically seated; maintain formal, concise, non-interruptive exchanges.',
  },
  {
    court: 'All Courts (Directions / Case Management)',
    officer: 'Registrar / Judicial Registrar',
    spokenAddress: 'Registrar',
    writtenSalutation: 'Registrar [Surname]',
    etiquetteNote: 'Focus strictly on procedural timetable dates, service proof, and readiness for hearing.',
  },
];

export const HEARING_DAY_SEQUENCE = [
  {
    step: '01',
    phase: 'Arrival & List Check-In',
    timing: '45 mins prior',
    guidance:
      'Check the daily court list display for your courtroom number. Check in with the Court Officer or Sheriff outside the courtroom and confirm whether a Duty Lawyer is available.',
  },
  {
    step: '02',
    phase: 'Calling the Matter & Appearance',
    timing: '1–2 mins',
    guidance:
      'When your surname or matter number is called, walk to the Bar table (Applicant typically left facing the Bench; Respondent right). Stand and state: "May it please the Court, my name is [Full Name], and I appear for myself as the [Applicant/Respondent]."',
  },
  {
    step: '03',
    phase: 'Opening Summary & Orders Sought',
    timing: '3–5 mins',
    guidance:
      'Identify the exact orders you seek first, then summarize the 3–4 core factual issues in dispute. Direct the Bench to exact page numbers in your Affidavit and Court Book.',
  },
  {
    step: '04',
    phase: 'Evidence & Tendering Exhibits',
    timing: 'Varies',
    guidance:
      'Confirm your Affidavit has been read by the Bench. When relying on a document, provide one copy for the Bench, one for the opposing party, and retain one identical paginated copy for yourself.',
  },
  {
    step: '05',
    phase: 'Reply, Procedural Fairness & Orders',
    timing: '2–5 mins',
    guidance:
      'Take quiet notes while the other party speaks—never interrupt. Request brief leave to reply only to new factual points. Record the final orders pronounced by the Bench verbatim before leaving.',
  },
];

export interface EtiquetteGuideline {
  id: string;
  category: 'Dress Code' | 'Addressing the Judge' | 'Public Gallery';
  title: string;
  rule: string;
  practicalTip: string;
}

export const COURTROOM_ETIQUETTE_GUIDELINES: EtiquetteGuideline[] = [
  {
    id: 'etiq-dress-1',
    category: 'Dress Code',
    title: 'Neat, Plain Business or Smart-Casual Attire',
    rule: 'Wear clean, conservative clothing such as a collared shirt or blouse, neat trousers or skirt, and closed shoes. Avoid singlets, shorts, thongs, activewear, or slogan T-shirts.',
    practicalTip:
      'You do not need an expensive suit—clean, tidy, understated attire shows respect for the Court and keeps focus on your evidence.',
  },
  {
    id: 'etiq-dress-2',
    category: 'Dress Code',
    title: 'Remove Hats, Caps & Sunglasses Indoors',
    rule: 'Remove caps, beanies, hoods, and sunglasses before crossing the courtroom doors. Religious or medical headwear is always permitted and respected.',
    practicalTip:
      'Place glasses and outer items inside your bag before entering so your hands are free for your Court Book.',
  },
  {
    id: 'etiq-dress-3',
    category: 'Dress Code',
    title: 'Security-Friendly Layers & Comfort',
    rule: 'Minimise bulky metal belts or jewellery to move smoothly through courthouse foyer screening, and bring a plain blazer or cardigan.',
    practicalTip:
      'Australian courtrooms are often strongly air-conditioned and hearings can run for several hours—dress comfortably for sitting and standing.',
  },
  {
    id: 'etiq-judge-1',
    category: 'Addressing the Judge',
    title: 'Correct Forms of Address & Standing',
    rule: 'Address Magistrates, Judges, and Justices as "Your Honour", Tribunal Members as "Member" or "Senior Member", and Registrars as "Registrar". Stand when the Bench enters, departs, or speaks to you in a court.',
    practicalTip:
      'In state civil tribunals (NCAT, VCAT, QCAT, SACAT, ACAT), hearings are generally conducted seated unless the Member indicates otherwise.',
  },
  {
    id: 'etiq-judge-2',
    category: 'Addressing the Judge',
    title: 'Speak Only Through the Bench & Never Interrupt',
    rule: 'Direct every submission and question to the Judge—never argue directly across the Bar table with the opposing party or lawyer. Pause immediately if the Bench speaks or takes notes.',
    practicalTip:
      'If the opposing side makes an inaccurate claim, jot down a bullet point quietly and wait for your turn: "Your Honour, may I briefly address two factual matters raised?"',
  },
  {
    id: 'etiq-judge-3',
    category: 'Addressing the Judge',
    title: 'Seeking Leave & Handing Up Documents',
    rule: 'Never walk directly up to the Judicial Bench. Ask politely for leave first ("Your Honour, I seek leave to hand up…") and pass exhibits through the Associate or Court Officer.',
    practicalTip:
      'Show any new document to the opposing party before tendering it and carry three identical paginated sets (Bench, Opponent, Self).',
  },
  {
    id: 'etiq-gallery-1',
    category: 'Public Gallery',
    title: 'Entering, Bowing & Waiting Behind the Bar Rail',
    rule: 'Pause briefly inside the courtroom doors and give a slight nod toward the Coat of Arms / Bench when entering or leaving while court is sitting. Remain in the Public Gallery until your matter is called.',
    practicalTip:
      'Do not cross the wooden Bar rail into the front well or approach the Bar table until the Judge, Associate, or Court Officer calls your surname or file number.',
  },
  {
    id: 'etiq-gallery-2',
    category: 'Public Gallery',
    title: 'Quiet Demeanour, Seating & Refreshment Rules',
    rule: 'Maintain complete silence in the public gallery—no whispering, rustling bags, eating, chewing gum, or hot drinks. Keep aisles clear and avoid audible sighs or visible gestures while others speak.',
    practicalTip:
      'Judges and Magistrates notice courtroom demeanour even before your case is called. Sit upright, review your notes quietly, and listen to how earlier matters are handled.',
  },
  {
    id: 'etiq-gallery-3',
    category: 'Public Gallery',
    title: 'Silent Devices & Strict Recording Prohibition',
    rule: 'Switch mobile phones and smartwatches completely off or to silent/flight mode before entering. Taking photographs, video, or audio recordings inside Australian courtrooms without leave is prohibited.',
    practicalTip:
      'Unauthorised recording in the public gallery can result in device seizure or contempt charges—take handwritten notes on paper instead.',
  },
];

export interface LegalTermEntry {
  term: string;
  category: 'Procedure' | 'Evidence' | 'Hearings';
  definition: string;
  contextExample: string;
}

export const LEGAL_TERMINOLOGY_GLOSSARY: LegalTermEntry[] = [
  {
    term: 'Adjournment',
    category: 'Hearings',
    definition:
      'A formal postponement or rescheduling of a court or tribunal hearing to a later date, granted only by the Bench or Registrar.',
    contextExample: 'Request an adjournment early in writing if an essential witness or medical record is unavailable.',
  },
  {
    term: 'Affidavit',
    category: 'Evidence',
    definition:
      'A written statement of first-hand facts sworn or affirmed to be true before an authorised witness (Justice of the Peace or Australian Legal Practitioner) and filed as evidence.',
    contextExample: 'Your affidavit replaces repeating background facts orally at the hearing.',
  },
  {
    term: 'Annexure / Exhibit',
    category: 'Evidence',
    definition:
      'A supporting document attached to an affidavit (annexure) or formally handed up and accepted into the court record during a hearing (exhibit).',
    contextExample: 'Number each annexure consecutively (EX-01, EX-02) to match your Court Book index.',
  },
  {
    term: 'Cross-Examination',
    category: 'Hearings',
    definition:
      'Structured questioning of a witness called by the opposing party to test memory, accuracy, or competing facts, typically using concise closed questions.',
    contextExample: 'Ask one clear factual question at a time rather than arguing with the witness.',
  },
  {
    term: 'Directions Hearing / Mention',
    category: 'Procedure',
    definition:
      'A short procedural listing before a Registrar, Magistrate, or Member to set timetable dates for filing evidence and check hearing readiness—not the final trial.',
    contextExample: 'Bring your calendar and know how many days you need to file your affidavit.',
  },
  {
    term: 'Discovery / Disclosure',
    category: 'Evidence',
    definition:
      'The pre-hearing obligation requiring parties to identify and exchange copies of relevant documents in their possession or control.',
    contextExample: 'Keep copies of all emails, invoices, and notices ready for mutual exchange.',
  },
  {
    term: 'Ex Parte',
    category: 'Procedure',
    definition:
      'An application or urgent hearing conducted with only one party present, usually reserved for emergencies or immediate personal safety orders.',
    contextExample: 'An applicant seeking an urgent interim order without notice must still disclose all material facts candidly.',
  },
  {
    term: 'Hearsay',
    category: 'Evidence',
    definition:
      'Second-hand evidence of an out-of-court statement offered to prove that what was said is true; generally inadmissible under s 59 of the Evidence Act 1995 unless an exception applies.',
    contextExample: 'Prefer direct witness affidavits or contemporaneous business records (s 69) over repeating what a third party told you.',
  },
  {
    term: 'Interlocutory',
    category: 'Procedure',
    definition:
      'A temporary or intermediate application decided before final judgment, such as seeking an interim injunction, time extension, or subpoena access.',
    contextExample: 'An interlocutory order preserves the status quo until the final hearing.',
  },
  {
    term: 'Leave of the Court',
    category: 'Procedure',
    definition:
      'Formal permission requested from the presiding Judicial Officer before taking a procedural step outside the standard timetable.',
    contextExample: '"Your Honour, I seek leave to hand up an updated rent ledger marked EX-07."',
  },
  {
    term: 'Procedural Fairness',
    category: 'Hearings',
    definition:
      'The legal requirement that every party receive reasonable notice of the case against them and a fair opportunity to be heard before an impartial Bench.',
    contextExample: 'Never hand a document to the Bench without first providing an identical copy to the opposing party.',
  },
  {
    term: 'Service / Proof of Service',
    category: 'Procedure',
    definition:
      'Formal delivery of filed court documents to the opposing party strictly according to court rules, proved via an Affidavit of Service or postal/email receipt.',
    contextExample: 'Bring your service receipt to every mention in case the Respondent does not appear.',
  },
  {
    term: 'Submissions',
    category: 'Hearings',
    definition:
      'Oral or written arguments explaining how your evidence and the relevant legislation support the orders you ask the Court to make (distinct from giving factual testimony).',
    contextExample: 'Tie every submission directly to a paragraph in your affidavit or an indexed exhibit page.',
  },
  {
    term: 'Subpoena / Summons',
    category: 'Evidence',
    definition:
      'A binding court or tribunal order requiring a person or organisation to produce specified records to the registry or attend to give evidence.',
    contextExample: 'Apply to the Registry well ahead of the hearing if a third party holds essential records.',
  },
  {
    term: 'Tender',
    category: 'Evidence',
    definition:
      'Formally offering a document, photograph, or record to the Court during a hearing to be received into evidence and assigned an exhibit number.',
    contextExample: '"Your Honour, I tender the licensed plumber report dated 29 August 2026."',
  },
  {
    term: 'Without Prejudice',
    category: 'Procedure',
    definition:
      'Genuine settlement discussions or compromise offers that generally cannot be placed before the Court when deciding liability, protecting open negotiation.',
    contextExample: 'Do not annex "Without Prejudice" settlement emails to your main trial affidavit.',
  },
];

export interface CourtroomCarryItem {
  id: string;
  label: string;
  category: string;
  detail: string;
}

export const COURTROOM_CARRY_ITEMS: CourtroomCarryItem[] = [
  {
    id: 'carry-copies',
    label: 'Three identical printed sets of your Court Book & Affidavit',
    category: 'Documents',
    detail:
      'One paginated copy for the Judge or Member, one for the opposing party or counsel, and one tabbed working copy for yourself, plus proof-of-service receipts.',
  },
  {
    id: 'carry-id',
    label: 'Government-issued photo ID & sealed Notice of Listing',
    category: 'Identification',
    detail:
      'Carry your driver licence or passport for courthouse security and Justice of the Peace witnessing, together with your Court File Number and registry room notice.',
  },
  {
    id: 'carry-notes',
    label: 'One-page Oral Submission Outline & Chronology sheet',
    category: 'Case Notes',
    detail:
      'A clean, legible reference sheet listing your key dates, exhibit Court Book page numbers, and the exact numbered orders sought.',
  },
  {
    id: 'carry-stationery',
    label: 'Ruled notepad, two working pens & sticky divider tabs',
    category: 'Stationery',
    detail:
      'Bring spare blue/black pens, a highlighter, and adhesive page flags so you can take calm notes while the other side speaks and locate pages quickly.',
  },
  {
    id: 'carry-water',
    label: 'Clear bottle of plain water & personal essentials',
    category: 'Wellbeing',
    detail:
      'Most Australian courts permit plain water in a clear bottle at the Bar Table (no coffee, soft drinks, or food). Pack tissues, reading glasses, and any medication.',
  },
  {
    id: 'carry-originals',
    label: 'Original physical records & silent phone backup',
    category: 'Originals',
    detail:
      'Carry original signed leases, receipts, or invoices in case the Bench asks to inspect them. Switch your phone completely off or to silent—recording or photography is prohibited.',
  },
  {
    id: 'carry-contacts',
    label: 'Duty Lawyer / Legal Aid contact details & arrival buffer',
    category: 'Logistics',
    detail:
      'Keep your state Legal Aid helpline and courtroom level noted on paper, and arrive 20–30 minutes early to clear airport-style courthouse security screening.',
  },
];

export const NATIONAL_SUPPORT_DIRECTORY = [
  {
    service: '1800RESPECT (National Domestic, Family & Sexual Violence)',
    phone: '1800 737 732',
    availability: '24 hours, 7 days · Free & confidential',
    scope: 'Immediate crisis counselling, safety planning, and referral across Australia.',
  },
  {
    service: 'Lifeline Australia',
    phone: '13 11 14',
    availability: '24 hours, 7 days',
    scope: 'Crisis support during high-stress legal proceedings.',
  },
  {
    service: 'National Debt Helpline',
    phone: '1800 007 007',
    availability: 'Mon–Fri, 9:30 am – 4:30 pm local time',
    scope: 'Free independent financial counselling for civil debt, bankruptcy, and hardship.',
  },
  {
    service: 'Fair Work Ombudsman Infoline',
    phone: '13 13 94',
    availability: 'Mon–Fri, 8:00 am – 5:30 pm local time',
    scope: 'Workplace pay, award entitlements, and termination information.',
  },
  {
    service: 'Translating and Interpreting Service (TIS National)',
    phone: '131 450',
    availability: '24 hours, 7 days',
    scope: 'Free interpreting for court registry calls and Legal Aid inquiries.',
  },
];

export const SAMPLE_CASE_PROFILE: CaseProfile = {
  caseTitle: 'Henderson v. Harbourview Property Management Pty Ltd',
  fileNumber: 'RT 2026/048192',
  jurisdiction: 'NSW',
  courtTier: 'NCAT (NSW Civil & Administrative Tribunal)',
  registryLocation: 'Sydney Registry — Level 14, 86 Goulburn St',
  matterCategory: 'Tenancy & Residential',
  litigantRole: 'Applicant / Plaintiff',
  litigantName: 'Claire Henderson',
  litigantOccupation: 'Registered Nurse',
  litigantAddress: 'Unit 4, 18 Banksia Avenue, Marrickville NSW 2204',
  opposingParty: 'Harbourview Property Management Pty Ltd (as Agent for Landlord)',
  hearingDate: '2026-12-11',
  filingDeadline: '2026-12-01',
  ordersSought:
    '1. An order under s 175 of the Residential Tenancies Act 2010 (NSW) directing NSW Fair Trading to release Rental Bond No. 982144-0 in the sum of $3,200.00 in full to the Applicant.\n2. An order for rent reduction of $120.00 per week for 6 weeks ($720.00 total) under s 44(1)(b) for loss of amenity due to unresolved bathroom water ingress.',
  oathType: 'Affirmed',
};

export const SAMPLE_EXHIBITS: EvidenceExhibit[] = [
  {
    id: 'ex-1',
    exhibitCode: 'EX-01',
    date: '2025-05-01',
    title: 'Executed Residential Tenancy Agreement & Ingoing Condition Report',
    category: 'Contract / Lease',
    factProved: 'Establishes lease commencement, $3,200.00 bond lodgement, and baseline condition of bathroom waterproofing.',
    admissibility: 'Original Held',
    pageCount: 14,
    verified: true,
  },
  {
    id: 'ex-2',
    exhibitCode: 'EX-02',
    date: '2026-08-14',
    title: 'Email Notice of Urgent Plumbing & Mould Leak to Managing Agent',
    category: 'Correspondence',
    factProved: 'Proves written notification of water ingress under s 64 urgent repair provisions.',
    admissibility: 'Electronic Record',
    pageCount: 3,
    verified: true,
  },
  {
    id: 'ex-3',
    exhibitCode: 'EX-03',
    date: '2026-08-29',
    title: 'Licensed Plumber Inspection Invoice & Moisture Meter Report',
    category: 'Witness Record',
    factProved: 'Independent licensed trade confirmation that leak originated from failed common-wall shower membrane, not tenant misuse.',
    admissibility: 'Certified Copy',
    pageCount: 5,
    verified: true,
  },
  {
    id: 'ex-4',
    exhibitCode: 'EX-04',
    date: '2026-09-18',
    title: 'Time-Stamped Photographs of Bathroom Ceiling & Wall Deterioration',
    category: 'Photograph / Media',
    factProved: 'Visual corroboration of ongoing loss of amenity across six-week repair delay.',
    admissibility: 'Electronic Record',
    pageCount: 6,
    verified: true,
  },
  {
    id: 'ex-5',
    exhibitCode: 'EX-05',
    date: '2026-10-30',
    title: 'Outgoing Condition Report & End-of-Lease Professional Cleaning Receipt',
    category: 'Financial Record',
    factProved: 'Demonstrates premises were returned in clean condition consistent with fair wear and tear.',
    admissibility: 'Original Held',
    pageCount: 9,
    verified: false,
  },
  {
    id: 'ex-6',
    exhibitCode: 'EX-06',
    date: '2026-11-06',
    title: 'NSW Fair Trading Notice of Claim Against Rental Bond (No. 982144-0)',
    category: 'Statutory Notice',
    factProved: 'Establishes 14-day statutory window to lodge NCAT bond dispute application.',
    admissibility: 'Electronic Record',
    pageCount: 2,
    verified: true,
  },
];

export const SAMPLE_AFFIDAVIT_PARAGRAPHS: AffidavitParagraph[] = [
  {
    id: 'p-1',
    heading: 'Background & Tenancy Agreement',
    body: 'I am the Applicant in these proceedings. On 1 May 2025, I entered into a written Residential Tenancy Agreement with the Respondent for the premises at Unit 4, 18 Banksia Avenue, Marrickville NSW 2204, at a weekly rent of $800.00 and lodged a rental bond of $3,200.00. Annexed hereto and marked "EX-01" is a true copy of the executed agreement and ingoing condition report.',
    linkedExhibitCode: 'EX-01',
    linkedExhibitCodes: ['EX-01'],
  },
  {
    id: 'p-2',
    heading: 'Notification of Urgent Water Ingress',
    body: 'On 14 August 2026 at 8:42 am, I observed water pooling along the hallway skirting adjacent to the main shower recess. On the same morning, I sent an email to the Respondent attaching four photographs and requesting urgent inspection. Annexed hereto and marked "EX-02" is a copy of that email chain.',
    linkedExhibitCode: 'EX-02',
    linkedExhibitCodes: ['EX-02'],
  },
  {
    id: 'p-3',
    heading: 'Independent Plumbing Assessment & Ongoing Deterioration',
    body: 'On 29 August 2026, licensed plumber David Tran (Licence No. 294810C) inspected the bathroom and recorded moisture readings exceeding 85% behind the shower tiles. Annexed hereto and marked "EX-03" is a copy of his written report and tax invoice.',
    linkedExhibitCode: 'EX-03',
    linkedExhibitCodes: ['EX-03', 'EX-04'],
  },
  {
    id: 'p-4',
    heading: 'Vacating Premises & Bond Claim',
    body: 'On 30 October 2026, I vacated the premises, returned all keys to the Respondent office at 2:15 pm, and provided a receipt for end-of-lease cleaning. On 6 November 2026, I received notice from NSW Fair Trading that the Respondent claimed the full bond. Annexed hereto and marked "EX-06" is a copy of that notice.',
    linkedExhibitCode: 'EX-06',
    linkedExhibitCodes: ['EX-05', 'EX-06'],
  },
];

export const SAMPLE_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-1',
    stage: 'Filing & Service',
    label: 'Confirm statutory limitation & filing window',
    detail: 'Verify application was lodged within the statutory period (e.g. 14 days for bond claims; 21 days for Fair Work).',
    completed: true,
  },
  {
    id: 'chk-2',
    stage: 'Filing & Service',
    label: 'Serve sealed application and evidence bundle on Respondent',
    detail: 'Retain registered post receipt or email delivery confirmation as proof of service.',
    completed: true,
  },
  {
    id: 'chk-3',
    stage: 'Evidence & Subpoena',
    label: 'Verify all annexures are legible and date-stamped',
    detail: 'Ensure text messages show sender names/numbers and full timestamps rather than cropped screenshots.',
    completed: true,
  },
  {
    id: 'chk-4',
    stage: 'Evidence & Subpoena',
    label: 'Check whether any third-party records require a summons/subpoena',
    detail: 'Apply to the Registry at least 14 days prior to hearing if strata or trade records are withheld.',
    completed: false,
  },
  {
    id: 'chk-5',
    stage: 'Court Book',
    label: 'Paginate Court Book consecutively & insert divider tabs',
    detail: 'Prepare three identical bound sets: one for the Bench, one for the Respondent, and one working copy for yourself.',
    completed: false,
  },
  {
    id: 'chk-6',
    stage: 'Hearing Day',
    label: 'Have Affidavit witnessed by a Justice of the Peace (JP) or Solicitor',
    detail: 'Bring photo ID to a free NSW/State JP desk and sign each page and annexure certificate in their presence.',
    completed: false,
  },
  {
    id: 'chk-7',
    stage: 'Hearing Day',
    label: 'Rehearse 3-minute opening submission & exact orders sought',
    detail: 'Confirm exact dollar figures, statutory sections, and key page references without reading verbatim.',
    completed: false,
  },
];

export const SAMPLE_ORAL_OUTLINE: OralOutline = {
  openingStatement:
    'May it please the Tribunal, my name is Claire Henderson and I appear for myself as the Applicant. This application seeks the full release of my $3,200.00 rental bond and a modest rent reduction of $720.00 for a six-week bathroom leak.',
  keyIssues:
    'There are two narrow issues for determination: first, whether the shower moisture damage resulted from a structural waterproofing failure rather than tenant conduct; and second, whether a 15% rent reduction is warranted for the 42-day repair delay.',
  evidenceSummary:
    'I rely on my affirmed statement dated 20 November 2026 and six indexed exhibits. In particular, Exhibit EX-03 at page 18 is the licensed plumber report confirming failed membrane waterproofing, and Exhibit EX-05 at page 29 shows the premises were professionally cleaned upon exit.',
  closingOrders:
    'Accordingly, I respectfully seek Orders 1 and 2 as set out in my application: full release of Bond No. 982144-0 to the Applicant, and compensation of $720.00 under s 44(1)(b) of the Residential Tenancies Act 2010 (NSW).',
};

export const SAMPLE_WITNESSES: WitnessRecord[] = [
  {
    id: 'wit-1',
    fullName: 'David Tran',
    relationshipOrRole: 'Licensed Plumber (NSW Licence No. 294810C)',
    category: 'Expert / Trade Specialist',
    phone: '0412 884 319',
    email: 'david@innerwestplumbing.com.au',
    addressOrOrg: 'Inner West Plumbing & Waterproofing Pty Ltd, Marrickville NSW',
    attendanceStatus: 'Statement / Affidavit Only',
    statementObtained: true,
    testimonyRelevance:
      'Inspected the bathroom on 29 August 2026, recorded moisture readings above 85% behind the shower tiles, and confirms the leak stemmed from a failed structural shower membrane rather than tenant misuse (corroborates Exhibit EX-03).',
    contactLog: [
      {
        id: 'clog-1',
        date: '2026-09-02',
        method: 'Email',
        summary: 'Received signed PDF trade inspection statement and licence confirmation.',
      },
      {
        id: 'clog-2',
        date: '2026-08-30',
        method: 'Phone Call',
        summary: 'Requested written summary of moisture readings for NCAT hearing bundle.',
      },
    ],
  },
  {
    id: 'wit-2',
    fullName: 'Priya Nair',
    relationshipOrRole: 'Neighbouring Resident (Unit 3, 18 Banksia Avenue)',
    category: 'Fact / Eyewitness',
    phone: '0408 519 742',
    email: 'priya.nair@example.com.au',
    addressOrOrg: 'Unit 3, 18 Banksia Avenue, Marrickville NSW 2204',
    attendanceStatus: 'Confirmed Available',
    statementObtained: false,
    testimonyRelevance:
      'Directly observed persistent damp odour and hallway water pooling on multiple occasions between August and October 2026, and witnessed the premises being professionally cleaned on 30 October 2026.',
    contactLog: [
      {
        id: 'clog-3',
        date: '2026-11-12',
        method: 'SMS / Text',
        summary: 'Confirmed availability for 11 Dec mention; agreed to review draft statement next week.',
      },
      {
        id: 'clog-4',
        date: '2026-10-30',
        method: 'In Person',
        summary: 'Spoke in common hallway during vacate inspection; willing to corroborate cleaning and leak.',
      },
    ],
  },
];

export const SAMPLE_WITNESS_STATEMENTS: WitnessStatement[] = [
  {
    id: 'wstmt-1',
    witnessId: 'wit-1',
    title: 'Signed Trade Inspection Statement — Bathroom Waterproofing Failure',
    dateTaken: '2026-09-02',
    status: 'Signed / Witnessed',
    summaryBody:
      'I am a licensed plumber and waterproofer (NSW Licence No. 294810C). On 29 August 2026 at approximately 10:30 am, I attended Unit 4, 18 Banksia Avenue, Marrickville to inspect reported water ingress behind the main shower recess. Using a calibrated pinless moisture meter, I recorded readings between 85% and 94% saturation along the lower common wall and adjoining hallway skirting. Based on my inspection and pressure test of the shower breach, the water ingress originated from a perished waterproof membrane beneath the shower tiles and not from tenant negligence or unsealed silicone maintenance.',
    linkedExhibitCodes: ['EX-03', 'EX-02'],
    attachment: {
      fileName: 'Tran_Plumbing_Statement_29Aug2026.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 248320,
      uploadedAt: '2026-09-02T04:15:00.000Z',
    },
    updatedAt: '2026-09-02T04:15:00.000Z',
  },
];

export const SAMPLE_WITNESS_QUESTIONS: WitnessQuestion[] = [
  {
    id: 'wq-1',
    witnessId: 'opposing-party',
    mode: 'Cross-Examination',
    topic: 'Receipt of Written Leak Notice',
    questionText:
      'You received my email attaching five dated photographs of the wet hallway wall on 14 August 2026, didn’t you?',
    targetFact: 'Establish early written notice of urgent water ingress under s 64.',
    linkedExhibitCode: 'EX-02',
    asked: false,
  },
  {
    id: 'wq-2',
    witnessId: 'opposing-party',
    mode: 'Cross-Examination',
    topic: 'Absence of Licensed Tradesperson Before September',
    questionText:
      'Between 14 August 2026 and 10 September 2026, you did not send a licensed waterproofer to inspect Unit 4, correct?',
    targetFact: 'Confirm 27-day delay in engaging remediation despite urgent notice.',
    linkedExhibitCode: 'EX-04',
    asked: false,
  },
  {
    id: 'wq-3',
    witnessId: 'wit-1',
    mode: 'Examination-in-Chief',
    topic: 'Moisture Meter Readings & Cause',
    questionText:
      'Mr Tran, please turn to your report marked EX-03. What moisture readings did you record along the shower wall on 29 August 2026, and what did you observe as the source of the ingress?',
    targetFact: 'Confirm perished shower membrane rather than tenant conduct.',
    linkedExhibitCode: 'EX-03',
    asked: false,
  },
];

export const SAMPLE_CLAIM_ITEMS: ClaimLineItem[] = [
  {
    id: 'clm-1',
    category: 'Rent Reduction / Refund',
    description: '25% rent reduction for unusable second bedroom / damp hallway (6 weeks × $170/wk)',
    amount: 1020,
    linkedExhibitCode: 'EX-01',
    incurredDate: '2026-08-14',
    includeInterest: true,
  },
  {
    id: 'clm-2',
    category: 'Repair / Rectification',
    description: 'Reimbursement of independent licensed moisture inspection & report fee (D. Tran)',
    amount: 385,
    linkedExhibitCode: 'EX-03',
    incurredDate: '2026-08-29',
    includeInterest: true,
  },
  {
    id: 'clm-3',
    category: 'Direct Financial Loss',
    description: 'Return of full rental bond withheld without agreed outgoing damage',
    amount: 2720,
    linkedExhibitCode: 'EX-05',
    incurredDate: '2026-09-18',
    includeInterest: true,
  },
  {
    id: 'clm-4',
    category: 'Filing & Service Fees',
    description: 'NCAT Consumer & Commercial Division application filing fee',
    amount: 60,
    incurredDate: '2026-09-22',
    includeInterest: false,
  },
];

export const SAMPLE_CLAIM_SETTINGS: ClaimCalculationSettings = {
  annualInterestRate: 8.35,
  interestEndDate: '2026-11-18',
  applyInterest: false,
};

export const SAMPLE_SERVICE_LOG: ServiceFilingEntry[] = [
  {
    id: 'srv-1',
    documentName: 'Tenancy Application & Orders Sought (RT 2026/048192)',
    action: 'Filed at Registry',
    date: '2026-09-22',
    method: 'Court Online Portal',
    recipientOrRegistry: 'NCAT Sydney Registry (Online Portal)',
    receiptOrRef: 'NCAT-2026-88421',
    proofHeld: true,
    notes: 'Confirmation email and PDF stamped application saved.',
  },
  {
    id: 'srv-2',
    documentName: 'Applicant Affidavit & Court Book Bundle (EX-01 to EX-06)',
    action: 'Filed & Served',
    date: '2026-10-28',
    method: 'Email Service',
    recipientOrRegistry: 'Harbourview Realty Pty Ltd (pm@harbourview.com.au)',
    receiptOrRef: 'Read receipt + Express Post RPP0482910AU',
    proofHeld: true,
    notes: 'Served prior to 5:00 pm tribunal timetable direction.',
  },
];

export const SAMPLE_SUBPOENAS: SubpoenaRecord[] = [
  {
    id: 'sub-1',
    sourceType: 'witness',
    sourceId: 'wit-2',
    kind: 'Subpoena to Produce',
    addressee: 'Proper Officer, Strata Management Services Pty Ltd (SP 71422)',
    scheduleSummary:
      'All building waterproofing repair logs, strata committee minutes, and plumber work orders for Unit 4 / common shower stack between 1 January 2024 and 30 September 2026.',
    issueDate: '2026-10-12',
    lastServiceDate: '2026-10-21',
    returnDate: '2026-11-04',
    conductMoneyAmount: 30,
    conductMoneyPaid: true,
    status: 'Served',
    notes: 'Served via registered office with $30 conduct money cheque.',
  },
];

export const BLANK_CASE_PROFILE: CaseProfile = {
  caseTitle: '',
  fileNumber: '',
  jurisdiction: 'NSW',
  courtTier: JURISDICTIONS.NSW.courtTiers[0],
  registryLocation: '',
  matterCategory: 'Civil Debt & Contract',
  litigantRole: 'Applicant / Plaintiff',
  litigantName: '',
  litigantOccupation: '',
  litigantAddress: '',
  opposingParty: '',
  hearingDate: '',
  filingDeadline: '',
  ordersSought: '',
  oathType: 'Affirmed',
};

/**
 * Extracts normalized exhibit IDs referenced in affidavit paragraph text,
 * supporting both bracketed references (e.g. "[See Exhibit EX-123]") and
 * inline annexure codes (e.g. "EX-01", "EX-123", "EX-12A").
 */
export function extractExhibitReferences(body: string): string[] {
  const found = new Set<string>();

  // Match bracketed references such as [See Exhibit EX-123] or [Exhibit A-1]
  const bracketRegex = /\[\s*(?:see\s+)?exhibit\s+([A-Za-z0-9][A-Za-z0-9-]*)\s*\]/gi;
  let match: RegExpExecArray | null;
  while ((match = bracketRegex.exec(body)) !== null) {
    found.add(match[1].toUpperCase());
  }

  // Match standalone EX-prefixed identifiers (e.g. EX-01, EX-123, EX-4A)
  const codeRegex = /\b(EX-[A-Za-z0-9]+)\b/gi;
  while ((match = codeRegex.exec(body)) !== null) {
    found.add(match[1].toUpperCase());
  }

  return Array.from(found);
}

export interface ExhibitRefValidation {
  code: string;
  exists: boolean;
  exhibit?: EvidenceExhibit;
}

export function validateExhibitReferences(
  body: string,
  exhibits: EvidenceExhibit[]
): ExhibitRefValidation[] {
  const refs = extractExhibitReferences(body);
  const byCode = new Map(exhibits.map((ex) => [ex.exhibitCode.toUpperCase(), ex]));
  return refs.map((code) => {
    const exhibit = byCode.get(code);
    return {
      code,
      exists: Boolean(exhibit),
      exhibit,
    };
  });
}

export interface CitedExhibitFooterEntry {
  code: string;
  title: string;
  dateFormatted: string;
  category: string;
  courtBookRange: string | null;
  paragraphNumbers: number[];
  missingFromLedger: boolean;
}

/**
 * Returns deduplicated, uppercase-normalized Exhibit IDs explicitly linked to a paragraph
 * (supporting both the multi-exhibit `linkedExhibitCodes` array and legacy `linkedExhibitCode`).
 */
export function getParagraphLinkedExhibits(paragraph: AffidavitParagraph): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  if (Array.isArray(paragraph.linkedExhibitCodes)) {
    for (const raw of paragraph.linkedExhibitCodes) {
      const norm = raw.trim().toUpperCase();
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        ordered.push(norm);
      }
    }
  }
  if (paragraph.linkedExhibitCode && paragraph.linkedExhibitCode.trim()) {
    const legacy = paragraph.linkedExhibitCode.trim().toUpperCase();
    if (!seen.has(legacy)) {
      seen.add(legacy);
      ordered.push(legacy);
    }
  }
  return ordered;
}

/**
 * Computes consecutive chronological Court Book page ranges (e.g. "pp. 1–14") keyed by uppercase exhibit code.
 */
export function computeCourtBookPageRanges(
  exhibits: EvidenceExhibit[]
): Map<string, string> {
  let pageCursor = 1;
  const pageRangeByCode = new Map<string, string>();
  const chronologicallySorted = [...exhibits].sort((a, b) => a.date.localeCompare(b.date));
  for (const ex of chronologicallySorted) {
    const startPage = pageCursor;
    const endPage = pageCursor + ex.pageCount - 1;
    pageCursor = endPage + 1;
    pageRangeByCode.set(
      ex.exhibitCode.toUpperCase(),
      startPage === endPage ? `p. ${startPage}` : `pp. ${startPage}–${endPage}`
    );
  }
  return pageRangeByCode;
}

/**
 * Collects all evidence exhibits linked to or referenced in affidavit paragraphs
 * (via explicit `linkedExhibitCodes` links or inline body citations), ordered by
 * first appearance in the affidavit, along with Court Book page ranges and citing
 * paragraph numbers for the end-of-document Cross-Reference Index.
 */
export function collectCitedExhibitsForFooter(
  paragraphs: AffidavitParagraph[],
  exhibits: EvidenceExhibit[]
): CitedExhibitFooterEntry[] {
  const pageRangeByCode = computeCourtBookPageRanges(exhibits);
  const exhibitByCode = new Map(
    exhibits.map((ex) => [ex.exhibitCode.toUpperCase(), ex])
  );

  const orderedCodes: string[] = [];
  const paraMap = new Map<string, Set<number>>();

  paragraphs.forEach((para, idx) => {
    const paraNum = idx + 1;
    const codesInPara = extractExhibitReferences(para.body);
    const explicitLinks = getParagraphLinkedExhibits(para);

    for (const linkedNorm of explicitLinks) {
      if (!codesInPara.includes(linkedNorm)) {
        codesInPara.push(linkedNorm);
      }
    }

    for (const code of codesInPara) {
      if (!paraMap.has(code)) {
        paraMap.set(code, new Set<number>());
        orderedCodes.push(code);
      }
      paraMap.get(code)!.add(paraNum);
    }
  });

  return orderedCodes.map((code) => {
    const ex = exhibitByCode.get(code);
    const paraNums = Array.from(paraMap.get(code) ?? []).sort((a, b) => a - b);
    if (!ex) {
      return {
        code,
        title: 'Exhibit not yet indexed in Evidence Ledger',
        dateFormatted: 'Date pending',
        category: 'Unindexed Reference',
        courtBookRange: null,
        paragraphNumbers: paraNums,
        missingFromLedger: true,
      };
    }

    return {
      code: ex.exhibitCode,
      title: ex.title,
      dateFormatted: formatAustralianDate(ex.date),
      category: ex.category,
      courtBookRange: pageRangeByCode.get(code) ?? null,
      paragraphNumbers: paraNums,
      missingFromLedger: false,
    };
  });
}

export function formatParagraphCitationList(paragraphNumbers: number[]): string {
  if (paragraphNumbers.length === 0) return '';
  if (paragraphNumbers.length === 1) return `Para ${paragraphNumbers[0]}`;
  return `Paras ${paragraphNumbers.join(', ')}`;
}

export function formatCitationFooterText(entries: CitedExhibitFooterEntry[]): string {
  if (entries.length === 0) return '';
  const lines: string[] = [
    '--------------------------------------------------------------------------------',
    'EXHIBIT CROSS-REFERENCE INDEX (SCHEDULE OF LINKED & CITED EXHIBITS)',
    '--------------------------------------------------------------------------------',
    ...entries.map((entry) => {
      const paraRef = formatParagraphCitationList(entry.paragraphNumbers);
      const bookPart = entry.courtBookRange ? ` | Court Book: ${entry.courtBookRange}` : '';
      const statusPart = entry.missingFromLedger ? ' [NOT IN EVIDENCE LEDGER]' : '';
      return `[${entry.code}] ${entry.title}${statusPart}\n        Date: ${entry.dateFormatted}${bookPart} | Referenced in: ${paraRef}`;
    }),
  ];
  return lines.join('\n');
}

export interface AffidavitParagraphTemplate {
  id: string;
  label: string;
  heading: string;
  body: string;
}

export const AFFIDAVIT_PARAGRAPH_TEMPLATES: AffidavitParagraphTemplate[] = [
  {
    id: 'tpl-role',
    label: 'Role & Direct Knowledge',
    heading: 'Background & Direct Knowledge',
    body: 'I am the [Applicant / Respondent] in these proceedings. Except where otherwise stated, the facts deposed to in this affidavit are within my own personal knowledge and are true to the best of my recollection.',
  },
  {
    id: 'tpl-conversation',
    label: 'Conversation (Direct Speech)',
    heading: 'Conversation on [Date]',
    body: 'On [DD Month YYYY] at approximately [time], I spoke with [Full Name] by [telephone / in person at Location]. During that conversation, words to the following effect were spoken:\nI said: "[State your exact or near-exact words]"\n[Full Name] said: "[State their exact or near-exact words]"',
  },
  {
    id: 'tpl-record',
    label: 'Electronic / Business Record (s 69)',
    heading: 'Contemporaneous Written Record',
    body: 'On [DD Month YYYY], I [sent / received] an [email / invoice / letter] [to / from] [Name / Organisation] regarding [subject]. Annexed hereto and marked "EX-XX" is a true and complete copy of that record, retained in its original form without alteration.',
  },
  {
    id: 'tpl-loss',
    label: 'Quantified Financial Loss',
    heading: 'Direct Loss & Notice of Claim',
    body: 'As a result of the matters referred to in paragraphs [X–Y] above, I incurred direct expenses totalling $[amount] on [DD Month YYYY], comprising [itemised breakdown]. On [DD Month YYYY], I sent written notice requesting payment within [14] days; as at the date of this affidavit, no payment has been received.',
  },
];

export interface BenchResponseScript {
  id: string;
  situation: string;
  spokenScript: string;
  proceduralNote: string;
}

export const BENCH_RESPONSE_SCRIPTS: BenchResponseScript[] = [
  {
    id: 'resp-time',
    situation: 'Need a moment to find a document or check notes',
    spokenScript:
      'Excuse me, [Your Honour / Member], may I have a brief moment to locate that page in my Court Book?',
    proceduralNote:
      'Pause calmly rather than guessing dates or page numbers. Courts prefer an accurate 10-second pause over a rushed misstatement.',
  },
  {
    id: 'resp-handup',
    situation: 'Handing up a document not yet before the Bench',
    spokenScript:
      'With the [Court’s / Tribunal’s] leave, I seek to hand up a copy of [Document Title, dated DD Month YYYY]. I have provided an identical copy to the [Respondent / Applicant].',
    proceduralNote:
      'Always hand a copy to the opposing party first, then pass the Bench copy via the Court Officer or Associate—never walk directly up to the Bench.',
  },
  {
    id: 'resp-objection',
    situation: 'Opposing party objects to your evidence (e.g. hearsay or relevance)',
    spokenScript:
      '[Your Honour / Member], I rely on this document not for second-hand opinion, but as a contemporaneous business or electronic record showing [date/fact in issue] under s 69 of the Evidence Act.',
    proceduralNote:
      'Stop speaking immediately when an objection is raised. Wait for the Bench to invite your reply, then address relevance or contemporaneous record status calmly.',
  },
  {
    id: 'resp-adjourn',
    situation: 'Requesting a short adjournment (e.g. late evidence served on you)',
    spokenScript:
      '[Your Honour / Member], I received the opposing party’s material only on [date], which has not afforded a fair opportunity to respond. I respectfully apply for a brief adjournment of [14 / 21] days and timetable directions to file a short reply.',
    proceduralNote:
      'Explain specifically what prejudice late service caused and propose a concrete, modest timetable so the Bench sees you are assisting case management.',
  },
  {
    id: 'resp-costs',
    situation: 'Responding to an unexpected costs application',
    spokenScript:
      '[Your Honour / Member], I ask that each party bear their own costs. I have conducted these proceedings genuinely, complied with directions, and narrowed the issues in dispute.',
    proceduralNote:
      'In tribunals (NCAT, VCAT, QCAT), the default rule is usually that each party pays their own costs unless special circumstances apply.',
  },
];

export function getSpokenAddressForCourtTier(courtTier: string): {
  salutation: string;
  forumLabel: string;
} {
  const lower = courtTier.toLowerCase();
  if (lower.includes('tribunal') || lower.includes('ncat') || lower.includes('vcat') || lower.includes('qcat') || lower.includes('sacat') || lower.includes('acat') || lower.includes('ntcat') || lower.includes('tascat') || lower.includes('sat')) {
    return { salutation: 'Member', forumLabel: 'the Tribunal' };
  }
  return { salutation: 'Your Honour', forumLabel: 'the Court' };
}

export interface CourtTierMonetaryInfo {
  capAud: number | null;
  capLabel: string;
  interestAllowed: 'standard' | 'limited' | 'varies';
  indicativeInterestRate: number | null;
  interestRule: string;
  forumNote: string;
}

/**
 * Returns indicative jurisdictional monetary cap & statutory pre-judgment interest
 * reference rules for Australian courts and tribunals.
 */
export function getCourtTierJurisdictionInfo(
  jurisdiction: JurisdictionCode,
  courtTier: string
): CourtTierMonetaryInfo {
  const lower = courtTier.toLowerCase();

  if (lower.includes('supreme') || lower.includes('federal court of australia')) {
    return {
      capAud: null,
      capLabel: 'Unlimited civil jurisdiction',
      interestAllowed: 'standard',
      indicativeInterestRate: jurisdiction === 'VIC' ? 10.0 : 8.35,
      interestRule:
        jurisdiction === 'VIC'
          ? 'Penalty Interest Rates Act 1983 (Vic) — 10.00% p.a. standard statutory rate.'
          : 'Pre-judgment statutory rate (RBA cash rate + 4%): 8.35% p.a. H2 2026 (rising to 8.85% p.a. from 1 Jan 2027 following Dec 2026 RBA 4.85% target).',
      forumNote:
        'Superior court costs orders generally follow the event—consider proportionality before filing.',
    };
  }

  if (lower.includes('ncat')) {
    return {
      capAud: 100000,
      capLabel: 'Up to $100,000 consumer ($15,000 general tenancy / $30,000 bond)',
      interestAllowed: 'limited',
      indicativeInterestRate: 8.35,
      interestRule:
        'NCAT rarely awards pre-judgment interest on residential tenancy claims; verify s 187 / consumer claim power.',
      forumNote:
        'Tenancy orders are generally capped at $15,000 ($30,000 for rental bond disputes); Consumer Claims up to $100,000.',
    };
  }

  if (lower.includes('local court of nsw')) {
    return {
      capAud: 100000,
      capLabel: 'Small Claims up to $20,000 · General up to $100,000 ($120k consent / $60k personal injury)',
      interestAllowed: 'standard',
      indicativeInterestRate: 8.35,
      interestRule:
        'Civil Procedure Act 2005 (NSW) s 100 — UCPR Schedule 5 (RBA + 4%): 8.35% H2 2026 / 8.85% from 1 Jan 2027; post-judgment UCPR r 36.7 (RBA + 6%): 10.35% / 10.85%.',
      forumNote:
        'Claims up to $20,000 proceed in the informal Small Claims Division with capped legal costs; General Division extends to $120,000 by written consent.',
    };
  }

  if (lower.includes('district court of nsw')) {
    return {
      capAud: 1250000,
      capLabel: 'Up to $1,250,000 civil limit',
      interestAllowed: 'standard',
      indicativeInterestRate: 8.35,
      interestRule:
        'Civil Procedure Act 2005 (NSW) s 100 — UCPR Schedule 5 (8.35% H2 2026 / 8.85% H1 2027; post-judgment r 36.7: 10.35% / 10.85%).',
      forumNote:
        'Claims under $100,000 should ordinarily be commenced in the Local Court of NSW.',
    };
  }

  if (lower.includes('vcat')) {
    return {
      capAud: 100000,
      capLabel: 'Civil Claims up to $100,000 (Small Claims <$10k · Tenancy $40k · Building uncapped)',
      interestAllowed: 'limited',
      indicativeInterestRate: 10.0,
      interestRule:
        'VCAT may award statutory interest (10.00% p.a. Penalty Interest Rate) only where authorised by the enabling Act or contract.',
      forumNote:
        'Parties generally bear their own costs under s 109 of the VCAT Act 1998 (Vic). Note federal/interstate limits (Burns v Corbett).',
    };
  }

  if (lower.includes("magistrates' court of victoria")) {
    return {
      capAud: 100000,
      capLabel: 'Up to $100,000 (Arbitration stream under $10,000)',
      interestAllowed: 'standard',
      indicativeInterestRate: 10.0,
      interestRule:
        'Supreme Court Act 1986 (Vic) s 58 / Penalty Interest Rates Act 1983 (Vic) — 10.00% p.a.',
      forumNote:
        'Civil claims under $10,000 are ordinarily referred to informal Arbitration.',
    };
  }

  if (lower.includes('county court of victoria')) {
    return {
      capAud: null,
      capLabel: 'Unlimited civil jurisdiction',
      interestAllowed: 'standard',
      indicativeInterestRate: 10.0,
      interestRule: 'Penalty Interest Rates Act 1983 (Vic) — 10.00% p.a. statutory rate.',
      forumNote: 'Complex civil trials; ensure overarching obligations certificate is filed.',
    };
  }

  if (lower.includes('qcat')) {
    return {
      capAud: 25000,
      capLabel: 'Minor Civil Disputes capped at $25,000 (Motor Vehicle Dealers up to $100,000)',
      interestAllowed: 'limited',
      indicativeInterestRate: 8.35,
      interestRule:
        'QCAT may award interest on debt claims where agreed in contract or permitted under s 14 QCAT Act (8.35% H2 2026 / 8.85% H1 2027 indicative).',
      forumNote:
        'If your claim exceeds $25,000 (outside tenancy/motor dealer lists), you must abandon the excess or file in the Magistrates Court of Qld.',
    };
  }

  if (lower.includes('magistrates court of queensland')) {
    return {
      capAud: 150000,
      capLabel: 'Up to $150,000 civil limit',
      interestAllowed: 'standard',
      indicativeInterestRate: 8.35,
      interestRule:
        'Civil Proceedings Act 2011 (Qld) s 58 (RBA cash rate + 4%: 8.35% H2 2026 / 8.85% from 1 Jan 2027).',
      forumNote: 'Employment and debt claims up to $150,000 under UCPR 1999 (Qld).',
    };
  }

  if (lower.includes('district court of queensland') || lower.includes('district court of western australia')) {
    return {
      capAud: 750000,
      capLabel: 'Up to $750,000 civil limit',
      interestAllowed: 'standard',
      indicativeInterestRate: jurisdiction === 'WA' ? 6.0 : 8.35,
      interestRule:
        jurisdiction === 'WA'
          ? 'Supreme Court Act 1935 (WA) s 32 — 6.00% p.a. prescribed civil rate.'
          : 'Civil Proceedings Act 2011 (Qld) s 58 (RBA + 4%: 8.35% H2 2026 / 8.85% H1 2027).',
      forumNote: 'Intermediate civil court; check mandatory pre-trial conference directions.',
    };
  }

  if (lower.includes('magistrates court of western australia')) {
    return {
      capAud: 75000,
      capLabel: 'Minor Case up to $10,000 · General Procedure up to $75,000',
      interestAllowed: 'standard',
      indicativeInterestRate: 6.0,
      interestRule: 'Civil Judgments Enforcement Regulations 2005 (WA) — 6.00% p.a.',
      forumNote:
        'Minor Case Claims (up to $10,000) are self-represented by default with streamlined evidence.',
    };
  }

  if (lower.includes('magistrates court of south australia')) {
    return {
      capAud: 100000,
      capLabel: 'Minor Civil up to $12,000 · General Civil up to $100,000',
      interestAllowed: 'standard',
      indicativeInterestRate: 8.35,
      interestRule:
        'Magistrates Court Act 1991 (SA) s 34 — Uniform Civil Rules prescribed rate (RBA + 4%: 8.35% H2 2026 / 8.85% H1 2027).',
      forumNote: 'Pre-action claim notice required under Uniform Civil Rules 2020 (SA).',
    };
  }

  if (lower.includes('sacat')) {
    return {
      capAud: 40000,
      capLabel: 'Residential Tenancies up to $40,000',
      interestAllowed: 'limited',
      indicativeInterestRate: null,
      interestRule: 'SACAT tenancy compensation orders generally do not include court interest.',
      forumNote: 'Conciliation is typically listed before any contested tribunal hearing.',
    };
  }

  if (lower.includes('magistrates court of tasmania')) {
    return {
      capAud: 50000,
      capLabel: 'Minor Civil up to $15,000 · General Civil up to $50,000',
      interestAllowed: 'standard',
      indicativeInterestRate: 8.35,
      interestRule: 'Supreme Court Civil Procedure Act 1932 (Tas) / Practice Direction rate (8.35% H2 2026 / 8.85% H1 2027).',
      forumNote: 'Claims up to $15,000 proceed via informal Minor Civil Claims conciliation.',
    };
  }

  if (lower.includes('acat') || lower.includes('ntcat')) {
    return {
      capAud: 25000,
      capLabel: 'Civil / Small Claims capped at $25,000',
      interestAllowed: 'limited',
      indicativeInterestRate: 8.35,
      interestRule: 'Interest must be specifically claimed in the originating application (8.35% H2 2026 / 8.85% H1 2027 indicative).',
      forumNote:
        'Claims exceeding $25,000 require abandoning the excess or filing in the Magistrates / Local Court.',
    };
  }

  if (lower.includes('act magistrates') || lower.includes('local court of the northern territory')) {
    return {
      capAud: 250000,
      capLabel: 'Up to $250,000 civil limit',
      interestAllowed: 'standard',
      indicativeInterestRate: 8.35,
      interestRule:
        'Statutory pre-judgment rate under local Court Rules (RBA + 4%: 8.35% H2 2026 / 8.85% H1 2027).',
      forumNote: 'Formal pleadings and disclosure timetables apply above small-claims thresholds.',
    };
  }

  if (lower.includes('fcfcoa') || lower.includes('fair work') || lower.includes('administrative review tribunal')) {
    return {
      capAud: 100000,
      capLabel: 'Fair Work Small Claims up to $100,000 (general federal / ART claims uncapped)',
      interestAllowed: 'standard',
      indicativeInterestRate: 8.35,
      interestRule:
        'Federal Court / FCFCOA Practice Note pre-judgment rate (RBA + 4%: 8.35% H2 2026 / 8.85% from 1 Jan 2027 under s 547 Fair Work Act).',
      forumNote:
        'Fair Work Small Claims Division handles underpayment claims up to $100,000 informally; federal administrative reviews now proceed in the Administrative Review Tribunal (ART).',
    };
  }

  return {
    capAud: null,
    capLabel: 'Check enabling statute for monetary limits',
    interestAllowed: 'varies',
    indicativeInterestRate: 8.35,
    interestRule:
      'Verify statutory pre-judgment interest entitlement with your Registry (indicative RBA + 4%: 8.35% H2 2026 / 8.85% H1 2027).',
    forumNote: 'Confirm jurisdictional monetary threshold before filing.',
  };
}

export interface AiPracticeDirectionRule {
  jurisdiction: JurisdictionCode;
  citation: string;
  effectiveLabel: string;
  mandatoryOnAffidavit: boolean;
  summary: string;
  certificateHeading: string;
  certificateStatement: string;
}

const AI_PRACTICE_DIRECTIONS: Record<JurisdictionCode, AiPracticeDirectionRule> = {
  NSW: {
    jurisdiction: 'NSW',
    citation: 'NSW Supreme Court SC Gen 23, UCPR r 35.3B, District Court GPN 2 & NCAT Procedural Direction 7',
    effectiveLabel: 'Mandatory (commenced 3 Feb 2025; NCAT PD 7 & PIC13 aligned)',
    mandatoryOnAffidavit: true,
    summary:
      'Generative AI must NOT be used to generate or alter the substantive content of an affidavit, witness statement, or character reference across NSW Supreme, District, Local Courts, NCAT (PD 7), and PIC (PIC13). UCPR r 35.3B requires non-AI confirmation.',
    certificateHeading: 'HUMAN-AUTHORSHIP & NON-AI COMPLIANCE STATEMENT (NSW SC GEN 23 / UCPR r 35.3B / NCAT PD 7)',
    certificateStatement:
      'I confirm that generative artificial intelligence was NOT used to generate, draft, or alter the substantive content of this Affidavit, in compliance with Supreme Court Practice Note SC Gen 23, Uniform Civil Procedure Rules 2005 (NSW) r 35.3B, and aligned NSW court/tribunal directions (including NCAT Procedural Direction 7). All facts stated herein are my own firsthand recollection and verified documentary records.',
  },
  VIC: {
    jurisdiction: 'VIC',
    citation: 'Supreme Court of Victoria Practice Note SC Gen 25 (May 2026) & VLRC AI Framework',
    effectiveLabel: 'Active (commenced May 2026)',
    mandatoryOnAffidavit: true,
    summary:
      'Victoria Practice Note SC Gen 25 prohibits using Generative AI to draft evidentiary affidavits or witness statements, highlights open vs closed AI confidentiality risks, and requires verification of human authorship and primary authorities.',
    certificateHeading: 'HUMAN-AUTHORSHIP & NON-AI COMPLIANCE STATEMENT (VIC PRACTICE NOTE SC GEN 25)',
    certificateStatement:
      'I confirm that generative artificial intelligence was NOT used to compose or modify the evidentiary content of this Affidavit, in accordance with Supreme Court of Victoria Practice Note SC Gen 25 (May 2026). All factual statements and exhibit references reflect my direct personal knowledge and original records.',
  },
  QLD: {
    jurisdiction: 'QLD',
    citation: 'Queensland Supreme Court PD 5 of 2025, QCAT PD 10 of 2025 & Non-Lawyer AI Guidelines',
    effectiveLabel: 'Active (2025–2026)',
    mandatoryOnAffidavit: true,
    summary:
      'Queensland Supreme Court Practice Direction 5 of 2025 (Accuracy of References), QCAT Practice Direction 10 of 2025, and Non-Lawyer AI Guidelines place full responsibility on the filer to verify every authority and prohibit fabricated AI citations or AI-drafted evidence.',
    certificateHeading: 'HUMAN-AUTHORSHIP & NON-AI COMPLIANCE STATEMENT (QLD PD 5/2025 & QCAT PD 10/2025)',
    certificateStatement:
      'I confirm that generative artificial intelligence was NOT used to draft or alter the factual evidence in this Affidavit, in accordance with Queensland Supreme Court Practice Direction 5 of 2025, QCAT Practice Direction 10 of 2025, and Queensland Courts Non-Lawyer AI Guidelines. Every paragraph reflects my firsthand knowledge.',
  },
  FED: {
    jurisdiction: 'FED',
    citation: 'Federal Court Practice Note GPN-AI (16 Apr 2026), FCFCOA PD-AI (29 May 2026) & ART 2026 PD',
    effectiveLabel: 'Mandatory (2026 Federal Framework)',
    mandatoryOnAffidavit: true,
    summary:
      'Federal Court Practice Note GPN-AI (16 April 2026), FCFCOA Practice Direction PD-AI (29 May 2026), and the Administrative Review Tribunal (ART) 2026 Practice Direction warn against AI hallucinations, open-AI privilege waiver, and AI-authored affidavits.',
    certificateHeading: 'HUMAN-AUTHORSHIP & NON-AI COMPLIANCE STATEMENT (FEDERAL GPN-AI / FCFCOA PD-AI, 2026)',
    certificateStatement:
      'I confirm that generative artificial intelligence was NOT used to generate, rewrite, or embellish the evidence in this Affidavit, in compliance with Federal Court of Australia Practice Note GPN-AI (16 April 2026), FCFCOA Practice Direction PD-AI (29 May 2026), and aligned Commonwealth tribunal directions. All facts and annexures are personally verified by me.',
  },
  WA: {
    jurisdiction: 'WA',
    citation: 'Supreme Court of Western Australia & Legal Practice Board WA AI Guidance (2025–2026)',
    effectiveLabel: 'Recommended Best Practice',
    mandatoryOnAffidavit: false,
    summary:
      'WA Courts require self-represented litigants to take full personal responsibility for every factual claim and legal citation, prohibiting fabricated AI authorities or synthetic evidence.',
    certificateHeading: 'HUMAN-AUTHORSHIP & NON-AI VERIFICATION STATEMENT (WA COURTS)',
    certificateStatement:
      'I confirm that this Affidavit was authored directly by me without generative artificial intelligence. Every date, conversation, calculation, and annexed document reflects my personal knowledge and original records.',
  },
  SA: {
    jurisdiction: 'SA',
    citation: 'Supreme Court of South Australia Guidelines on Generative AI in Litigation & UCR 2020 (SA)',
    effectiveLabel: 'Active Judicial Guidelines',
    mandatoryOnAffidavit: false,
    summary:
      'The Supreme Court of South Australia Guidelines concerning the use of Generative AI in litigation emphasise transparency, verification, and absolute human editorial control over sworn evidence under the Uniform Civil Rules 2020 (SA).',
    certificateHeading: 'HUMAN-AUTHORSHIP & NON-AI VERIFICATION STATEMENT (SA SUPREME COURT AI GUIDELINES)',
    certificateStatement:
      'I confirm that generative artificial intelligence was NOT used to draft or alter the sworn evidence in this Affidavit, in accordance with the Supreme Court of South Australia Guidelines on Generative AI in Litigation. All statements reflect my own direct recollection and verified annexures.',
  },
  TAS: {
    jurisdiction: 'TAS',
    citation: 'Supreme Court of Tasmania — Practice & Evidentiary Integrity Guidance',
    effectiveLabel: 'Recommended Best Practice',
    mandatoryOnAffidavit: false,
    summary:
      'Tasmanian courts require affidavits to state firsthand admissible facts in the deponent’s own voice without unverified AI drafting.',
    certificateHeading: 'HUMAN-AUTHORSHIP & NON-AI VERIFICATION STATEMENT (TASMANIA)',
    certificateStatement:
      'I confirm that generative artificial intelligence was NOT used to draft or alter the factual content of this Affidavit. All matters deposed to are within my direct personal knowledge or verified from original records.',
  },
  ACT: {
    jurisdiction: 'ACT',
    citation: 'ACT Supreme Court & ACAT — Court Procedures Rules 2006 Authenticity Standards',
    effectiveLabel: 'Recommended Best Practice',
    mandatoryOnAffidavit: false,
    summary:
      'ACT courts and ACAT require honest, firsthand evidence without AI-generated text or unverified citations.',
    certificateHeading: 'HUMAN-AUTHORSHIP & NON-AI VERIFICATION STATEMENT (ACT COURTS)',
    certificateStatement:
      'I confirm that generative artificial intelligence was NOT used to generate or modify the evidence in this Affidavit. Every factual statement and annexure has been personally verified by me.',
  },
  NT: {
    jurisdiction: 'NT',
    citation: 'Supreme Court of the Northern Territory & NTCAT Evidentiary Standards',
    effectiveLabel: 'Recommended Best Practice',
    mandatoryOnAffidavit: false,
    summary:
      'Northern Territory courts require sworn affidavits to be written in the deponent’s own words based on personal knowledge.',
    certificateHeading: 'HUMAN-AUTHORSHIP & NON-AI VERIFICATION STATEMENT (NORTHERN TERRITORY)',
    certificateStatement:
      'I confirm that generative artificial intelligence was NOT used to generate or modify the evidence in this Affidavit. All dates, events, and annexures are personally verified by me.',
  },
};

export function getAiPracticeDirectionForJurisdiction(
  jurisdiction: JurisdictionCode
): AiPracticeDirectionRule {
  return AI_PRACTICE_DIRECTIONS[jurisdiction] ?? AI_PRACTICE_DIRECTIONS.NSW;
}

export interface WitnessQuestionTemplate {
  id: string;
  label: string;
  mode: 'Cross-Examination' | 'Examination-in-Chief';
  topic: string;
  questionText: string;
  targetFact: string;
}

export const WITNESS_QUESTION_TEMPLATES: WitnessQuestionTemplate[] = [
  {
    id: 'wqt-browne-dunn',
    label: 'Browne v Dunn Proposition',
    mode: 'Cross-Examination',
    topic: 'Putting Contradictory Case (Rule in Browne v Dunn)',
    questionText:
      'I put to you that on [DD Month YYYY], [state your factual account concisely] — do you accept that?',
    targetFact:
      'Satisfy procedural fairness (Browne v Dunn) before relying on contradictory evidence in closing.',
  },
  {
    id: 'wqt-exhibit-confront',
    label: 'Exhibit Confrontation (s 43)',
    mode: 'Cross-Examination',
    topic: 'Prior Written Record / Inconsistency',
    questionText:
      'Please turn to Exhibit [EX-XX] at Court Book page [X]. That is your [email / signature / invoice] dated [DD Month YYYY], correct?',
    targetFact: 'Anchor witness admission to contemporaneous dated document.',
  },
  {
    id: 'wqt-direct-obs',
    label: 'Non-Leading Direct Fact (s 37)',
    mode: 'Examination-in-Chief',
    topic: 'Direct Personal Observation',
    questionText:
      'When you attended [location] on [DD Month YYYY], what did you personally see and what steps did you take?',
    targetFact: 'Elicit admissible first-hand observation without leading your own witness.',
  },
];

/**
 * Deterministic Australian Evidence Act hygiene checker for affidavit paragraphs.
 * Flags common self-represented drafting pitfalls:
 * - Opinion / legal conclusions (s 76)
 * - Hearsay indicators (s 59)
 * - Without-prejudice / settlement negotiation privilege (s 131)
 * - Indirect conversation summaries instead of direct speech (Watson v Foxman rule)
 * - Legal submissions mixed into sworn factual evidence
 * - Third-person framing instead of first-person deponent voice
 * - Absolutes / exaggerations
 * - Unindexed exhibit references
 * - Missing calendar dates on longer paragraphs
 */
export function analyzeAffidavitParagraph(
  body: string,
  availableExhibitCodes: string[]
): HygieneFinding[] {
  const findings: HygieneFinding[] = [];
  const lower = body.toLowerCase();

  if (!body.trim()) {
    return findings;
  }

  // 1. Opinion / legal conclusion language (s 76 Evidence Act)
  const opinionPatterns = [
    /\bi believe\b/i,
    /\bin my opinion\b/i,
    /\bobviously\b/i,
    /\bclearly\b/i,
    /\bunfairly\b/i,
    /\bdishonest(ly)?\b/i,
    /\blied\b/i,
    /\bfraudulent\b/i,
    /\bmalicious(ly)?\b/i,
    /\bunreasonable\b/i,
    /\bnegligent(ly)?\b/i,
  ];
  const matchedOpinion = opinionPatterns.find((rx) => rx.test(body));
  if (matchedOpinion) {
    findings.push({
      severity: 'caution',
      ruleRef: 'Evidence Act s 76 (Opinion Rule)',
      message: 'Contains evaluative opinion or conclusion language rather than direct fact.',
      suggestion:
        'State exactly what was said, written, or observed with dates and quotes, and let the Court draw the conclusion.',
    });
  }

  // 2. Hearsay indicators (s 59 Evidence Act)
  const hearsayPatterns = [
    /\btold me that\b/i,
    /\bheard from\b/i,
    /\bsaid that [a-z]+ told\b/i,
    /\baccording to my friend\b/i,
    /\beveryone knows\b/i,
    /\bapparently\b/i,
    /\bi was informed by\b/i,
  ];
  const matchedHearsay = hearsayPatterns.find((rx) => rx.test(body));
  if (matchedHearsay) {
    findings.push({
      severity: 'caution',
      ruleRef: 'Evidence Act s 59 (Hearsay Rule)',
      message: 'Possible second-hand statement (hearsay) detected.',
      suggestion:
        'Where proving the truth of a fact, obtain a direct affidavit from the witness who saw it, or cite a contemporaneous business record (s 69).',
    });
  }

  // 3. Without-prejudice / Settlement Negotiation Privilege (s 131 Evidence Act)
  const privilegePatterns = [
    /\bwithout prejudice\b/i,
    /\bsettlement offer\b/i,
    /\boffered to settle\b/i,
    /\bat mediation\b/i,
    /\bduring conciliation\b/i,
    /\bcompromise offer\b/i,
  ];
  if (privilegePatterns.some((rx) => rx.test(body))) {
    findings.push({
      severity: 'caution',
      ruleRef: 'Evidence Act s 131 (Settlement Privilege)',
      message: 'Mentions settlement, mediation, or "without prejudice" communications.',
      suggestion:
        'Settlement negotiations and mediation offers are generally privileged and inadmissible on the merits (except later on costs). Remove them from your main factual affidavit unless a statutory exception applies.',
    });
  }

  // 4. Indirect Conversation Summary (Watson v Foxman / Direct Speech Form)
  const conversationIndicators =
    /\b(we discussed|he agreed|she agreed|they agreed|he promised|she promised|they promised|we had a conversation|he refused verbally|she refused verbally)\b/i;
  const usesDirectSpeechForm =
    /["“”]|words to the (following )?effect|to the effect of|i said:|said:/i.test(body);
  if (conversationIndicators.test(body) && !usesDirectSpeechForm) {
    findings.push({
      severity: 'review',
      ruleRef: 'Direct Speech Form (Watson v Foxman)',
      message: 'Summarises a spoken conversation instead of setting out words spoken in direct speech.',
      suggestion:
        'Set out conversations in first-person direct speech (e.g., "I said: \'...\' and [Name] said words to the effect of: \'...\'") with the date and place.',
    });
  }

  // 5. Legal Argument / Statutory Submissions mixed into Sworn Evidence
  const submissionPatterns = [
    /\btherefore the (respondent|defendant|applicant|plaintiff)\b/i,
    /\bis liable (for|to|under)\b/i,
    /\bbreached section\b/i,
    /\bin breach of (the act|section|s\s*\d+)\b/i,
    /\bi am entitled to\b/i,
  ];
  if (submissionPatterns.some((rx) => rx.test(body))) {
    findings.push({
      severity: 'review',
      ruleRef: 'Evidence vs. Submissions',
      message: 'Reads like legal argument or a statutory conclusion rather than sworn fact.',
      suggestion:
        'Keep statutory arguments and liability conclusions in your Oral Submission Outline or Written Submissions; keep affidavits strictly factual.',
    });
  }

  // 6. Third-person framing instead of first-person ("I")
  if (
    body.length > 60 &&
    /\bthe (applicant|plaintiff|deponent)\b/i.test(body) &&
    !/\bI\b/.test(body)
  ) {
    findings.push({
      severity: 'review',
      ruleRef: 'First-Person Affidavit Form',
      message: 'Refers to "the Applicant/Plaintiff" in the third person without first-person "I".',
      suggestion:
        'Draft affidavits in the first person ("I signed...", "I observed...") so the Bench can verify direct personal knowledge.',
    });
  }

  // 7. Absolutes / exaggerations
  if (/\b(always|never|constantly|every single time)\b/i.test(lower)) {
    findings.push({
      severity: 'review',
      ruleRef: 'Precision & Credibility',
      message: 'Absolute phrasing ("always", "never", "constantly") is easily challenged in cross-examination.',
      suggestion:
        'Replace absolutes with specific counts or date ranges (e.g., "On three occasions between 14 August and 10 September 2026...").',
    });
  }

  // 8. Verify all exhibit references exist in the Evidence Ledger
  const normalizedAvailable = new Set(availableExhibitCodes.map((c) => c.toUpperCase()));
  const citedRefs = extractExhibitReferences(body);
  for (const normalized of citedRefs) {
    if (!normalizedAvailable.has(normalized)) {
      findings.push({
        severity: 'caution',
        ruleRef: 'Exhibit Reference Validation',
        message: `Referenced exhibit "${normalized}" does not exist in your Evidence Ledger.`,
        suggestion: `Add exhibit "${normalized}" in the Evidence Ledger or replace the reference with an indexed exhibit ID.`,
      });
    }
  }

  // 9. Missing date specificity on longer paragraphs
  const hasDate =
    /\b(\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/i.test(
      body
    );
  if (body.length > 140 && !hasDate) {
    findings.push({
      severity: 'review',
      ruleRef: 'Chronological Clarity',
      message: 'No specific calendar date detected in this paragraph.',
      suggestion:
        'Anchor key events with an exact or approximate date (e.g., "On or about 14 August 2026...") to help the Bench follow the timeline.',
    });
  }

  return findings;
}

export function formatAustralianDate(isoDate: string): string {
  if (!isoDate) return 'Not set';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  return dateObj.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function calculateDaysUntil(isoDate: string): number | null {
  if (!isoDate) return null;
  const parts = isoDate.split('-');
  if (parts.length !== 3) return null;
  const target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatAudCurrency(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function buildExhibitPageRangeMap(exhibits: EvidenceExhibit[]): Map<string, string> {
  const sorted = [...exhibits].sort((a, b) => a.date.localeCompare(b.date));
  const map = new Map<string, string>();
  let cursor = 1;
  for (const ex of sorted) {
    const end = cursor + Math.max(1, ex.pageCount) - 1;
    map.set(ex.exhibitCode.toUpperCase(), cursor === end ? `p. ${cursor}` : `pp. ${cursor}–${end}`);
    cursor = end + 1;
  }
  return map;
}

export function computeClaimTotalsSummary(
  items: ClaimLineItem[],
  settings?: ClaimCalculationSettings,
  fallbackEndDate?: string
): {
  principalTotal: number;
  interestTotal: number;
  grandTotal: number;
  effectiveEndDate: string;
} {
  const principalTotal = items.reduce((sum, item) => sum + item.amount, 0);
  const effectiveEndDate =
    settings?.interestEndDate || fallbackEndDate || new Date().toISOString().slice(0, 10);

  if (!settings || !settings.applyInterest || settings.annualInterestRate <= 0) {
    return {
      principalTotal,
      interestTotal: 0,
      grandTotal: principalTotal,
      effectiveEndDate,
    };
  }

  const endParts = effectiveEndDate.split('-').map(Number);
  const endDateObj =
    endParts.length === 3 ? new Date(endParts[0], endParts[1] - 1, endParts[2]) : null;

  let interestTotal = 0;
  if (endDateObj && !Number.isNaN(endDateObj.getTime())) {
    for (const item of items) {
      if (!item.includeInterest || !item.incurredDate) continue;
      const startParts = item.incurredDate.split('-').map(Number);
      if (startParts.length !== 3) continue;
      const startObj = new Date(startParts[0], startParts[1] - 1, startParts[2]);
      if (Number.isNaN(startObj.getTime())) continue;
      const days = Math.max(
        0,
        Math.round((endDateObj.getTime() - startObj.getTime()) / (1000 * 60 * 60 * 24))
      );
      interestTotal += item.amount * (settings.annualInterestRate / 100) * (days / 365);
    }
  }

  return {
    principalTotal,
    interestTotal,
    grandTotal: principalTotal + interestTotal,
    effectiveEndDate,
  };
}

export function buildCompiledCasePackText(
  profile: CaseProfile,
  exhibits: EvidenceExhibit[],
  paragraphs: AffidavitParagraph[],
  checklist: ChecklistItem[],
  oralOutline: OralOutline,
  extras?: CasePackExtras
): string {
  const jur = JURISDICTIONS[profile.jurisdiction];
  const sortedExhibits = [...exhibits].sort((a, b) => a.date.localeCompare(b.date));
  const totalPages = sortedExhibits.reduce((sum, item) => sum + item.pageCount, 0);
  const completedCount = checklist.filter((c) => c.completed).length;
  const pageRanges = buildExhibitPageRangeMap(exhibits);

  const claimItems = extras?.claimItems ?? [];
  const claimSettings = extras?.claimSettings;
  const witnesses = extras?.witnesses ?? [];
  const witnessQuestions = extras?.witnessQuestions ?? [];
  const serviceLog = extras?.serviceLog ?? [];
  const subpoenas = extras?.subpoenas ?? [];

  const claimTotals = computeClaimTotalsSummary(claimItems, claimSettings, profile.hearingDate);
  const witnessNameById = new Map<string, string>([
    ['opposing-party', profile.opposingParty || 'Opposing Party'],
    ...witnesses.map((w): [string, string] => [w.id, `${w.fullName} (${w.relationshipOrRole})`]),
  ]);

  const lines: string[] = [
    '================================================================================',
    "COURT BUDDY — PEOPLE'S LEGAL SHIELD AUSTRALIA",
    'COMPILED SELF-REPRESENTED LITIGANT CASE BRIEF PACK',
    '================================================================================',
    'NOTICE: This document is a personal preparation aid and does not constitute',
    'formal legal advice. Verify procedural compliance with your Court Registry.',
    '',
    '1. MATTER PARTICULARS',
    '--------------------------------------------------------------------------------',
    `Case Title:        ${profile.caseTitle || 'Not specified'}`,
    `Court / Tribunal:  ${profile.courtTier} (${jur.name})`,
    `File Number:       ${profile.fileNumber || 'Pending allocation'}`,
    `Registry:          ${profile.registryLocation || 'Not specified'}`,
    `Matter Category:   ${profile.matterCategory}`,
    `Appearing As:      ${profile.litigantName || 'Self-Represented Litigant'} (${profile.litigantRole})`,
    `Opposing Party:    ${profile.opposingParty || 'Not specified'}`,
    `Filing Deadline:   ${formatAustralianDate(profile.filingDeadline)}`,
    `Next Hearing Date: ${formatAustralianDate(profile.hearingDate)}`,
    `Governing Rules:   ${jur.proceduralRules}`,
    `Evidence Statute:  ${jur.evidenceAct}`,
    '',
    'ORDERS SOUGHT:',
    profile.ordersSought || 'No orders specified yet.',
    '',
    '2. CHRONOLOGICAL EVIDENCE & COURT BOOK INDEX',
    '--------------------------------------------------------------------------------',
    `Total Exhibits: ${sortedExhibits.length} | Estimated Court Book Pages: ${totalPages}`,
    '',
    ...sortedExhibits.map(
      (ex) =>
        `[${ex.exhibitCode}] ${formatAustralianDate(ex.date)} | ${ex.title} (${ex.category}, ${ex.pageCount} pp., ${pageRanges.get(ex.exhibitCode.toUpperCase()) || '—'}, ${ex.admissibility}${ex.verified ? ', Verified' : ', Unverified'})\n       Fact Proved: ${ex.factProved}`
    ),
    '',
    '3. DRAFT AFFIDAVIT / STATEMENT',
    '--------------------------------------------------------------------------------',
    `${profile.courtTier.toUpperCase()}`,
    `Registry: ${profile.registryLocation || '[Insert Registry]'} | File No: ${profile.fileNumber || '[Insert File No]'}`,
    `Between: ${profile.caseTitle || '[Insert Case Title]'}`,
    '',
    `I, ${profile.litigantName || '[Full Legal Name]'}, of ${profile.litigantAddress || '[Residential Address]'}, ${profile.litigantOccupation || '[Occupation]'}, ${profile.oathType === 'Affirmed' ? 'solemnly and sincerely declare and affirm' : 'make oath and say'} as follows:`,
    '',
    ...paragraphs.map(
      (p, idx) =>
        `${idx + 1}. ${p.heading ? `[${p.heading}] ` : ''}${p.body}`
    ),
    '',
    `${profile.oathType.toUpperCase()} at ________________________ on ____ / ____ / 20____`,
    `Signature of Deponent: ________________________________`,
    `Before me (Justice of the Peace / Australian Legal Practitioner): ____________________`,
    ...(collectCitedExhibitsForFooter(paragraphs, exhibits).length > 0
      ? ['', formatCitationFooterText(collectCitedExhibitsForFooter(paragraphs, exhibits))]
      : []),
    '',
    '4. ORAL SUBMISSION OUTLINE (3-MINUTE MENTION SCRIPT)',
    '--------------------------------------------------------------------------------',
    `Opening Appearance:\n${oralOutline.openingStatement}`,
    '',
    `Core Issues:\n${oralOutline.keyIssues}`,
    '',
    `Key Evidence Reliance:\n${oralOutline.evidenceSummary}`,
    '',
    `Orders Requested:\n${oralOutline.closingOrders}`,
    '',
    '5. PROCEDURAL READINESS CHECKLIST',
    '--------------------------------------------------------------------------------',
    `Completed: ${completedCount} of ${checklist.length} items`,
    ...checklist.map((item) => `[${item.completed ? 'X' : ' '}] (${item.stage}) ${item.label}`),
  ];

  if (claimItems.length > 0) {
    lines.push(
      '',
      '6. SCHEDULE OF CLAIMED AMOUNTS & COSTS (AUD)',
      '--------------------------------------------------------------------------------',
      ...claimItems.map(
        (item, idx) =>
          `${idx + 1}. [${item.category}] ${item.description} — ${formatAudCurrency(item.amount)}${
            item.linkedExhibitCode
              ? ` (Exhibit ${item.linkedExhibitCode}${
                  pageRanges.get(item.linkedExhibitCode.toUpperCase())
                    ? `, ${pageRanges.get(item.linkedExhibitCode.toUpperCase())}`
                    : ''
                })`
              : ''
          }${item.incurredDate ? ` | Incurred: ${formatAustralianDate(item.incurredDate)}` : ''}`
      ),
      '',
      `Principal Subtotal: ${formatAudCurrency(claimTotals.principalTotal)}`
    );
    if (claimSettings?.applyInterest && claimTotals.interestTotal > 0) {
      lines.push(
        `Indicative Pre-Judgment Interest (${claimSettings.annualInterestRate.toFixed(2)}% p.a. to ${formatAustralianDate(claimTotals.effectiveEndDate)}): ${formatAudCurrency(claimTotals.interestTotal)}`
      );
    }
    lines.push(`TOTAL CLAIMED:      ${formatAudCurrency(claimTotals.grandTotal)}`);
  }

  if (witnesses.length > 0 || witnessQuestions.length > 0) {
    lines.push(
      '',
      '7. WITNESS ROSTER & QUESTIONING SCRIPT',
      '--------------------------------------------------------------------------------'
    );
    if (witnesses.length > 0) {
      lines.push(
        ...witnesses.map(
          (w) =>
            `- ${w.fullName} (${w.relationshipOrRole}) | ${w.category} | ${w.attendanceStatus}${
              w.statementObtained ? ' | Statement Obtained' : ' | Statement Pending'
            }\n  Relevance: ${w.testimonyRelevance}`
        )
      );
    }
    if (witnessQuestions.length > 0) {
      lines.push('', 'ORDERED HEARING QUESTIONS:');
      witnessQuestions.forEach((q, idx) => {
        const who = witnessNameById.get(q.witnessId) || 'Witness';
        const exRef = q.linkedExhibitCode
          ? ` | Exhibit ${q.linkedExhibitCode} (${pageRanges.get(q.linkedExhibitCode.toUpperCase()) || 'Court Book'})`
          : '';
        lines.push(
          `Q${idx + 1}. [${q.mode} — ${who}] ${q.topic ? `(${q.topic}) ` : ''}"${q.questionText}"`,
          `     Target Fact: ${q.targetFact || '—'}${exRef}`
        );
        if (q.witnessAnswer && q.witnessAnswer.trim()) {
          lines.push(`     Recorded Answer / Admission: ${q.witnessAnswer.trim()}`);
        }
      });
    }
  }

  if (serviceLog.length > 0) {
    lines.push(
      '',
      '8. PROOF OF SERVICE & REGISTRY FILING LOG',
      '--------------------------------------------------------------------------------',
      ...serviceLog.map(
        (s) =>
          `- ${formatAustralianDate(s.date)} | ${s.action}: ${s.documentName}\n  Method: ${s.method} | To: ${s.recipientOrRegistry} | Ref: ${s.receiptOrRef || 'None'} | Proof Held: ${s.proofHeld ? 'Yes' : 'NO — ACTION REQUIRED'}`
      )
    );
  }

  if (subpoenas.length > 0) {
    lines.push(
      '',
      '9. SUBPOENA & SUMMONS TRACKER',
      '--------------------------------------------------------------------------------',
      ...subpoenas.map(
        (sub) =>
          `- [${sub.status}] ${sub.kind} → ${sub.addressee}\n  Schedule: ${sub.scheduleSummary}\n  Last Service: ${formatAustralianDate(sub.lastServiceDate)} | Return Date: ${formatAustralianDate(sub.returnDate)} | Conduct Money: ${formatAudCurrency(sub.conductMoneyAmount)} (${sub.conductMoneyPaid ? 'Paid' : 'Unpaid'})`
      )
    );
  }

  const scottResponses = extras?.scottResponses ?? {};
  const customScottIssues = extras?.customScottIssues ?? [];
  const hasScottEntries =
    Object.values(scottResponses).some(
      (r) => r.opposingPosition.trim() || r.rebuttalNote.trim() || r.opposingAmount > 0
    ) || customScottIssues.length > 0;

  if (hasScottEntries) {
    lines.push(
      '',
      '10. SCOTT SCHEDULE (CONTESTED FACTS & QUANTUM)',
      '--------------------------------------------------------------------------------'
    );
    claimItems.forEach((item, idx) => {
      const resp = scottResponses[item.id];
      if (!resp) return;
      lines.push(
        `Item ${idx + 1}: ${item.description} [${resp.status}]`,
        `  Claimed: ${formatAudCurrency(item.amount)} | Opposing Offered: ${formatAudCurrency(resp.opposingAmount)} | Gap: ${formatAudCurrency(item.amount - resp.opposingAmount)}`,
        `  Opposing Position: ${resp.opposingPosition || '—'}`,
        `  Rebuttal: ${resp.rebuttalNote || '—'}`
      );
    });
    customScottIssues.forEach((c, idx) => {
      lines.push(
        `Issue ${claimItems.length + idx + 1}: ${c.issueTitle} [${c.status}]`,
        `  Applicant: ${c.applicantPosition} (${formatAudCurrency(c.applicantAmount)})`,
        `  Opposing:  ${c.opposingPosition || '—'} (${formatAudCurrency(c.opposingAmount)})`,
        `  Rebuttal:  ${c.linkedExhibitCode ? `[${c.linkedExhibitCode}] ` : ''}${c.rebuttalNote || '—'}`
      );
    });
  }

  const hearingNotes = extras?.hearingNotes ?? [];
  if (hearingNotes.length > 0) {
    lines.push(
      '',
      '11. HEARING-DAY NOTES, DIRECTIONS & EXHIBIT TENDERS',
      '--------------------------------------------------------------------------------',
      ...hearingNotes.map(
        (n, idx) =>
          `${idx + 1}. [${n.timestamp}] (${n.kind})${
            n.linkedExhibitCode
              ? ` [${n.linkedExhibitCode}${n.courtMarking ? ` -> ${n.courtMarking}` : ''}${n.tenderStatus ? `, ${n.tenderStatus}` : ''}]`
              : ''
          } ${n.text}`
      )
    );
  }

  const submissionPoints = extras?.submissionPoints ?? [];
  if (submissionPoints.length > 0) {
    lines.push(
      '',
      '12. OUTLINE OF WRITTEN SUBMISSIONS',
      '--------------------------------------------------------------------------------',
      ...submissionPoints.map(
        (pt, idx) =>
          `${idx + 1}. ${pt.issueTitle}${pt.statutoryBasis ? ` (${pt.statutoryBasis})` : ''}\n   ${pt.argumentBody}${
            pt.linkedExhibitCodes.length > 0 ? `\n   Relied Exhibits: ${pt.linkedExhibitCodes.join(', ')}` : ''
          }`
      )
    );
  }

  const contradictions = extras?.contradictions ?? [];
  if (contradictions.length > 0) {
    lines.push(
      '',
      '13. OPPOSING CONTRADICTIONS & IMPEACHMENT LOG',
      '--------------------------------------------------------------------------------',
      ...contradictions.map(
        (c, idx) =>
          `${idx + 1}. [${c.severity}] ${c.sourceDoc}${c.linkedExhibitCode ? ` — Rebutted by ${c.linkedExhibitCode}` : ''}\n   Opposing Claim: ${c.opposingClaim}\n   Objective Rebuttal: ${c.rebuttalFact}\n   Browne v Dunn Question: "${c.crossExamPrompt}"`
      )
    );
  }

  const courtDirections = extras?.courtDirections ?? [];
  if (courtDirections.length > 0) {
    lines.push(
      '',
      '14. COURT DIRECTIONS & CASE MANAGEMENT TIMETABLE',
      '--------------------------------------------------------------------------------',
      ...courtDirections.map(
        (d) =>
          `- [${d.status}] ${d.orderNumber} (${d.party}) | Due ${formatAustralianDate(d.dueDate)} by ${d.dueTime || '4:00 PM'}: ${d.orderText}${
            d.complianceNote ? ` (Note: ${d.complianceNote})` : ''
          }`
      )
    );
  }

  const disbursements = extras?.disbursements ?? [];
  if (disbursements.length > 0) {
    const claimableDisb = disbursements.filter(
      (d) => d.category !== 'Personal Time / Lost Wages (Caution)'
    );
    const excludedDisbCount = disbursements.length - claimableDisb.length;
    const disbTotal = claimableDisb.reduce((sum, d) => sum + d.amount, 0);
    lines.push(
      '',
      '15. SRL OUT-OF-POCKET DISBURSEMENTS SCHEDULE (CACHIA v HANES)',
      '--------------------------------------------------------------------------------',
      ...claimableDisb.map(
        (d, idx) =>
          `${idx + 1}. ${formatAustralianDate(d.date)} | [${d.category}] ${d.description} — ${formatAudCurrency(d.amount)} (${d.receiptHeld ? `Receipt held${d.receiptRef ? `: ${d.receiptRef}` : ''}` : 'Receipt pending'})`
      ),
      `TOTAL CLAIMABLE DISBURSEMENTS: ${formatAudCurrency(disbTotal)}${
        excludedDisbCount > 0
          ? ` (${excludedDisbCount} personal-time note(s) excluded per Cachia v Hanes)`
          : ''
      }`
    );
  }

  const objections = extras?.objections ?? [];
  if (objections.length > 0) {
    lines.push(
      '',
      '16. OPPOSING AFFIDAVIT OBJECTIONS SCHEDULE',
      '--------------------------------------------------------------------------------',
      ...objections.map(
        (o, idx) =>
          `${idx + 1}. [${o.status}] ${o.opposingDocument} (${o.paragraphRef}) — ${o.ground}\n   Quoted Passage: "${o.quotedPassage}"\n   Basis & Ruling Sought: ${o.basisAndRulingSought}`
      )
    );
  }

  lines.push(
    '',
    'PRIVILEGE NOTE (Evidence Act s 131): Without-prejudice settlement & Calderbank drafts are intentionally excluded from this Court Book pack.',
    `State Legal Assistance: ${jur.legalAidName} — ${jur.legalAidPhone} (${jur.legalAidHours})`,
    '================================================================================'
  );

  return lines.join('\n');
}

