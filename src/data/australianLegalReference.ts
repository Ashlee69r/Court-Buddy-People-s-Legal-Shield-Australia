import { JurisdictionCode } from '../types/legal';

export interface ProofElementDefinition {
  id: string;
  label: string;
  statutoryRef: string;
  proofGuidance: string;
}

export interface ProofMatrixTemplate {
  id: string;
  title: string;
  category: string;
  overview: string;
  elements: ProofElementDefinition[];
}

export const PROOF_MATRIX_TEMPLATES: ProofMatrixTemplate[] = [
  {
    id: 'tenancy-repairs-rent-reduction',
    title: 'Tenancy: Repairs, Mould & Rent Reduction',
    category: 'Tenancy & Residential',
    overview:
      'Elements commonly required by NCAT, VCAT, QCAT, SACAT, ACAT, and Magistrates Courts to award rent abatement or compensation for unaddressed repairs.',
    elements: [
      {
        id: 'ten-lease',
        label: 'Valid Residential Tenancy Agreement & Rent Rate',
        statutoryRef: 'Residential Tenancies Act (State/Territory)',
        proofGuidance: 'Signed lease agreement showing weekly rent, start date, and landlord/agent details.',
      },
      {
        id: 'ten-defect',
        label: 'Existence & Severity of Defect / Loss of Amenity',
        statutoryRef: 'Landlord Obligation to Provide & Maintain Premises in Reasonable Repair',
        proofGuidance: 'Dated photographs, moisture readings, licensed tradesperson or council inspection report.',
      },
      {
        id: 'ten-notice',
        label: 'Written Notice Given to Landlord / Managing Agent',
        statutoryRef: 'Tenant Duty to Notify of Repair Need Promptly',
        proofGuidance: 'Timestamped emails, maintenance portal tickets, or SMS showing exact date landlord was notified.',
      },
      {
        id: 'ten-delay',
        label: 'Failure to Carry Out Repairs Within a Reasonable Time',
        statutoryRef: 'Breach of Statutory Repair Covenant',
        proofGuidance: 'Follow-up emails showing reasonable access offered and prolonged inaction or failed patch-ups.',
      },
      {
        id: 'ten-quantum',
        label: 'Proportional Rent Reduction & Quantified Financial Loss',
        statutoryRef: 'Compensation / Rent Reduction Jurisdiction',
        proofGuidance: 'Room-percentage calculation of unusable area, rent ledger, plus receipts for damaged goods or power costs.',
      },
    ],
  },
  {
    id: 'tenancy-bond-recovery',
    title: 'Tenancy: Rental Bond Return & Disputed Deductions',
    category: 'Tenancy & Residential',
    overview:
      'Core elements to defeat unfair end-of-lease cleaning, repainting, or fair wear-and-tear bond claims.',
    elements: [
      {
        id: 'bond-lodged',
        label: 'Bond Amount Lodged & Bond Number',
        statutoryRef: 'Rental Bond Lodgement Record',
        proofGuidance: 'Official Bond Authority receipt (RBO / RTBA / RTA / Bond Administrator) and lease copy.',
      },
      {
        id: 'bond-ingoing',
        label: 'Ingoing vs. Outgoing Condition Comparison',
        statutoryRef: 'Condition Report Evidentiary Presumption',
        proofGuidance: 'Signed ingoing condition report, entry photos, and timestamped exit photos/walkthrough video.',
      },
      {
        id: 'bond-clean',
        label: 'Premises Returned Reasonably Clean (Fair Wear & Tear)',
        statutoryRef: 'Statutory Fair Wear & Tear Exemption',
        proofGuidance: 'End-of-lease cleaning invoice, carpet steam receipt, and key return confirmation.',
      },
      {
        id: 'bond-depreciation',
        label: 'Challenge to Landlord Quotes / Depreciation (Betterment)',
        statutoryRef: 'ATO Effective Life & Duty to Mitigate Loss',
        proofGuidance: 'Proof of age of carpet/paint and evidence showing landlord claims exceed actual depreciated loss.',
      },
    ],
  },
  {
    id: 'contract-unpaid-debt',
    title: 'Civil Debt & Breach of Contract / Unpaid Invoice',
    category: 'Civil Debt & Contract',
    overview:
      'Standard Australian common-law contract and debt recovery elements for Local / Magistrates Court and small-claims tribunals.',
    elements: [
      {
        id: 'debt-agreement',
        label: 'Binding Agreement (Offer, Acceptance & Agreed Price)',
        statutoryRef: 'Contract Law — Formation & Terms',
        proofGuidance: 'Signed contract, accepted written quote, purchase order, or email chain confirming price/scope.',
      },
      {
        id: 'debt-performance',
        label: 'Performance of Obligations / Delivery of Goods or Services',
        statutoryRef: 'Entitlement to Payment on Performance',
        proofGuidance: 'Completion photos, delivery dockets, timesheets, or client sign-off messages.',
      },
      {
        id: 'debt-invoice',
        label: 'Tax Invoice Issued & Payment Due Date Passed',
        statutoryRef: 'Breach by Non-Payment',
        proofGuidance: 'Dated invoice sent to correct billing email/entity with clear payment terms.',
      },
      {
        id: 'debt-demand',
        label: 'Pre-Action Letter of Demand & Unpaid Balance',
        statutoryRef: 'Genuine Steps / Pre-Action Protocol',
        proofGuidance: 'Letter of demand, bank statement showing non-receipt, and calculation of any statutory interest.',
      },
    ],
  },
  {
    id: 'acl-consumer-guarantee',
    title: 'Australian Consumer Law (ACL) — Major Failure & Refund',
    category: 'Consumer & Tribunal',
    overview:
      'Elements under Schedule 2 of the Competition and Consumer Act 2010 (Cth) for faulty goods, vehicles, or substandard services.',
    elements: [
      {
        id: 'acl-consumer',
        label: 'Consumer Purchase in Trade or Commerce',
        statutoryRef: 'ACL s 3 (Definition of Consumer)',
        proofGuidance: 'Tax invoice, receipt, warranty card, or bank transfer showing purchase from an Australian business.',
      },
      {
        id: 'acl-breach',
        label: 'Failure to Meet Consumer Guarantee (Acceptable Quality / Due Care)',
        statutoryRef: 'ACL ss 54, 55, 60 & 61',
        proofGuidance: 'Independent mechanic/technician report, diagnostic log, photos, or video of the defect.',
      },
      {
        id: 'acl-major',
        label: 'Major Failure Test (Would Reasonable Consumer Have Bought It?)',
        statutoryRef: 'ACL s 260 (Goods) / s 268 (Services)',
        proofGuidance: 'Evidence showing defect is unsafe, substantially unfit, or could not be remedied within a reasonable time.',
      },
      {
        id: 'acl-rejection',
        label: 'Notice of Rejection / Refund Request & Consequential Loss',
        statutoryRef: 'ACL ss 259, 263 & 267',
        proofGuidance: 'Written email rejecting goods/services, supplier refusal, and receipts for foreseeable consequential costs.',
      },
    ],
  },
  {
    id: 'fairwork-underpayment',
    title: 'Employment: Unpaid Wages, Super & Award Underpayment',
    category: 'Employment & Workplace',
    overview:
      'Core proof elements for Federal Circuit and Family Court (Small Claims) or Fair Work Ombudsman / Commission disputes.',
    elements: [
      {
        id: 'fw-employment',
        label: 'Employment Relationship & Applicable Modern Award / Classification',
        statutoryRef: 'Fair Work Act 2009 (Cth) ss 45, 548',
        proofGuidance: 'Employment contract, onboarding letter, position description, and applicable Award classification level.',
      },
      {
        id: 'fw-hours',
        label: 'Actual Hours, Penalty Shifts & Overtime Worked',
        statutoryRef: 'Fair Work Act s 535 (Employer Record-Keeping & Reverse Onus s 557C)',
        proofGuidance: 'Rosters, clock-in logs, work emails/texts, Google Maps timeline, or contemporaneous diary.',
      },
      {
        id: 'fw-paid',
        label: 'Actual Amounts Paid vs. Award Minimums',
        statutoryRef: 'National Employment Standards & Award Pay Guide',
        proofGuidance: 'Payslips, bank deposit statements, and line-by-line shortfall spreadsheet.',
      },
      {
        id: 'fw-demand',
        label: 'Written Request to Employer & Unresolved Shortfall',
        statutoryRef: 'Fair Work Act s 548 Small Claims Pre-Filing',
        proofGuidance: 'Email to payroll/director setting out the calculation and their refusal or silence.',
      },
    ],
  },
  {
    id: 'neighbourhood-fencing',
    title: 'Neighbourhood: Dividing Fence, Tree Damage or Nuisance',
    category: 'Consumer & Tribunal',
    overview:
      'Elements for Australian state Dividing Fences Acts and local property nuisance / water runoff disputes.',
    elements: [
      {
        id: 'nbr-ownership',
        label: 'Adjoining Land Ownership & Boundary Location',
        statutoryRef: 'State Dividing Fences Act / Title Search',
        proofGuidance: 'Title search, rates notice, and survey plan or clear aerial/boundary photographs.',
      },
      {
        id: 'nbr-notice',
        label: 'Formal Fencing Notice / Written Notice of Damage Served',
        statutoryRef: 'Statutory Fencing Notice (30-Day Requirement)',
        proofGuidance: 'Copy of signed statutory Fencing Notice with at least 2 written quotes and proof of service.',
      },
      {
        id: 'nbr-need',
        label: 'Insufficient Fence / Causation of Tree or Water Damage',
        statutoryRef: 'Sufficient Dividing Fence Standard',
        proofGuidance: 'Dated photos of collapse/damage, arborist or builder report establishing cause.',
      },
      {
        id: 'nbr-quotes',
        label: 'Reasonable Repair Cost & Contribution Split',
        statutoryRef: 'Equal Contribution Principle (50/50 unless damage caused by one party)',
        proofGuidance: 'Itemised licensed contractor quotes showing standard sufficient fence vs. optional upgrades.',
      },
    ],
  },
  {
    id: 'family-property-2025',
    title: 'Family Law Property, Economic Abuse & Companion Animals (10 June 2025 Reforms)',
    category: 'Family & Parenting',
    overview:
      'Structured around the Family Law Amendment Act 2024 (Cth) (commenced 10 June 2025): codified property steps, statutory Duty of Financial Disclosure, economic/financial abuse (s 4AB), and companion animal (pet) welfare criteria.',
    elements: [
      {
        id: 'fla-disclosure',
        label: 'Full & Frank Financial Disclosure (Assets, Liabilities, Super & Wastage)',
        statutoryRef: 'Family Law Act 1975 (Cth) — Statutory Duty of Financial Disclosure (in force 10 June 2025)',
        proofGuidance:
          'Recent bank/mortgage/credit statements, 3 years tax returns, superannuation balance statements, property valuations, and proof of any hidden assets or asset wastage.',
      },
      {
        id: 'fla-just-equitable',
        label: 'Just & Equitable Threshold & Net Asset Pool Balance Sheet',
        statutoryRef: 'Family Law Act 1975 (Cth) s 79(2) / s 90SM(3)',
        proofGuidance:
          'Joint or draft Balance Sheet listing real estate, vehicles, super, business interests, and debts showing why altering legal title is just and equitable.',
      },
      {
        id: 'fla-contributions',
        label: 'Financial, Non-Financial & Homemaker / Parenting Contributions',
        statutoryRef: 'Family Law Act 1975 (Cth) s 79(4) / s 90SM(4)',
        proofGuidance:
          'Initial deposit records, mortgage payments, renovation invoices, and contemporaneous evidence of primary caregiving or unpaid domestic contributions.',
      },
      {
        id: 'fla-fv-economic',
        label: 'Economic Impact of Family Violence & Financial Abuse (s 4AB)',
        statutoryRef: 'Family Law Act 1975 (Cth) s 4AB & s 79/s 90SM (2025 Reforms)',
        proofGuidance:
          'Evidence of restricted access to funds, coerced or unauthorised debt in your name, dowry abuse, prevented employment, or ongoing medical/counselling costs affecting contributions or future needs.',
      },
      {
        id: 'fla-pets-future',
        label: 'Future Needs (Care of Children / Health) & Companion Animal Welfare',
        statutoryRef: 'Family Law Act 1975 (Cth) — Future Needs & Companion Animals Criteria (10 June 2025)',
        proofGuidance:
          'Income disparity, child care costs, health reports; for family pets, vet/microchip records, primary daily care proof, emotional bond with children, and any evidence of animal abuse or threats.',
      },
    ],
  },
  {
    id: 'privacy-tort-2025',
    title: 'Serious Invasion of Privacy — Statutory Tort (Privacy Act Sch 2, 10 June 2025)',
    category: 'Personal Safety / Intervention',
    overview:
      'Australia’s national civil cause of action for individuals (commenced 10 June 2025). Actionable per se (no financial loss required) against individuals, corporations, or government bodies within 1 year of awareness / 3 years max.',
    elements: [
      {
        id: 'priv-act',
        label: 'Intrusion Upon Seclusion OR Misuse of Private Information',
        statutoryRef: 'Privacy Act 1988 (Cth) Sch 2 cl 7(1)(a) (Truth is NOT a defence)',
        proofGuidance:
          'Evidence of covert filming/listening, entering private space, or doxxing/leaking private images, medical, or personal records without consent.',
      },
      {
        id: 'priv-expectation',
        label: 'Reasonable Expectation of Privacy in All Circumstances',
        statutoryRef: 'Privacy Act 1988 (Cth) Sch 2 cl 7(1)(b) & cl 7(5)',
        proofGuidance:
          'Proof that the space or information was private (home/private chat/confidential record), taking into account means used, cultural context, and whether it was already public.',
      },
      {
        id: 'priv-fault',
        label: 'Intentional or Reckless Conduct (Mere Negligence Insufficient)',
        statutoryRef: 'Privacy Act 1988 (Cth) Sch 2 cl 7(1)(c)',
        proofGuidance:
          'Messages, admissions, repeated behaviour, or refusal to delete after notice showing deliberate or reckless disregard for privacy.',
      },
      {
        id: 'priv-serious',
        label: 'Objective Seriousness & Emotional Distress / Harm (Actionable Per Se)',
        statutoryRef: 'Privacy Act 1988 (Cth) Sch 2 cl 7(1)(d) & cl 7(2)',
        proofGuidance:
          'Show why an ordinary person would view the invasion as serious (sensitivity of data, scale of sharing, malicious motive). Medical/counselling notes assist damages but are not mandatory.',
      },
      {
        id: 'priv-public-interest',
        label: 'Public Interest Outweighs Countervailing Interests & No Valid Defence',
        statutoryRef: 'Privacy Act 1988 (Cth) Sch 2 cl 7(1)(e) & Defences (Consent / Lawful Authority)',
        proofGuidance:
          'Confirm no express/implied consent, no statutory/police authorisation, and that privacy protection outweighs any claimed freedom of expression.',
      },
    ],
  },
  {
    id: 'defamation-stage2-2025',
    title: 'Defamation & Online Publication (Uniform Defamation Acts Stage 1 & Stage 2)',
    category: 'Civil Debt & Contract',
    overview:
      'Elements for Australian defamation claims including mandatory Concerns Notice, Serious Harm threshold (s 10A/10B), Stage 2 digital intermediary 7-day takedown rules, and absolute privilege for police reports.',
    elements: [
      {
        id: 'def-pub',
        label: 'Publication to Third Parties & Clear Identification of Plaintiff',
        statutoryRef: 'Uniform Defamation Acts & Stage 2 Digital Intermediary Provisions (2024–2026)',
        proofGuidance:
          'Timestamped screenshots/URLs, archived web pages, witness confirmations that third parties read the post and identified you.',
      },
      {
        id: 'def-concerns',
        label: 'Mandatory Concerns Notice Served & 28-Day Offer to Make Amends Window',
        statutoryRef: 'Uniform Defamation Acts s 12A (Mandatory Pre-Litigation Notice)',
        proofGuidance:
          'Copy of formal Concerns Notice specifying exact imputations, location of post, and serious harm, plus proof of service (and 7-day written complaint notice for digital page hosts).',
      },
      {
        id: 'def-serious-harm',
        label: 'Actual or Likely Serious Harm to Reputation (Threshold Requirement)',
        statutoryRef: 'Uniform Defamation Acts s 10A / s 10B (Serious Harm Element)',
        proofGuidance:
          'Reach/view counts, grapevine effect evidence, lost clients/employment/contracts, or third-party messages showing genuine serious reputational damage.',
      },
      {
        id: 'def-rebut-defences',
        label: 'Anticipating Defences & Stage 2 Exemptions (Truth, Opinion, Police Privilege)',
        statutoryRef: 'Stage 2 Part A (7-Day Host Safe Harbour) & Part B (Police Report Absolute Privilege)',
        proofGuidance:
          'Documents disproving truth/justification, confirming the post was not a protected report to police, and showing an online page host failed to remove content within 7 days of written complaint.',
      },
      {
        id: 'def-remedies',
        label: 'Damages, Apology / Correction & Non-Party Takedown Order',
        statutoryRef: 'Uniform Defamation Acts — Remedies & Non-Party Digital Takedown Orders',
        proofGuidance:
          'Economic loss evidence, hurt feelings/aggravation (refusal to apologise), and exact URLs needed for a court takedown order (note SA/WA partial Stage 2 differences).',
      },
    ],
  },
];

