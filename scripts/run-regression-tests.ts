/**
 * Court Buddy Australia — Deterministic Automated Regression Test Suite
 *
 * Verifies all 9 Australian jurisdictions, statutory deadlines & weekend rollovers,
 * claim & interest math, PII & admissibility scanners, WhatsApp/SMS parser,
 * .ics calendar export, Duty Lawyer card, AES-256-GCM encryption round-trip,
 * Official Court Form AcroForm generation & smart auto-fill, CALD 5-language
 * glossary + NAATI PDF, and CLC/Legal Aid CLASS JSON + CSV + Dossier PDF.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeClaimTotalsSummary,
  getAiPracticeDirectionForJurisdiction,
  JURISDICTIONS,
  SAMPLE_AFFIDAVIT_PARAGRAPHS,
  SAMPLE_CASE_PROFILE,
  SAMPLE_CHECKLIST,
  SAMPLE_CLAIM_ITEMS,
  SAMPLE_CLAIM_SETTINGS,
  SAMPLE_EXHIBITS,
  SAMPLE_ORAL_OUTLINE,
} from '../src/data/australianLegalData';
import {
  AUSTRALIAN_FILING_FEE_SCHEDULES,
  AUSTRALIAN_STATUTORY_INTEREST_PRESETS,
  FILING_FEE_SCHEDULE_VERSION,
  getActiveHarmonisedPreJudgmentRate,
  getFilingFeeScheduleForJurisdiction,
  STATUTORY_RATE_PACK_VERSION,
} from '../src/data/statutoryRates';
import {
  BENCH_DRILL_SCENARIOS,
  EFILING_PORTAL_GUIDES,
  INTERLOCUTORY_TEMPLATES,
  JURISDICTION_FORUM_LIMITS,
  PROOF_MATRIX_TEMPLATES,
  STATE_TENANCY_REFORM_RULES,
  SURVEILLANCE_RECORDING_RULES,
} from '../src/data/australianLegalReference';
import { CALD_LANGUAGES, CALD_LEGAL_GLOSSARY } from '../src/data/caldGlossary';
import { JurisdictionCode } from '../src/types/legal';
import { auditAffidavitAdmissibility } from '../src/utils/admissibilityAuditor';
import {
  calculateLimitationDeadline,
  getAppealWindowForForum,
  getLimitationRulesForJurisdiction,
} from '../src/utils/australianDeadlines';
import { buildNaatiInterpreterBriefingPdf } from '../src/utils/caldInterpreterPdf';
import { buildCourtDatesIcs, collectCourtCalendarEvents } from '../src/utils/calendarExport';
import {
  buildClassIntakePayload,
  buildClcIntakeDossierPdf,
  buildPracticeManagementCsv,
} from '../src/utils/clcIntakeBridge';
import {
  decryptJsonWithPassphrase,
  encryptJsonWithPassphrase,
  isEncryptedBackupEnvelope,
} from '../src/utils/cryptoBackup';
import {
  buildDutyMentionCardData,
  formatDutyMentionPlainText,
} from '../src/utils/dutyMentionCard';
import { parseMessageThread } from '../src/utils/messageThreadParser';
import {
  applyValuesToOfficialPdf,
  generateFillableCourtFormPdf,
  inspectAndSuggestOfficialPdfFields,
  OFFICIAL_COURT_FORM_TEMPLATES,
} from '../src/utils/officialCourtForms';
import { formatCoBrandingMastheadLine } from '../src/utils/clcBranding';
import { supportsDirectFolderSave } from '../src/utils/localFolderSync';
import { scanWorkspaceForPrivacyRisks } from '../src/utils/privacyScanner';

async function runAllTests() {
  const results: Record<string, unknown> = {};

  // 1. All 9 Australian jurisdictions integrity check
  const allJurCodes: JurisdictionCode[] = ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT', 'FED'];
  for (const code of allJurCodes) {
    assert.ok(JURISDICTIONS[code], `Missing JURISDICTIONS[${code}]`);
    assert.ok(SURVEILLANCE_RECORDING_RULES[code], `Missing SURVEILLANCE_RECORDING_RULES[${code}]`);
    assert.ok(EFILING_PORTAL_GUIDES[code], `Missing EFILING_PORTAL_GUIDES[${code}]`);
    assert.ok(JURISDICTION_FORUM_LIMITS[code]?.length > 0, `Missing JURISDICTION_FORUM_LIMITS[${code}]`);
    assert.ok(STATE_TENANCY_REFORM_RULES[code], `Missing STATE_TENANCY_REFORM_RULES[${code}]`);

    const rules = getLimitationRulesForJurisdiction(code);
    assert.ok(rules.length >= 11, `Expected >= 11 limitation rules for ${code}, got ${rules.length}`);
    assert.ok(rules.some((r) => r.id === 'privacy-tort-serious-invasion'), `Missing privacy tort rule for ${code}`);
    const appeal = getAppealWindowForForum(code, JURISDICTIONS[code].courtTiers[0]);
    assert.ok(appeal.appealDays > 0 && appeal.statuteRef.length > 0, `Missing appeal window for ${code}`);
  }
  results.jurisdictionsVerified = allJurCodes.length;

  // 2. Statutory Weekend Rollover check (Acts Interpretation Act s 36(2))
  const fwcRule = getLimitationRulesForJurisdiction('FED').find(
    (r) => r.durationType === 'days' && r.durationValue === 21
  );
  assert.ok(fwcRule, 'Missing Fair Work 21-day rule');
  // 2026-03-07 + 21 days = 2026-03-28 (Saturday) -> rolls over to Monday 2026-03-30
  const weekendCalc = calculateLimitationDeadline('2026-03-07', fwcRule);
  assert.ok(weekendCalc, 'Failed limitation calc');
  assert.equal(weekendCalc.deadlineIso, '2026-03-28');
  assert.equal(weekendCalc.isWeekendDeadline, true);
  assert.equal(weekendCalc.nextBusinessDayIso, '2026-03-30');
  results.weekendRolloverOk = true;

  // 3. Reference library depth & 2025-2026 legislative currency check
  assert.ok(INTERLOCUTORY_TEMPLATES.length >= 6, 'Expected >= 6 interlocutory templates');
  assert.ok(PROOF_MATRIX_TEMPLATES.length >= 9, 'Expected >= 9 proof matrix templates');
  assert.ok(PROOF_MATRIX_TEMPLATES.find((t) => t.id === 'family-property-2025')?.elements.length === 5);
  assert.ok(PROOF_MATRIX_TEMPLATES.find((t) => t.id === 'privacy-tort-2025')?.elements.length === 5);
  assert.ok(PROOF_MATRIX_TEMPLATES.find((t) => t.id === 'defamation-stage2-2025')?.elements.length === 5);
  assert.ok(BENCH_DRILL_SCENARIOS.length >= 8, 'Expected >= 8 bench drill scenarios');
  results.proofMatrices = PROOF_MATRIX_TEMPLATES.length;

  // 3b. 2026-2027 Statutory Rate Pack & 2026 Court AI Practice Directions
  assert.ok(AUSTRALIAN_STATUTORY_INTEREST_PRESETS.length >= 7);
  assert.equal(getActiveHarmonisedPreJudgmentRate('2026-03-15').ratePercent, 7.6);
  assert.equal(getActiveHarmonisedPreJudgmentRate('2026-12-24').ratePercent, 8.35);
  assert.equal(getActiveHarmonisedPreJudgmentRate('2027-01-01').ratePercent, 8.85);
  assert.ok(getAiPracticeDirectionForJurisdiction('FED').citation.includes('GPN-AI'));
  assert.ok(getAiPracticeDirectionForJurisdiction('NSW').citation.includes('NCAT Procedural Direction 7'));
  assert.ok(getAiPracticeDirectionForJurisdiction('QLD').citation.includes('QCAT PD 10 of 2025'));
  results.statutoryRatePack = STATUTORY_RATE_PACK_VERSION;

  // 4. Claim & Statutory Interest Math
  const claimSummary = computeClaimTotalsSummary(
    [
      {
        id: 'c1',
        category: 'Direct Financial Loss',
        description: 'Unpaid Bond & Repairs',
        amount: 2400,
        incurredDate: '2026-01-01',
        includeInterest: true,
      },
    ],
    {
      annualInterestRate: 8.35,
      interestEndDate: '2026-07-01',
      applyInterest: true,
    }
  );
  assert.equal(claimSummary.principalTotal, 2400);
  assert.ok(claimSummary.interestTotal > 90 && claimSummary.interestTotal < 110, 'Interest math out of bounds');
  assert.ok(claimSummary.grandTotal > 2490, 'Grand total math failed');
  results.claimGrandTotalAud = Number(claimSummary.grandTotal.toFixed(2));

  // 5. Privacy & Part XIVB (s 114Q) Redaction Scanner
  const piiFindings = scanWorkspaceForPrivacyRisks({
    profile: {
      ...SAMPLE_CASE_PROFILE,
      matterCategory: 'Family & Parenting',
    },
    paragraphs: [
      {
        id: 'p1',
        heading: 'Background',
        body: 'My TFN is 123 456 789, Medicare 2123 45678 1, DOB 14/05/1988, BSB 062-000 Account 12345678.',
      },
    ],
    exhibits: SAMPLE_EXHIBITS,
  });
  assert.ok(piiFindings.length >= 4, `Expected >= 4 privacy findings, got ${piiFindings.length}`);
  results.privacyFindings = piiFindings.length;

  // 6. Admissibility & Hearsay Pre-Flight Auditor
  const admFindings = auditAffidavitAdmissibility([
    {
      id: 'p1',
      heading: 'Dispute',
      body: 'In my opinion he deliberately lied and breached the contract. My neighbour told me that he said he would never pay. My lawyer advised me in confidence that I have a strong claim.',
    },
  ]);
  assert.ok(admFindings.length >= 2, `Expected >= 2 admissibility findings, got ${admFindings.length}`);
  results.admissibilityFindings = admFindings.length;

  // 7. WhatsApp / SMS Chat Evidence Parser
  const parsed = parseMessageThread(
    '[12/03/2026, 9:15:00 am] Alex Smith: Please fix the leaking roof.\n[12/03/2026, 9:22:00 am] Landlord Pty Ltd: We will inspect next Tuesday.'
  );
  assert.equal(parsed.messages.length, 2);
  results.parsedChatMessages = parsed.messages.length;

  // 8. AES-256-GCM Encrypted Backup Round-Trip
  const payloadObj = { test: 'CourtBuddyAU', count: 42 };
  const envelope = await encryptJsonWithPassphrase(payloadObj, 'StrongPassphrase!2026');
  assert.equal(isEncryptedBackupEnvelope(envelope), true);
  const decrypted = await decryptJsonWithPassphrase(envelope, 'StrongPassphrase!2026');
  assert.deepEqual(decrypted, payloadObj);
  results.cryptoRoundTrip = 'AES-256-GCM OK';

  // 9. Calendar .ics Export & Duty Lawyer Mention Card
  const calEvents = collectCourtCalendarEvents(SAMPLE_CASE_PROFILE, []);
  assert.ok(calEvents.length >= 1, 'Expected >= 1 calendar event');
  const icsResult = buildCourtDatesIcs(SAMPLE_CASE_PROFILE, []);
  assert.ok(
    icsResult.icsContent.includes('BEGIN:VCALENDAR') &&
      icsResult.icsContent.includes('END:VCALENDAR')
  );

  const dutyData = buildDutyMentionCardData({
    profile: SAMPLE_CASE_PROFILE,
    exhibits: SAMPLE_EXHIBITS,
    paragraphs: SAMPLE_AFFIDAVIT_PARAGRAPHS,
    oralOutline: SAMPLE_ORAL_OUTLINE,
    claimItems: SAMPLE_CLAIM_ITEMS,
    claimSettings: SAMPLE_CLAIM_SETTINGS,
  });
  const dutyText = formatDutyMentionPlainText(dutyData);
  assert.ok(dutyText.length > 200);
  results.icsAndDutyCardOk = true;

  // 10. NEW: Official Court Form AcroForm Generation + Upload Inspect & Auto-Fill Round-Trip
  assert.equal(OFFICIAL_COURT_FORM_TEMPLATES.length, 6);
  const generatedForm = await generateFillableCourtFormPdf(
    'ncat-general-tenancy',
    SAMPLE_CASE_PROFILE,
    SAMPLE_CLAIM_ITEMS,
    SAMPLE_CLAIM_SETTINGS,
    SAMPLE_EXHIBITS
  );
  assert.ok(generatedForm.bytes.byteLength > 2000, 'Generated AcroForm PDF too small');
  assert.ok(generatedForm.fieldCount >= 16, `Expected >= 16 AcroForm fields, got ${generatedForm.fieldCount}`);

  const inspected = await inspectAndSuggestOfficialPdfFields(
    generatedForm.bytes,
    generatedForm.fileName,
    SAMPLE_CASE_PROFILE,
    SAMPLE_CLAIM_ITEMS,
    SAMPLE_CLAIM_SETTINGS,
    SAMPLE_EXHIBITS
  );
  assert.equal(inspected.fields.length, generatedForm.fieldCount);
  assert.ok(inspected.autoMatchedCount >= 8, `Expected >= 8 auto-matched fields, got ${inspected.autoMatchedCount}`);

  const refilled = await applyValuesToOfficialPdf(
    generatedForm.bytes,
    { applicant_name: 'Verified Applicant Name', chk_privacy_redacted: 'true' },
    false
  );
  assert.ok(refilled.byteLength > 2000);
  results.officialCourtForms = {
    templates: OFFICIAL_COURT_FORM_TEMPLATES.length,
    acroFormFields: generatedForm.fieldCount,
    autoMatchedFields: inspected.autoMatchedCount,
  };

  // 11. NEW: CALD 5-Language Glossary & NAATI Interpreter Briefing PDF
  assert.equal(CALD_LANGUAGES.length, 5);
  assert.equal(CALD_LEGAL_GLOSSARY.length, 16);
  for (const term of CALD_LEGAL_GLOSSARY) {
    for (const lang of CALD_LANGUAGES) {
      assert.ok(term.translations[lang.code]?.native.length > 0, `Missing ${lang.code} translation for ${term.id}`);
      assert.ok(term.translations[lang.code]?.transliteration.length > 0);
    }
  }
  const naatiPdf = buildNaatiInterpreterBriefingPdf(SAMPLE_CASE_PROFILE, 'ar', 'Lebanese dialect');
  assert.ok(naatiPdf.doc.getNumberOfPages() >= 1);
  results.caldGlossary = { languages: CALD_LANGUAGES.length, terms: CALD_LEGAL_GLOSSARY.length };

  // 12. NEW: CLC / Legal Aid Intake Bridge (CLASS JSON + Actionstep/Clio CSV + Dossier PDF)
  const clcInput = {
    profile: SAMPLE_CASE_PROFILE,
    exhibits: SAMPLE_EXHIBITS,
    paragraphs: SAMPLE_AFFIDAVIT_PARAGRAPHS,
    checklist: SAMPLE_CHECKLIST,
    oralOutline: SAMPLE_ORAL_OUTLINE,
    claimItems: SAMPLE_CLAIM_ITEMS,
    claimSettings: SAMPLE_CLAIM_SETTINGS,
    centreName: 'Redfern Legal Centre',
    referralNotes: 'Urgent morning mention triage.',
  };
  const classPayload = buildClassIntakePayload(clcInput);
  assert.equal(classPayload.schemaVersion, 'court-buddy-au-clc-intake-v1');
  assert.equal(classPayload.receivingOrganisation, 'Redfern Legal Centre');
  const csv = buildPracticeManagementCsv(classPayload);
  assert.ok(csv.includes('Client_Full_Name') && csv.includes('Redfern Legal Centre'));
  const clcPdf = buildClcIntakeDossierPdf(clcInput);
  assert.ok(clcPdf.doc.getNumberOfPages() >= 1);
  results.clcIntakeBridgeOk = true;

  // 13. NEW: 9-Jurisdiction FY 2025-26 / 2026-27 Filing Fee Schedules
  let totalFeeTiers = 0;
  for (const code of allJurCodes) {
    const rows = getFilingFeeScheduleForJurisdiction(code);
    assert.ok(AUSTRALIAN_FILING_FEE_SCHEDULES[code]?.length >= 2, `Expected >= 2 fee rows for ${code}`);
    assert.equal(rows.length, AUSTRALIAN_FILING_FEE_SCHEDULES[code].length);
    for (const row of rows) {
      assert.ok(row.standardFeeAud >= row.concessionFeeAud, `Invalid fee tier in ${code}: ${row.forumName}`);
      assert.ok(row.authority.length > 5);
    }
    totalFeeTiers += rows.length;
  }
  results.filingFeeSchedule = { version: FILING_FEE_SCHEDULE_VERSION, totalTiers: totalFeeTiers };

  // 14. NEW: Institutional CLC Co-Branding & Duty Lawyer Card Integration
  const coBrandHeader = formatCoBrandingMastheadLine({
    enabled: true,
    organisationName: 'Fitzroy Legal Service',
    dutyDeskPhone: '(03) 9419 3744',
    kioskLocationLabel: 'Duty Room 2B',
    sharedKioskReminder: true,
  });
  assert.ok(coBrandHeader && coBrandHeader.includes('Fitzroy Legal Service') && coBrandHeader.includes('(03) 9419 3744'));
  const coBrandedDuty = buildDutyMentionCardData({
    profile: SAMPLE_CASE_PROFILE,
    exhibits: SAMPLE_EXHIBITS,
    paragraphs: SAMPLE_AFFIDAVIT_PARAGRAPHS,
    oralOutline: SAMPLE_ORAL_OUTLINE,
    institutionalBranding: {
      enabled: true,
      organisationName: 'Fitzroy Legal Service',
      dutyDeskPhone: '(03) 9419 3744',
      kioskLocationLabel: 'Duty Room 2B',
      sharedKioskReminder: false,
    },
  });
  assert.equal(coBrandedDuty.coBrandingLine, coBrandHeader);
  assert.ok(formatDutyMentionPlainText(coBrandedDuty).includes('Fitzroy Legal Service'));
  assert.equal(typeof supportsDirectFolderSave(), 'boolean');
  results.clcCoBrandingAndUsbSyncOk = true;

  // 15. NEW: Static Security Hardening, Pruned Zero-AI Manifest & Tauri v2 Scaffold Verification
  const headersRaw = fs.readFileSync(path.resolve('public/_headers'), 'utf8');
  assert.ok(headersRaw.includes("connect-src 'self'") && headersRaw.includes('X-Frame-Options: DENY'));

  const pkgJson = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8')) as {
    dependencies?: Record<string, string>;
  };
  assert.equal(pkgJson.dependencies?.['@google/genai'], undefined, 'Unused @google/genai should be pruned');
  assert.equal(pkgJson.dependencies?.['express'], undefined, 'Unused express should be pruned');

  const tauriConf = JSON.parse(
    fs.readFileSync(path.resolve('desktop-tauri/tauri.conf.json'), 'utf8')
  ) as { build?: { frontendDist?: string }; app?: { security?: { csp?: string } } };
  assert.equal(tauriConf.build?.frontendDist, '../dist');
  assert.ok(tauriConf.app?.security?.csp?.includes("connect-src 'self'"));
  results.hardeningAndDesktopScaffoldOk = true;

  console.log('ALL_REGRESSION_TESTS_PASSED', JSON.stringify(results, null, 2));
}

runAllTests().catch((err) => {
  console.error('REGRESSION_TEST_FAILURE:', err);
  process.exit(1);
});