export interface StateTenancyReformSpec {
  jurisdiction: JurisdictionCode;
  noGroundsStatus: string;
  rentIncreaseCap: string;
  rentIncreaseNotice: string;
  key2025_2026Highlight: string;
  statuteRef: string;
}

export const STATE_TENANCY_REFORM_RULES: Record<JurisdictionCode, StateTenancyReformSpec> = {
  NSW: {
    jurisdiction: 'NSW',
    noGroundsStatus: 'Banned (from 19 May 2025 — fixed & periodic leases require valid statutory ground + proof)',
    rentIncreaseCap: 'Once every 12 months (all lease types)',
    rentIncreaseNotice: '60 days written notice',
    key2025_2026Highlight: 'Pet requests automatically approved if landlord does not respond within 21 days; fee-free rent payment option mandatory.',
    statuteRef: 'Residential Tenancies Amendment Act 2024 (NSW)',
  },
  VIC: {
    jurisdiction: 'VIC',
    noGroundsStatus: 'Banned (expanded 25 Nov 2025 — no-fault evictions at end of fixed term prohibited)',
    rentIncreaseCap: 'Once every 12 months',
    rentIncreaseNotice: '90 days written notice (increased from 60 days on 25 Nov 2025)',
    key2025_2026Highlight: 'Strict minimum rental standards (fixed heating, blind cord safety anchors) & rent bidding prohibited.',
    statuteRef: 'Residential Tenancies Act 1997 (Vic) & 2025 Reforms',
  },
  QLD: {
    jurisdiction: 'QLD',
    noGroundsStatus: 'Restricted to prescribed statutory grounds',
    rentIncreaseCap: 'Once every 12 months — ATTACHED TO THE PROPERTY (changing tenants does not reset the clock)',
    rentIncreaseNotice: '2 months (60 days) written notice',
    key2025_2026Highlight: 'Rent bidding strictly outlawed (fixed advertised price mandatory); 48-hour entry notice; standard application form.',
    statuteRef: 'Residential Tenancies and Rooming Accommodation Act 2008 (Qld) (Stage 2 Reforms)',
  },
  WA: {
    jurisdiction: 'WA',
    noGroundsStatus: 'Statutory reform pathway underway to abolish no-grounds terminations',
    rentIncreaseCap: 'Once every 12 months (fixed & periodic)',
    rentIncreaseNotice: '60 days written notice',
    key2025_2026Highlight: 'Rent bidding strictly banned; pet & minor modification requests default-approved after 14 days ($350 max pet bond).',
    statuteRef: 'Residential Tenancies Amendment Act 2024 (WA)',
  },
  SA: {
    jurisdiction: 'SA',
    noGroundsStatus: 'Regulated prescribed grounds (e.g. formal sales agency agreement requiring vacant possession)',
    rentIncreaseCap: 'Once every 12 months',
    rentIncreaseNotice: '60 days written notice',
    key2025_2026Highlight: 'Mandatory statewide standardised rental application form (Form A1) effective 1 January 2026 protecting applicant privacy.',
    statuteRef: 'Residential Tenancies Act 1995 (SA) & 2025–2026 Regulations',
  },
  TAS: {
    jurisdiction: 'TAS',
    noGroundsStatus: 'Fixed-term & periodic notice rules governed by Residential Tenancy Act 1997 (Tas)',
    rentIncreaseCap: 'Once every 12 months',
    rentIncreaseNotice: '60 days written notice',
    key2025_2026Highlight: 'Bond disputes managed through MyBond / Residential Tenancy Commissioner; verify minimum premises standards.',
    statuteRef: 'Residential Tenancy Act 1997 (Tas)',
  },
  ACT: {
    jurisdiction: 'ACT',
    noGroundsStatus: 'No-cause evictions abolished (valid prescribed statutory grounds mandatory)',
    rentIncreaseCap: 'Once every 12 months + CPI-linked prescribed maximum formula (110% of Canberra rent CPI)',
    rentIncreaseNotice: '8 weeks written notice',
    key2025_2026Highlight: 'Strongest rent-increase ceiling formula in Australia; ACAT approval required for increases above prescribed CPI cap.',
    statuteRef: 'Residential Tenancies Act 1997 (ACT)',
  },
  NT: {
    jurisdiction: 'NT',
    noGroundsStatus: 'Governed by Residential Tenancies Act 1999 (NT) statutory notice periods',
    rentIncreaseCap: 'Once every 6–12 months per lease terms (verify current NT gazetted rules)',
    rentIncreaseNotice: '30 days written notice',
    key2025_2026Highlight: 'NTCAT hears residential tenancy disputes up to $25,000; check bond & pet consent notice rules.',
    statuteRef: 'Residential Tenancies Act 1999 (NT)',
  },
  FED: {
    jurisdiction: 'FED',
    noGroundsStatus: 'Governed by State/Territory Residential Tenancies legislation where the property is located',
    rentIncreaseCap: 'Once every 12 months across almost all Australian states & territories',
    rentIncreaseNotice: '60–90 days written notice depending on state (90 days in VIC from Nov 2025)',
    key2025_2026Highlight: 'Select your State/Territory jurisdiction in Case Intake to view exact state tribunal & tenancy reform protections.',
    statuteRef: 'National Cabinet "A Better Deal for Renters" Framework (2025–2026)',
  },
};

export interface SurveillanceRuleSpec {
  jurisdiction: JurisdictionCode;
  statute: string;
  consentModel: 'All-Party Consent (Strict)' | 'One-Party Consent (Own Conversation)';
  summary: string;
  lawfulInterestException: string;
  courtroomTip: string;
}

export const SURVEILLANCE_RECORDING_RULES: Record<JurisdictionCode, SurveillanceRuleSpec> = {
  NSW: {
    jurisdiction: 'NSW',
    statute: 'Surveillance Devices Act 2007 (NSW) s 7',
    consentModel: 'All-Party Consent (Strict)',
    summary:
      'In NSW it is generally an offence to record a private conversation without the consent of all principal parties.',
    lawfulInterestException:
      'Exception (s 7(3)(b)): A participant may record without consent ONLY if reasonably necessary for the protection of their lawful interests (or not made for communicating/publishing).',
    courtroomTip:
      'Before relying on a covert NSW recording, prepare to explain why it was reasonably necessary to protect your lawful interests (e.g., documented threats or serious dispute), and check Evidence Act 1995 (NSW) s 138 discretion.',
  },
  VIC: {
    jurisdiction: 'VIC',
    statute: 'Surveillance Devices Act 1999 (VIC) ss 6 & 11',
    consentModel: 'One-Party Consent (Own Conversation)',
    summary:
      'In Victoria, a participant in a private conversation is generally permitted to record it without other parties’ consent.',
    lawfulInterestException:
      'Crucial restriction (s 11): Communicating or publishing a covert recording to third parties is restricted unless reasonably necessary to protect lawful interests or in legal proceedings.',
    courtroomTip:
      'File a clean verbatim transcript alongside the raw audio file, state who is speaking at each timestamp, and never post private recordings on social media.',
  },
  QLD: {
    jurisdiction: 'QLD',
    statute: 'Invasion of Privacy Act 1971 (QLD) ss 43 & 45',
    consentModel: 'One-Party Consent (Own Conversation)',
    summary:
      'In Queensland, a party to a private conversation may lawfully record it without the knowledge of other participants.',
    lawfulInterestException:
      'Publishing or communicating the recording is restricted under s 45, with exceptions including legal proceedings and protecting lawful interests.',
    courtroomTip:
      'Confirm the date, device used, and that the file has not been edited; QCAT Members prefer short typed transcripts quoting exact timestamps.',
  },
  WA: {
    jurisdiction: 'WA',
    statute: 'Surveillance Devices Act 1998 (WA) s 5',
    consentModel: 'All-Party Consent (Strict)',
    summary:
      'In Western Australia, recording a private conversation generally requires express or implied consent of every principal party.',
    lawfulInterestException:
      'Exception (s 5(3)(d)): Reasonably necessary for the protection of the lawful interests of the recording party.',
    courtroomTip:
      'Keep detailed contemporaneous written notes immediately after calls/meetings as primary admissible evidence if a covert WA recording is challenged.',
  },
  SA: {
    jurisdiction: 'SA',
    statute: 'Surveillance Devices Act 2016 (SA) s 4',
    consentModel: 'All-Party Consent (Strict)',
    summary:
      'In South Australia, all principal parties must generally consent before recording a private conversation.',
    lawfulInterestException:
      'Exception (s 4(2)(a)(ii)): Allowed where reasonably necessary for the protection of the lawful interests of a participant.',
    courtroomTip:
      'Be ready to address both s 4(2) lawful-interest necessity and general judicial discretion if tendering an unconsented recording in SACAT or Magistrates Court.',
  },
  TAS: {
    jurisdiction: 'TAS',
    statute: 'Listening Devices Act 1991 (TAS) s 5',
    consentModel: 'All-Party Consent (Strict)',
    summary:
      'In Tasmania, recording a private conversation generally requires consent of all principal parties.',
    lawfulInterestException:
      'Exception (s 5(3)(b)): Reasonably necessary for the protection of the lawful interests of a party to the conversation.',
    courtroomTip:
      'Prepare a witness statement or affidavit deposing to the conversation from memory alongside any timestamped excerpt.',
  },
  ACT: {
    jurisdiction: 'ACT',
    statute: 'Listening Devices Act 1992 (ACT) s 4',
    consentModel: 'All-Party Consent (Strict)',
    summary:
      'In the ACT, recording a private conversation generally requires consent of all principal parties.',
    lawfulInterestException:
      'Exception (s 4(3)(b)): Permitted if reasonably necessary to protect the lawful interests of the participant.',
    courtroomTip:
      'In ACAT, check procedural directions before filing USB media and always supply a short typed transcript excerpt.',
  },
  NT: {
    jurisdiction: 'NT',
    statute: 'Surveillance Devices Act 2007 (NT) s 11',
    consentModel: 'One-Party Consent (Own Conversation)',
    summary:
      'In the Northern Territory, a participant to a private conversation may generally record it without all-party consent.',
    lawfulInterestException:
      'Communication/publication remains restricted under s 15 unless made in legal proceedings or reasonably necessary to protect lawful interests.',
    courtroomTip:
      'Verify speaker identities, exact date, and device custody in your Affidavit when exhibiting audio or video clips.',
  },
  FED: {
    jurisdiction: 'FED',
    statute: 'Telecommunications (Interception and Access) Act 1979 (Cth) + State SDAs + Evidence Act 1995 (Cth) s 138',
    consentModel: 'All-Party Consent (Strict)',
    summary:
      'Never intercept a telephone line using an inline tap (Commonwealth offence under TIA Act). Recording via external speakerphone is governed by the State/Territory Surveillance Devices Act where you are located.',
    lawfulInterestException:
      'Federal courts assess improperly obtained recordings under Evidence Act 1995 (Cth) s 138 (balancing probative value against impropriety).',
    courtroomTip:
      'Always state in your Affidavit how the recording was made (external device vs. consented call recording) and annex a verbatim transcript with timestamps.',
  },
};

export interface EFilingPortalSpec {
  jurisdiction: JurisdictionCode;
  primaryPortals: Array<{
    name: string;
    scope: string;
    urlDisplay: string;
  }>;
  documentSpecs: {
    paperSize: string;
    margins: string;
    typography: string;
    maxPdfUpload: string;
    namingRule: string;
  };
  indicativeFeeBands: Array<{
    tier: string;
    standardFee: string;
    concessionFee: string;
  }>;
  registryChecklist: string[];
}

export const EFILING_PORTAL_GUIDES: Record<JurisdictionCode, EFilingPortalSpec> = {
  NSW: {
    jurisdiction: 'NSW',
    primaryPortals: [
      {
        name: 'NSW Online Registry',
        scope: 'Local Court (Small Claims & General), District Court, Supreme Court',
        urlDisplay: 'onlineregistry.lawlink.nsw.gov.au',
      },
      {
        name: 'NCAT Online',
        scope: 'Tenancy, Consumer & Commercial, Strata & Guardianship Divisions',
        urlDisplay: 'ncat.nsw.gov.au',
      },
    ],
    documentSpecs: {
      paperSize: 'A4 Portrait (210 × 297 mm)',
      margins: 'Minimum 20–25 mm left binding margin (UCPR r 4.3)',
      typography: '11–12 pt legible serif or sans-serif; double or 1.5 line spacing; numbered paragraphs',
      maxPdfUpload: 'Typically 5 MB – 30 MB per PDF (searchable PDF/A preferred; flatten scans)',
      namingRule: 'FileNo_DocumentType_PartyName_YYYYMMDD.pdf (no special symbols)',
    },
    indicativeFeeBands: [
      { tier: 'NCAT Consumer / Tenancy Application', standardFee: '~$56 – $116', concessionFee: '~$14 – $29 (Concession)' },
      { tier: 'Local Court Small Claims (≤ $20,000)', standardFee: '~$115 – $175', concessionFee: 'Eligible for full/partial waiver' },
      { tier: 'Local Court General Division ($20k – $100k)', standardFee: '~$335+', concessionFee: 'Hardship / Legal Aid postponement' },
    ],
    registryChecklist: [
      'Confirm UCPR Form version number matches current NSW Courts website.',
      'Have Affidavit & Annexure Certificates signed before a NSW JP or solicitor before scanning.',
      'Serve sealed/stamped copies on the opposing party and record receipt in Service Log.',
    ],
  },
  VIC: {
    jurisdiction: 'VIC',
    primaryPortals: [
      {
        name: 'VCAT Online / Residential Tenancies Hub',
        scope: 'VCAT Residential Tenancies, Civil Claims, Building & Property',
        urlDisplay: 'vcat.vic.gov.au',
      },
      {
        name: 'RedCrest / CMS Portal (Magistrates’ & Supreme Court)',
        scope: 'Magistrates’ Court Civil, County Court & Supreme Court of Victoria',
        urlDisplay: 'mcv.vic.gov.au / redcrest.com.au',
      },
    ],
    documentSpecs: {
      paperSize: 'A4 Portrait',
      margins: '25 mm margins all sides; clear top-right space for court seal',
      typography: '12 pt font, 1.5 spacing, sequentially numbered paragraphs & consecutive page numbers',
      maxPdfUpload: 'Usually 10 MB – 25 MB per file (combine exhibits into one indexed PDF where directed)',
      namingRule: 'CaseNo_Applicant_Affidavit_YYYYMMDD.pdf',
    },
    indicativeFeeBands: [
      { tier: 'VCAT Residential Tenancies (Bond / Repairs)', standardFee: '$0 – ~$70', concessionFee: '$0 (Health Care / Pension Card)' },
      { tier: 'VCAT Civil Claims (Tiered by Claim Value)', standardFee: '~$72 – $600+', concessionFee: 'Automatic waiver for eligible cardholders' },
      { tier: 'Magistrates’ Court Civil Complaint', standardFee: '~$160 – $650+', concessionFee: 'Fee waiver application available' },
    ],
    registryChecklist: [
      'Under Oaths and Affirmations Act 2018 (Vic), each annexure must have a signed certificate of exhibit.',
      'Check VCAT directions order for exact date to email evidence bundle to both VCAT and the other party.',
      'Include a 1-page Summary of Claim / Scott Schedule at the front of civil claim packs.',
    ],
  },
  QLD: {
    jurisdiction: 'QLD',
    primaryPortals: [
      {
        name: 'QCAT Online Services (QCase)',
        scope: 'Minor Civil Disputes (≤ $25,000), Residential Tenancy, Consumer & Fencing',
        urlDisplay: 'qcat.qld.gov.au',
      },
      {
        name: 'Queensland Courts eLodgement',
        scope: 'Magistrates, District & Supreme Courts of Queensland',
        urlDisplay: 'courts.qld.gov.au',
      },
    ],
    documentSpecs: {
      paperSize: 'A4 Portrait',
      margins: 'Minimum 20–25 mm margins (UCPR 1999 Qld Ch 22)',
      typography: '11–12 pt legible typeface, single-sided when printed for registry counter',
      maxPdfUpload: 'Typically 10 MB – 20 MB per document',
      namingRule: 'MCD1234-26_Applicant_Statement_YYYYMMDD.pdf',
    },
    indicativeFeeBands: [
      { tier: 'QCAT Minor Civil Dispute (≤ $500 to $25,000)', standardFee: '~$30 – $367', concessionFee: 'Form 49 Financial Hardship Waiver' },
      { tier: 'Magistrates Court Claim', standardFee: '~$220 – $700+', concessionFee: 'Fee reduction available for eligible applicants' },
    ],
    registryChecklist: [
      'For QCAT tenancy disputes, confirm whether RTA Dispute Resolution (Notice of Unresolved Dispute) is required first.',
      'Verify Form 46 Affidavit & Form 47 Certificate of Exhibit format before JP witnessing.',
      'Bring 3 printed copies to QCAT hearings (Member, Opposing Party, Yourself).',
    ],
  },
  WA: {
    jurisdiction: 'WA',
    primaryPortals: [
      {
        name: 'eCourts Portal of Western Australia',
        scope: 'Magistrates Court of WA (Minor Case ≤ $10,000 & General Procedure), District & Supreme Courts',
        urlDisplay: 'ecourts.justice.wa.gov.au',
      },
      {
        name: 'SAT Online (eCourts)',
        scope: 'State Administrative Tribunal (Strata, Commercial, Guardianship)',
        urlDisplay: 'sat.justice.wa.gov.au',
      },
    ],
    documentSpecs: {
      paperSize: 'A4 Portrait',
      margins: '25 mm left/right margins; page numbering at bottom centre/right',
      typography: '12 pt legible font; Affidavit sworn under Oaths, Affidavits and Statutory Declarations Act 2005 (WA)',
      maxPdfUpload: 'Typically 10 MB – 20 MB PDF via eCourts Portal',
      namingRule: 'MatterNo_Party_Document_YYYYMMDD.pdf',
    },
    indicativeFeeBands: [
      { tier: 'Magistrates Court Minor Case Claim (≤ $10,000)', standardFee: '~$145 – $215', concessionFee: 'Eligible individual fee reduction (~$100 cap)' },
      { tier: 'Residential Tenancy Application (Magistrates Court)', standardFee: '~$80', concessionFee: 'Eligible individual reduction available' },
    ],
    registryChecklist: [
      'Confirm whether your claim fits Minor Case (≤ $10,000, generally no lawyers without consent) or General Procedure.',
      'Ensure each witness statement/affidavit is signed before an authorised WA witness.',
      'Upload PDFs without password encryption so eCourts can stamp them automatically.',
    ],
  },
  SA: {
    jurisdiction: 'SA',
    primaryPortals: [
      {
        name: 'CourtSA Portal',
        scope: 'Magistrates Court of South Australia (Minor Civil ≤ $12,000 & General), District & Supreme Courts',
        urlDisplay: 'courtsa.courts.sa.gov.au',
      },
      {
        name: 'SACAT Online',
        scope: 'South Australian Civil and Administrative Tribunal (Tenancies, Guardianship)',
        urlDisplay: 'sacat.sa.gov.au',
      },
    ],
    documentSpecs: {
      paperSize: 'A4 Portrait',
      margins: '25 mm binding margin; Uniform Civil Rules 2020 (SA) formatting',
      typography: '11–12 pt legible font; sequentially numbered paragraphs and exhibit tabs',
      maxPdfUpload: '10 MB – 25 MB per file (unencrypted PDF)',
      namingRule: 'ActionNo_Applicant_Affidavit_YYYYMMDD.pdf',
    },
    indicativeFeeBands: [
      { tier: 'SACAT Residential Tenancy Application', standardFee: '~$85', concessionFee: 'Concession / Hardship waiver available' },
      { tier: 'Magistrates Court Minor Civil Action (≤ $12,000)', standardFee: '~$165', concessionFee: 'Remission / deferral on financial hardship' },
    ],
    registryChecklist: [
      'Check Uniform Civil Rules 2020 (SA) pre-action Notice of Claim requirement (Form P1 / 21 days) before commencing civil actions.',
      'Keep proof of service of pre-action notice to protect yourself on costs.',
      'Upload documents to SACAT/CourtSA at least 3–5 business days before hearing.',
    ],
  },
  TAS: {
    jurisdiction: 'TAS',
    primaryPortals: [
      {
        name: 'Magistrates Court of Tasmania (Civil Registry / Email Filing)',
        scope: 'Minor Civil Claims (≤ $5,000) & Civil Division (≤ $50,000)',
        urlDisplay: 'magistratescourt.tas.gov.au',
      },
      {
        name: 'TASCAT Online',
        scope: 'Tasmanian Civil and Administrative Tribunal',
        urlDisplay: 'tascat.tas.gov.au',
      },
    ],
    documentSpecs: {
      paperSize: 'A4 Portrait',
      margins: '25 mm left margin; clear heading block with Registry location',
      typography: '11–12 pt serif/sans-serif, 1.5 spacing',
      maxPdfUpload: 'Check registry email size limit (~10 MB per email)',
      namingRule: 'FileNo_Party_Document_YYYYMMDD.pdf',
    },
    indicativeFeeBands: [
      { tier: 'Minor Civil Claim (≤ $5,000)', standardFee: '~$140', concessionFee: 'Fee waiver / reduction for hardship' },
      { tier: 'Residential Tenancy Commissioner Dispute', standardFee: '$0 (Bond/Repairs)', concessionFee: '$0' },
    ],
    registryChecklist: [
      'Confirm whether Residential Tenancy Commissioner handles your dispute before applying to Magistrates Court.',
      'Prepare proof of service affidavit for every served claim or witness summons.',
    ],
  },
  ACT: {
    jurisdiction: 'ACT',
    primaryPortals: [
      {
        name: 'ACAT Online',
        scope: 'ACT Civil and Administrative Tribunal (Civil Disputes ≤ $25,000, Tenancy, Strata)',
        urlDisplay: 'acat.act.gov.au',
      },
      {
        name: 'ACT Courts eLodgment',
        scope: 'ACT Magistrates Court & Supreme Court',
        urlDisplay: 'courts.act.gov.au',
      },
    ],
    documentSpecs: {
      paperSize: 'A4 Portrait',
      margins: '20–25 mm margins; paginated bundle with index',
      typography: '11–12 pt legible font; numbered paragraphs',
      maxPdfUpload: 'Typically 10 MB – 20 MB per PDF',
      namingRule: 'ACATNo_Applicant_Bundle_YYYYMMDD.pdf',
    },
    indicativeFeeBands: [
      { tier: 'ACAT Civil Dispute (≤ $3,000 to $25,000)', standardFee: '~$85 – $610', concessionFee: 'Exemption / hardship waiver available' },
      { tier: 'ACAT Residential Tenancy Application', standardFee: '~$85 – $180', concessionFee: 'Exemption for eligible cardholders' },
    ],
    registryChecklist: [
      'Follow ACAT Timetable Directions strictly for filing witness statements and bundle of documents.',
      'Bring copies for the Member and every party to conference and hearing.',
    ],
  },
  NT: {
    jurisdiction: 'NT',
    primaryPortals: [
      {
        name: 'NTCAT Online',
        scope: 'Northern Territory Civil and Administrative Tribunal (Small Claims ≤ $25,000, Residential Tenancies)',
        urlDisplay: 'ntcat.nt.gov.au',
      },
      {
        name: 'NT Local Court Registry',
        scope: 'Local Court Civil Jurisdiction',
        urlDisplay: 'localcourt.nt.gov.au',
      },
    ],
    documentSpecs: {
      paperSize: 'A4 Portrait',
      margins: '20–25 mm margins; clear exhibit tabs',
      typography: '11–12 pt font, numbered paragraphs',
      maxPdfUpload: 'Usually 10 MB per upload / email',
      namingRule: 'FileNo_Party_Document_YYYYMMDD.pdf',
    },
    indicativeFeeBands: [
      { tier: 'NTCAT Small Claim / Tenancy', standardFee: '~$80 – $200', concessionFee: 'Fee waiver on financial hardship' },
    ],
    registryChecklist: [
      'Serve sealed NTCAT application promptly and file Statutory Declaration / Affidavit of Service.',
      'Confirm remote phone/video attendance permission in advance if outside Darwin/Alice Springs.',
    ],
  },
  FED: {
    jurisdiction: 'FED',
    primaryPortals: [
      {
        name: 'Commonwealth Courts Portal (ComCourts)',
        scope: 'Federal Circuit and Family Court of Australia (FCFCOA) & Federal Court of Australia',
        urlDisplay: 'comcourts.gov.au',
      },
      {
        name: 'Fair Work Commission Online Lodgment Service',
        scope: 'Unfair Dismissal (21-day cap), General Protections, Bullying/Harassment',
        urlDisplay: 'fwc.gov.au',
      },
    ],
    documentSpecs: {
      paperSize: 'A4 Portrait',
      margins: 'Minimum 25 mm margins (Federal Court Rules / FCFCOA Rules)',
      typography: '12 pt legible font, 1.5 line spacing, numbered paragraphs, page numbers on every page',
      maxPdfUpload: 'Typically 30 MB per PDF on ComCourts (unencrypted, searchable PDF)',
      namingRule: 'FileID_Party_DocumentTitle_YYYYMMDD.pdf',
    },
    indicativeFeeBands: [
      { tier: 'Fair Work Commission Application (e.g. Form F2)', standardFee: '~$87', concessionFee: 'Form F80 Fee Waiver (Hardship)' },
      { tier: 'FCFCOA Fair Work Small Claims (≤ $100,000)', standardFee: '~$265 – $410', concessionFee: 'Exemption for concession / financial hardship' },
      { tier: 'Federal Court Originating Application', standardFee: '~$1,600+', concessionFee: 'Exemption / reduced fee ($100) if eligible' },
    ],
    registryChecklist: [
      'Confirm Genuine Steps Statement requirement under Civil Dispute Resolution Act 2011 (Cth) where applicable.',
      'Check strict page/annexure limits in FCFCOA Practice Directions before uploading.',
      'Confirm every PDF has NO password lock or interactive XFA form restrictions before ComCourts upload.',
    ],
  },
};

export interface BenchDrillScenario {
  id: string;
  category: 'Bench Question' | 'Opposing Objection' | 'Procedural Challenge';
  ruleCitation: string;
  speaker: 'Presiding Officer' | 'Opposing Representative';
  prompt: string;
  trapToAvoid: string;
  recommendedResponse: string;
  keyTakeaway: string;
}

export const BENCH_DRILL_SCENARIOS: BenchDrillScenario[] = [
  {
    id: 'drill-orders',
    category: 'Bench Question',
    ruleCitation: 'Threshold Jurisdiction & Relief',
    speaker: 'Presiding Officer',
    prompt:
      'Before we go through your documents, tell me in two sentences: what exact final orders are you asking me to make today, and what is the legal basis?',
    trapToAvoid:
      'Launching into a 10-minute emotional backstory from two years ago without stating the exact dollar sum or orders sought.',
    recommendedResponse:
      '{{SALUTATION}}, I seek the orders set out in my application: {{ORDERS_BRIEF}}. I rely on my {{OATH}} affidavit and the indexed records in my Court Book, particularly {{TOP_EXHIBIT}}.',
    keyTakeaway: 'Lead with the remedy and dollar figure first; facts come second.',
  },
  {
    id: 'drill-hearsay',
    category: 'Opposing Objection',
    ruleCitation: 'Evidence Act s 59 (Hearsay) & s 69 (Business Records)',
    speaker: 'Opposing Representative',
    prompt:
      'Objection! The Applicant is attempting to rely on what a third-party tradesperson or inspector said in a report without calling that person as a witness. That is inadmissible hearsay under section 59.',
    trapToAvoid:
      'Arguing angrily "It’s true! They told me!" or interrupting the opposing lawyer while they are speaking.',
    recommendedResponse:
      '{{SALUTATION}}, I submit the document is admissible as a contemporaneous business record prepared in the ordinary course of a business under section 69 of the Evidence Act, or alternatively—as this is {{FORUM}}—I ask that it be received with appropriate weight. I also rely on my own direct observations recorded in my affidavit.',
    keyTakeaway: 'Pause, address only the Bench, and cite Business Records (s 69) or tribunal informality.',
  },
  {
    id: 'drill-relevance',
    category: 'Opposing Objection',
    ruleCitation: 'Evidence Act s 55 (Relevant Evidence)',
    speaker: 'Opposing Representative',
    prompt:
      'I object to this exhibit on relevance grounds under section 55. It goes to background conduct that has nothing to do with the specific breach pleaded.',
    trapToAvoid:
      'Saying "I just want the Court to see what kind of person they are." Character attacks rarely survive relevance objections.',
    recommendedResponse:
      '{{SALUTATION}}, this exhibit is directly relevant under section 55 because it goes to a fact in issue—specifically notice, chronology, and the exact quantum claimed. It is referenced in my Court Book at {{TOP_EXHIBIT}}.',
    keyTakeaway: 'Tie every exhibit directly to one required legal element (notice, breach, or dollar loss).',
  },
  {
    id: 'drill-late-service',
    category: 'Procedural Challenge',
    ruleCitation: 'Procedural Fairness & Case Management Directions',
    speaker: 'Presiding Officer',
    prompt:
      'The opposing party says they did not receive your supplementary document in time under the timetable orders. Why should I allow you to rely on it today?',
    trapToAvoid:
      'Denying service rules exist or blaming the other party without showing proof of service or explaining lack of prejudice.',
    recommendedResponse:
      '{{SALUTATION}}, I apologise for any inconvenience to {{FORUM}}. I have my Proof of Service log showing when the material was transmitted. The document is short, directly addresses an issue already in dispute, and causes no prejudice—if needed, I have no objection to a brief 10-minute standing down so the other party can review it.',
    keyTakeaway: 'Own any delay calmly, produce your Service Log receipt, and offer a short reading break.',
  },
  {
    id: 'drill-screenshot-auth',
    category: 'Opposing Objection',
    ruleCitation: 'Evidence Act s 48 & s 146 (Electronic Records & Authenticity)',
    speaker: 'Opposing Representative',
    prompt:
      'Objection to the cropped SMS/email screenshots—there is no metadata, no sender phone number visible, and no proof they haven’t been altered.',
    trapToAvoid:
      'Panicking or failing to point out that you are swearing/affirming to their truth on oath.',
    recommendedResponse:
      '{{SALUTATION}}, I have deposed in my {{OATH}} affidavit that I personally sent and received those messages and that the annexure is a true and unaltered printout from my device. I have the original device here in court today if {{FORUM}} or the other party wishes to inspect the native thread.',
    keyTakeaway: 'Always bring the original phone/laptop with full uncropped threads to corroborate screenshots.',
  },
  {
    id: 'drill-settlement-slip',
    category: 'Opposing Objection',
    ruleCitation: 'Evidence Act s 131 (Settlement Privilege)',
    speaker: 'Presiding Officer',
    prompt:
      'Hold on—are you trying to read from a "Without Prejudice" email or mediation discussion? You know you cannot refer to settlement negotiations during the main hearing.',
    trapToAvoid:
      'Trying to finish reading the settlement offer aloud after the Bench stops you.',
    recommendedResponse:
      'My apologies, {{SALUTATION}}. I withdraw that reference immediately and will confine my submissions strictly to open correspondence and the filed Court Book exhibits. I will only raise any Calderbank offer after final orders are made if costs are addressed.',
    keyTakeaway: 'Withdraw immediately when s 131 is raised; never quote mediation or without-prejudice numbers until costs.',
  },
  {
    id: 'drill-jurisdiction-cap',
    category: 'Bench Question',
    ruleCitation: 'Statutory Monetary Cap & Abandonment of Excess',
    speaker: 'Presiding Officer',
    prompt:
      'Your total figures appear close to or above the monetary cap of this division. Are you abandoning any excess above the jurisdictional limit, or seeking a transfer?',
    trapToAvoid:
      'Guessing or insisting the tribunal can ignore its statutory dollar limit.',
    recommendedResponse:
      '{{SALUTATION}}, my itemised Schedule of Claim totals {{CLAIM_TOTAL}}. To the extent any interest or ancillary figure would exceed the statutory limit of {{FORUM}}, I confirm my claim is capped within jurisdiction and I abandon any excess above the statutory threshold.',
    keyTakeaway: 'Know your exact Claim Schedule total and your forum’s statutory dollar ceiling before entering court.',
  },
  {
    id: 'drill-surprise-doc',
    category: 'Procedural Challenge',
    ruleCitation: 'Procedural Fairness (Ambush Material)',
    speaker: 'Opposing Representative',
    prompt:
      'The opposing party hands up a 30-page bundle of fresh documents at the Bar table that was never served on you before today.',
    trapToAvoid:
      'Silently accepting the bundle and trying to argue off the cuff without reading it, or shouting "That’s illegal!"',
    recommendedResponse:
      '{{SALUTATION}}, I object to this material being tendered today. It was not served in accordance with the timetable directions and I have had no opportunity to inspect or respond to it. I ask that it be excluded—or, if {{FORUM}} is minded to admit it, I seek a brief adjournment to review and file brief evidence in reply.',
    keyTakeaway: 'Object politely on procedural fairness grounds and request exclusion or an adjournment to reply.',
  },
];

export interface ForumLimitRule {
  id: string;
  forumName: string;
  division: string;
  monetaryCap: number | null; // null = no general statutory dollar cap
  capSummary: string;
  applicableCategories: string[];
  legalRepRule: string;
  costsPresumption: string;
  excessGuidance: string;
  statuteRef: string;
}

export const JURISDICTION_FORUM_LIMITS: Record<JurisdictionCode, ForumLimitRule[]> = {
  NSW: [
    {
      id: 'nsw-ncat-consumer',
      forumName: 'NCAT — Consumer & Commercial Division',
      division: 'Consumer Claims & Residential Tenancy',
      monetaryCap: 100000,
      capSummary: 'Up to $100,000 (Consumer Claims) · $15,000–$30,000 typical Tenancy/Bond caps (confirm division)',
      applicableCategories: ['Tenancy & Residential', 'Consumer & Australian Consumer Law', 'Civil Debt & Contract'],
      legalRepRule: 'Leave of the Tribunal is generally required for lawyers unless an exception applies (NCAT Act s 45).',
      costsPresumption: 'Parties generally pay their own costs (s 60) unless special circumstances or claim exceeds $30,000.',
      excessGuidance: 'You may abandon excess above the statutory cap to remain in NCAT, or file in NSW Local / District Court.',
      statuteRef: 'Fair Trading Act 1987 (NSW) s 79S; Civil and Administrative Tribunal Act 2013 (NSW)',
    },
    {
      id: 'nsw-local-small',
      forumName: 'NSW Local Court — Small Claims Division',
      division: 'Small Claims Civil Division',
      monetaryCap: 20000,
      capSummary: 'Up to $20,000',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Neighbourhood & Fencing'],
      legalRepRule: 'Informal procedure; parties may be self-represented or represented by a lawyer.',
      costsPresumption: 'Strict capped costs scale applies; losing party generally pays filing/service fees plus capped legal fees only.',
      excessGuidance: 'Claims between $20,001 and $100,000 must be filed in the Local Court General Division (higher costs exposure).',
      statuteRef: 'Local Court Act 2007 (NSW) s 29',
    },
    {
      id: 'nsw-local-general',
      forumName: 'NSW Local Court — General Division',
      division: 'General Civil Division',
      monetaryCap: 100000,
      capSummary: 'Up to $100,000 (up to $120,000 by written consent; Personal Injury capped at $60,000)',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Employment & Workplace'],
      legalRepRule: 'Formal rules of evidence and UCPR pleadings apply strictly.',
      costsPresumption: 'Costs ordinarily follow the event (losing party pays winner’s assessed legal costs).',
      excessGuidance: 'Claims over $100,000 (or $120,000 with consent) proceed to the District Court of NSW (up to $1.25M) or Supreme Court.',
      statuteRef: 'Local Court Act 2007 (NSW) s 29A',
    },
  ],
  VIC: [
    {
      id: 'vic-vcat-small',
      forumName: 'VCAT — Civil Claims & Residential Tenancies List',
      division: 'Small Claims (<$10k) & Civil Claims',
      monetaryCap: 100000,
      capSummary: 'Civil Claims List up to $100,000 (Small Claims <$10,000; Residential Tenancies $40,000; Domestic Building uncapped)',
      applicableCategories: ['Tenancy & Residential', 'Consumer & Australian Consumer Law', 'Civil Debt & Contract'],
      legalRepRule: 'Claims under $10,000 (Small Claims) are typically self-represented unless leave is granted (VCAT Act s 62).',
      costsPresumption: 'Each party bears their own costs (s 109) unless conduct is vexatious or a s 112 settlement offer is beaten.',
      excessGuidance: 'VCAT cannot hear federal jurisdiction matters (e.g. interstate residents — Burns v Corbett); those must go to Magistrates’ Court.',
      statuteRef: 'Victorian Civil and Administrative Tribunal Act 1998 (Vic); Australian Consumer Law and Fair Trading Act 2012',
    },
    {
      id: 'vic-magistrates',
      forumName: 'Magistrates’ Court of Victoria',
      division: 'Civil Jurisdiction (Arbitration <$10,000)',
      monetaryCap: 100000,
      capSummary: 'Up to $100,000 (Claims under $10,000 automatically referred to informal Arbitration)',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Neighbourhood & Fencing'],
      legalRepRule: 'Lawyers permitted; arbitration under $10,000 is designed to be accessible to self-represented litigants.',
      costsPresumption: 'Costs follow the event on the Magistrates’ Court scale.',
      excessGuidance: 'Claims over $100,000 proceed in the County Court or Supreme Court of Victoria.',
      statuteRef: 'Magistrates’ Court Act 1989 (Vic) s 100 & s 102',
    },
  ],
  QLD: [
    {
      id: 'qld-qcat-mcd',
      forumName: 'QCAT — Minor Civil Disputes (MCD)',
      division: 'Minor Debt, Consumer & Tenancy',
      monetaryCap: 25000,
      capSummary: 'Up to $25,000 (Residential Tenancy disputes have no dollar cap; motor vehicle dealers up to $100,000)',
      applicableCategories: ['Tenancy & Residential', 'Consumer & Australian Consumer Law', 'Civil Debt & Contract', 'Neighbourhood & Fencing'],
      legalRepRule: 'Self-representation is mandatory by default unless QCAT grants leave (QCAT Act s 43).',
      costsPresumption: 'Parties pay their own costs (s 100); only filing fee and limited service fee are typically recoverable in MCD.',
      excessGuidance: 'To stay in QCAT MCD, you must formally abandon any excess above $25,000; otherwise file in Magistrates Court.',
      statuteRef: 'Queensland Civil and Administrative Tribunal Act 2009 (Qld) s 11 & Schedule 3',
    },
    {
      id: 'qld-magistrates',
      forumName: 'Magistrates Court of Queensland',
      division: 'Civil Division',
      monetaryCap: 150000,
      capSummary: 'Up to $150,000',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Employment & Workplace'],
      legalRepRule: 'Formal UCPR pleadings and evidence rules apply.',
      costsPresumption: 'Costs follow the event under the Queensland UCPR scale.',
      excessGuidance: 'Claims between $150,001 and $750,000 belong in the District Court of Queensland.',
      statuteRef: 'Magistrates Courts Act 1921 (Qld) s 4',
    },
  ],
  WA: [
    {
      id: 'wa-magistrates-minor',
      forumName: 'Magistrates Court of WA — Minor Case Procedure',
      division: 'Minor Case Claim',
      monetaryCap: 10000,
      capSummary: 'Up to $10,000 (Residential tenancy bond/compensation handled separately in Magistrates Court)',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Tenancy & Residential', 'Neighbourhood & Fencing'],
      legalRepRule: 'Lawyers are generally NOT permitted in Minor Cases without leave of the Court or consent of all parties.',
      costsPresumption: 'Usually limited strictly to filing and service fees unless exceptional circumstances apply.',
      excessGuidance: 'Claims between $10,001 and $75,000 must use the General Procedure (where lawyers and party-party costs apply).',
      statuteRef: 'Magistrates Court (Civil Proceedings) Act 2004 (WA) s 26',
    },
    {
      id: 'wa-magistrates-general',
      forumName: 'Magistrates Court of WA — General Procedure',
      division: 'General Civil Jurisdiction',
      monetaryCap: 75000,
      capSummary: 'Up to $75,000',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Employment & Workplace'],
      legalRepRule: 'Formal pleadings, disclosure, and legal representation permitted.',
      costsPresumption: 'Costs follow the event on the Legal Profession (Magistrates Court) Determination scale.',
      excessGuidance: 'Claims over $75,000 go to the District Court of WA (up to $750,000) or Supreme Court.',
      statuteRef: 'Magistrates Court (Civil Proceedings) Act 2004 (WA) s 6',
    },
  ],
  SA: [
    {
      id: 'sa-magistrates-minor',
      forumName: 'Magistrates Court of SA — Minor Civil Actions',
      division: 'Minor Claims',
      monetaryCap: 12000,
      capSummary: 'Up to $12,000 (Tenancy disputes go to SACAT separately)',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Neighbourhood & Fencing'],
      legalRepRule: 'Lawyers are generally prohibited at trial unless both parties agree or the Court grants leave.',
      costsPresumption: 'Recoverable costs are strictly capped to court fees and limited disbursements.',
      excessGuidance: 'Claims from $12,001 to $100,000 belong in the Magistrates Court General Civil Division.',
      statuteRef: 'Magistrates Court Act 1991 (SA) s 3 & s 38',
    },
    {
      id: 'sa-sacat',
      forumName: 'SACAT — Residential Tenancies & Housing',
      division: 'Tenancy & Administrative Stream',
      monetaryCap: 40000,
      capSummary: 'Up to $40,000 for residential tenancy compensation claims (confirm current limit)',
      applicableCategories: ['Tenancy & Residential'],
      legalRepRule: 'Designed for self-representation; leave required for lawyers in most tenancy hearings.',
      costsPresumption: 'Each party generally bears their own costs.',
      excessGuidance: 'Confirm SACAT jurisdictional coverage before lodging non-tenancy consumer or debt claims.',
      statuteRef: 'Residential Tenancies Act 1995 (SA) s 24',
    },
    {
      id: 'sa-magistrates-general',
      forumName: 'Magistrates Court of SA — General Civil Division',
      division: 'General Civil Jurisdiction',
      monetaryCap: 100000,
      capSummary: 'Up to $100,000',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Employment & Workplace'],
      legalRepRule: 'Formal pleadings, disclosure, and Uniform Civil Rules 2020 (SA) apply.',
      costsPresumption: 'Costs ordinarily follow the event on the Magistrates Court scale.',
      excessGuidance: 'Claims over $100,000 proceed in the District Court or Supreme Court of South Australia.',
      statuteRef: 'Magistrates Court Act 1991 (SA) s 8',
    },
  ],
  TAS: [
    {
      id: 'tas-magistrates-minor',
      forumName: 'Magistrates Court of Tasmania — Minor Civil Claims',
      division: 'Minor Civil Claims Division',
      monetaryCap: 15000,
      capSummary: 'Up to $15,000 (General Civil Division up to $50,000)',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Tenancy & Residential', 'Neighbourhood & Fencing'],
      legalRepRule: 'Informal self-represented procedure; lawyers require leave in Minor Civil Claims.',
      costsPresumption: 'Usually limited to filing fees and disbursements in Minor Civil Claims.',
      excessGuidance: 'Claims between $15,001 and $50,000 proceed in the Magistrates Court Civil Division; above $50,000 in the Supreme Court.',
      statuteRef: 'Magistrates Court (Civil Division) Act 1992 (Tas) s 3 & s 7',
    },
    {
      id: 'tas-magistrates-general',
      forumName: 'Magistrates Court of Tasmania — Civil Division (General)',
      division: 'General Civil Division',
      monetaryCap: 50000,
      capSummary: 'Up to $50,000 (or higher by written consent of both parties)',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Employment & Workplace'],
      legalRepRule: 'Formal pleadings, discovery, and rules of evidence apply.',
      costsPresumption: 'Costs follow the event on the Magistrates Court Civil Division scale.',
      excessGuidance: 'Claims over $50,000 without consent proceed in the Supreme Court of Tasmania.',
      statuteRef: 'Magistrates Court (Civil Division) Act 1992 (Tas) s 7',
    },
  ],
  ACT: [
    {
      id: 'act-acat',
      forumName: 'ACAT — Civil Disputes & Residential Tenancies',
      division: 'Civil Disputes',
      monetaryCap: 25000,
      capSummary: 'Up to $25,000 (Tenancy & Unit Titles disputes may exceed $25,000 by agreement/statute)',
      applicableCategories: ['Tenancy & Residential', 'Consumer & Australian Consumer Law', 'Civil Debt & Contract', 'Neighbourhood & Fencing'],
      legalRepRule: 'Parties may self-represent or use a lawyer; tribunal procedure remains informal and accessible.',
      costsPresumption: 'Each party bears their own costs (ACAT Act s 48), save for filing/search fees in debt/contract success.',
      excessGuidance: 'Claims over $25,000 must abandon excess to stay in ACAT, or file in ACT Magistrates Court (up to $250,000).',
      statuteRef: 'ACT Civil and Administrative Tribunal Act 2008 (ACT) s 18',
    },
    {
      id: 'act-magistrates',
      forumName: 'ACT Magistrates Court — Civil Jurisdiction',
      division: 'General Civil Jurisdiction',
      monetaryCap: 250000,
      capSummary: 'Up to $250,000',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Employment & Workplace'],
      legalRepRule: 'Formal Court Procedures Rules 2006 (ACT) and rules of evidence apply.',
      costsPresumption: 'Costs ordinarily follow the event under the ACT scale.',
      excessGuidance: 'Claims over $250,000 proceed in the ACT Supreme Court.',
      statuteRef: 'Magistrates Court Act 1930 (ACT) s 257',
    },
  ],
  NT: [
    {
      id: 'nt-ntcat',
      forumName: 'NTCAT — Small Claims & Residential Tenancies',
      division: 'Small Claims Jurisdiction',
      monetaryCap: 25000,
      capSummary: 'Up to $25,000 (excluding interest and costs)',
      applicableCategories: ['Tenancy & Residential', 'Consumer & Australian Consumer Law', 'Civil Debt & Contract', 'Neighbourhood & Fencing'],
      legalRepRule: 'Designed for self-representation; leave required for lawyers in many small claims matters.',
      costsPresumption: 'Parties generally bear their own costs (NTCAT Act s 131).',
      excessGuidance: 'Claims between $25,001 and $250,000 belong in the Northern Territory Local Court.',
      statuteRef: 'Small Claims Act 2016 (NT) s 5',
    },
    {
      id: 'nt-local-court',
      forumName: 'Northern Territory Local Court — Civil Jurisdiction',
      division: 'General Civil Jurisdiction',
      monetaryCap: 250000,
      capSummary: 'Up to $250,000',
      applicableCategories: ['Civil Debt & Contract', 'Consumer & Australian Consumer Law', 'Employment & Workplace'],
      legalRepRule: 'Formal Local Court (Civil Procedure) Rules and Evidence (National Uniform Legislation) Act apply.',
      costsPresumption: 'Costs ordinarily follow the event on the Local Court scale.',
      excessGuidance: 'Claims over $250,000 proceed in the Supreme Court of the Northern Territory.',
      statuteRef: 'Local Court Act 2015 (NT) s 12',
    },
  ],
  FED: [
    {
      id: 'fed-fcfcoa-small',
      forumName: 'FCFCOA (Division 2) — Fair Work Small Claims',
      division: 'Small Claims Fair Work List',
      monetaryCap: 100000,
      capSummary: 'Up to $100,000 for unpaid wages / Fair Work entitlements (increased from $20,000)',
      applicableCategories: ['Employment & Workplace'],
      legalRepRule: 'Lawyers require leave of the Court in Fair Work Small Claims (Fair Work Act s 548).',
      costsPresumption: 'No-costs jurisdiction by default (Fair Work Act s 570) except for unreasonable or vexatious conduct.',
      excessGuidance: 'Claims over $100,000 proceed in the General Fair Work / Federal Court list.',
      statuteRef: 'Fair Work Act 2009 (Cth) s 548',
    },
    {
      id: 'fed-general',
      forumName: 'Federal Court / FCFCOA / Administrative Review Tribunal (ART)',
      division: 'General Federal, Family & Administrative Jurisdiction',
      monetaryCap: null,
      capSummary: 'No upper dollar cap (statutory federal causes of action & ART merits reviews)',
      applicableCategories: ['Family & Parenting', 'Administrative & Government', 'Consumer & Australian Consumer Law', 'Employment & Workplace'],
      legalRepRule: 'Strict rules of evidence, pre-action genuine steps, and FCFCOA Practice Direction PD-AI (May 2026) apply; ART reviews are informal.',
      costsPresumption: 'Costs follow the event in general federal civil matters (Family Law has s 117 own-costs default; ART is no-costs).',
      excessGuidance: 'Ensure your claim invokes federal legislation (e.g. ACL, Fair Work, Family Law, NDIS/Centrelink ART review) before filing.',
      statuteRef: 'Federal Court of Australia Act 1976 (Cth); Administrative Review Tribunal Act 2024 (Cth)',
    },
  ],
};

export interface InterlocutoryTemplate {
  kind:
    | 'Adjournment of Hearing'
    | 'Extension of Filing Time'
    | 'Audio-Visual Link (AVL / Phone) Attendance'
    | 'Set Aside Default Judgment'
    | 'Substituted Service'
    | 'Stay of Execution (Pending Appeal / Set-Aside)';
  courtRuleSummary: string;
  requiredElements: string[];
  starterGrounds: string;
  starterPrejudice: string;
}

export const INTERLOCUTORY_TEMPLATES: InterlocutoryTemplate[] = [
  {
    kind: 'Adjournment of Hearing',
    courtRuleSummary:
      'Australian courts and tribunals only grant adjournments for genuine, documented cause (medical certificate, unavailable crucial witness, or late service by opponent). Always ask the other party for written consent first.',
    requiredElements: [
      'Written email sent to the opposing party asking whether they consent to the adjournment',
      'Independent documentary proof of the reason (e.g., medical certificate, hospital/flight record, subpoena delay)',
      'Proposed short new hearing window showing you are not seeking indefinite delay',
    ],
    starterGrounds:
      'Due to [medical incapacity / late service of opposing material / awaiting subpoenaed records], I am unable to properly present my case on the listed hearing date. Documentary verification is annexed to this Affidavit.',
    starterPrejudice:
      'A brief adjournment of 2–4 weeks causes minimal prejudice to the opposing party and promotes the just, quick, and cheap resolution of the real issues in dispute.',
  },
  {
    kind: 'Extension of Filing Time',
    courtRuleSummary:
      'Apply BEFORE the court-ordered filing deadline expires whenever possible. State the exact date you can file and confirm the hearing date remains unaffected.',
    requiredElements: [
      'Specific Court Direction / Order number and original deadline',
      'Brief, honest explanation for why extra time is required',
      'Confirmation that the extended timetable preserves the scheduled hearing date',
    ],
    starterGrounds:
      'Pursuant to the Tribunal/Court directions, my evidence was due on [date]. I have been diligently compiling records and awaiting [third-party report / bank statements] and require a short extension until [requested date].',
    starterPrejudice:
      'The opposing party will retain equivalent time to file reply material and the listed hearing date will not be vacated.',
  },
  {
    kind: 'Audio-Visual Link (AVL / Phone) Attendance',
    courtRuleSummary:
      'Supported under Evidence (Audio and Audio Visual Links) legislation across Australian states. Emphasise distance, disability/health, caring duties, or disproportionate travel cost.',
    requiredElements: [
      'Reason physical attendance is impractical (distance, medical/mobility, caring duties, or witness interstate)',
      'Confirmation of reliable quiet room, high-speed internet/phone, and full copy of the paginated Court Book on hand',
      'Whether the opposing party consents or opposes AVL attendance',
    ],
    starterGrounds:
      'I reside/work at [location] and attending in person would impose disproportionate travel expense/hardship due to [health / distance / caring obligations]. I have reliable internet, camera, and a complete paginated Court Book.',
    starterPrejudice:
      'Appearing by AVL will not impair cross-examination, document inspection, or procedural fairness to either party.',
  },
  {
    kind: 'Set Aside Default Judgment',
    courtRuleSummary:
      'To set aside a regularly entered default judgment in Australia, you MUST establish TWO pillars on Affidavit: (1) a satisfactory explanation for missing the defence deadline, AND (2) a bona fide, arguable defence on the merits.',
    requiredElements: [
      'Exact date you first became aware of the default judgment (promptness is vital)',
      'Satisfactory factual explanation for why no Defence/Response was filed on time',
      'Draft Defence / concrete factual merits showing a genuinely arguable defence (not a bare denial)',
    ],
    starterGrounds:
      'I did not receive the originating Statement of Claim until [date] because [wrong address / hospitalisation / oversight]. Upon learning of the default judgment on [date], I acted promptly to bring this application.',
    starterPrejudice:
      'Setting aside default judgment permits the dispute to be decided on its merits; any wasted costs thrown away can be addressed appropriately.',
  },
  {
    kind: 'Substituted Service',
    courtRuleSummary:
      'Granted where personal service has proved impracticable despite genuine attempts and an alternative method (email, SMS, Facebook/LinkedIn, or leaving with a family member/employer) is reasonably likely to bring the documents to the party’s attention.',
    requiredElements: [
      'Dates and outcomes of multiple attempted personal service visits (process server report)',
      'Evidence that the proposed email/SMS/social account is active and recently used by the opposing party',
      'Draft order specifying the exact alternative method and deemed service date',
    ],
    starterGrounds:
      'Despite [number] genuine attempts at personal service at the Respondent’s last known address, service could not be effected. The Respondent regularly communicates using [email address / mobile number], as shown in annexed correspondence.',
    starterPrejudice:
      'Service by [email / SMS / registered post] is highly likely to bring the proceedings promptly to the Respondent’s actual notice.',
  },
  {
    kind: 'Stay of Execution (Pending Appeal / Set-Aside)',
    courtRuleSummary:
      'Filing an appeal or set-aside application does NOT automatically pause debt enforcement. Under Alexander v Cambridge Credit Corp Ltd (1985) 2 NSWLR 685 and Jennings Construction v Burgundy Royale (1986) 161 CLR 681, establish arguable grounds and show that without a stay your appeal/application would be rendered nugatory or cause irreparable hardship.',
    requiredElements: [
      'Copy of the filed Notice of Appeal, Leave Application, or Application to Set Aside Default Judgment showing genuinely arguable grounds',
      'Concrete financial evidence that immediate enforcement (garnishee, writ, or bankruptcy notice) will cause irreparable hardship or render a successful appeal nugatory',
      'Promptness since judgment and any reasonable undertaking (e.g., paying an undisputed portion or paying funds into Court pending determination)',
    ],
    starterGrounds:
      'On [date], judgment/orders were entered requiring payment of $[amount]. On [date], I filed a [Notice of Appeal / Application to Set Aside Default Judgment] on arguable grounds set out in the annexed notice. Without an urgent stay, immediate enforcement via [garnishee / writ / bankruptcy notice] will cause irreparable financial hardship and render my appeal nugatory.',
    starterPrejudice:
      'A temporary stay until the prompt determination of the [appeal / set-aside application] preserves the status quo and causes minimal prejudice to the Respondent, particularly as I undertake to prosecute the application diligently without delay.',
  },
];

