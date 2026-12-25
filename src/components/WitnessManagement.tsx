import { FormEvent, useMemo, useState } from 'react';
import {
  Check,
  FileText,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AffidavitParagraph,
  CaseProfile,
  ClaimLineItem,
  EvidenceExhibit,
  OpposingContradiction,
  ScottScheduleResponse,
  WitnessAttendanceStatus,
  WitnessCategory,
  WitnessContactLogEntry,
  WitnessQuestion,
  WitnessRecord,
  WitnessStatement,
} from '../types/legal';
import { CrossExaminationPlanner } from './CrossExaminationPlanner';
import { WitnessContactLog } from './WitnessContactLog';
import {
  WitnessStatementDraftRequest,
  WitnessStatementsPanel,
} from './WitnessStatementsPanel';

interface WitnessManagementProps {
  profile?: CaseProfile;
  opposingPartyName: string;
  witnesses: WitnessRecord[];
  exhibits: EvidenceExhibit[];
  paragraphs?: AffidavitParagraph[];
  claimItems?: ClaimLineItem[];
  scottResponses?: Record<string, ScottScheduleResponse>;
  contradictions?: OpposingContradiction[];
  statements: WitnessStatement[];
  questions: WitnessQuestion[];
  onAddWitness: (witness: Omit<WitnessRecord, 'id'>) => void;
  onUpdateWitness: (id: string, patch: Partial<Omit<WitnessRecord, 'id'>>) => void;
  onDeleteWitness: (id: string) => void;
  onAddStatement: (statement: Omit<WitnessStatement, 'id' | 'updatedAt'>) => void;
  onUpdateStatement: (
    id: string,
    patch: Partial<Omit<WitnessStatement, 'id'>>
  ) => void;
  onDeleteStatement: (id: string) => void;
  onAddQuestion: (question: Omit<WitnessQuestion, 'id'>) => void;
  onUpdateQuestion: (id: string, patch: Partial<Omit<WitnessQuestion, 'id'>>) => void;
  onDeleteQuestion: (id: string) => void;
  onMoveQuestion: (id: string, direction: -1 | 1) => void;
}

const WITNESS_CATEGORIES: WitnessCategory[] = [
  'Fact / Eyewitness',
  'Expert / Trade Specialist',
  'Official / Records Custodian',
  'Character / Support',
];

const ATTENDANCE_STATUSES: WitnessAttendanceStatus[] = [
  'Confirmed Available',
  'Statement / Affidavit Only',
  'Pending Confirmation',
  'Subpoena / Summons Required',
];

const EMPTY_FORM: Omit<WitnessRecord, 'id'> = {
  fullName: '',
  relationshipOrRole: '',
  category: 'Fact / Eyewitness',
  phone: '',
  email: '',
  addressOrOrg: '',
  attendanceStatus: 'Pending Confirmation',
  statementObtained: false,
  testimonyRelevance: '',
};

export function WitnessManagement({
  profile,
  opposingPartyName,
  witnesses,
  exhibits,
  paragraphs = [],
  claimItems = [],
  scottResponses = {},
  contradictions = [],
  statements,
  questions,
  onAddWitness,
  onUpdateWitness,
  onDeleteWitness,
  onAddStatement,
  onUpdateStatement,
  onDeleteStatement,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onMoveQuestion,
}: WitnessManagementProps) {
  const [activeSubTab, setActiveSubTab] = useState<'roster' | 'statements' | 'questions'>('roster');
  const [draftRequest, setDraftRequest] = useState<WitnessStatementDraftRequest | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<Omit<WitnessRecord, 'id'>>(EMPTY_FORM);
  const [categoryFilter, setCategoryFilter] = useState<'All' | WitnessCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const statementCount = witnesses.filter((w) => w.statementObtained).length;
  const subpoenaCount = witnesses.filter(
    (w) => w.attendanceStatus === 'Subpoena / Summons Required'
  ).length;

  const statementCountsByWitness = useMemo(() => {
    const counts = new Map<string, number>();
    for (const stmt of statements) {
      counts.set(stmt.witnessId, (counts.get(stmt.witnessId) ?? 0) + 1);
    }
    return counts;
  }, [statements]);

  const filteredWitnesses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return witnesses.filter((w) => {
      if (categoryFilter !== 'All' && w.category !== categoryFilter) return false;
      if (!q) return true;
      return [
        w.fullName,
        w.relationshipOrRole,
        w.category,
        w.phone,
        w.email,
        w.addressOrOrg,
        w.attendanceStatus,
        w.testimonyRelevance,
        ...(w.contactLog ?? []).map((entry) => `${entry.date} ${entry.method} ${entry.summary}`),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [witnesses, categoryFilter, searchQuery]);

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormState(EMPTY_FORM);
    setShowForm(true);
  };

  const handleStartEdit = (witness: WitnessRecord) => {
    setEditingId(witness.id);
    setFormState({
      fullName: witness.fullName,
      relationshipOrRole: witness.relationshipOrRole,
      category: witness.category,
      phone: witness.phone,
      email: witness.email,
      addressOrOrg: witness.addressOrOrg,
      attendanceStatus: witness.attendanceStatus,
      statementObtained: witness.statementObtained,
      testimonyRelevance: witness.testimonyRelevance,
    });
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormState(EMPTY_FORM);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!formState.fullName.trim() || !formState.testimonyRelevance.trim()) return;

    const payload: Omit<WitnessRecord, 'id'> = {
      ...formState,
      fullName: formState.fullName.trim(),
      relationshipOrRole: formState.relationshipOrRole.trim() || 'Potential Witness',
      phone: formState.phone.trim(),
      email: formState.email.trim(),
      addressOrOrg: formState.addressOrOrg.trim(),
      testimonyRelevance: formState.testimonyRelevance.trim(),
    };

    if (editingId) {
      onUpdateWitness(editingId, payload);
    } else {
      onAddWitness({ ...payload, contactLog: [] });
    }

    handleCancelForm();
  };

  const handleAddContactEntry = (
    witness: WitnessRecord,
    entry: Omit<WitnessContactLogEntry, 'id'>
  ) => {
    const created: WitnessContactLogEntry = {
      ...entry,
      id: `clog-${Date.now()}`,
    };
    const nextLog = [created, ...(witness.contactLog ?? [])];
    onUpdateWitness(witness.id, { contactLog: nextLog });
  };

  const handleDeleteContactEntry = (witness: WitnessRecord, entryId: string) => {
    const nextLog = (witness.contactLog ?? []).filter((e) => e.id !== entryId);
    onUpdateWitness(witness.id, { contactLog: nextLog });
  };

  const handleOpenWitnessStatements = (witnessId: string, mode: 'draft' | 'filter') => {
    setActiveSubTab('statements');
    setDraftRequest({ witnessId, mode, nonce: Date.now() });
  };

  const handleJumpToAddWitness = () => {
    setActiveSubTab('roster');
    handleOpenAdd();
  };

  return (
    <section
      aria-labelledby="witness-management-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-6 print-section-break"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h2 id="witness-management-heading" className="text-lg font-semibold text-slate-900">
            Witness Management &amp; Testimony Schedule
          </h2>
          <p className="text-xs text-slate-500">
            Catalog potential witnesses, draft or upload individual testimony summaries, and link
            each statement directly to exhibits in your Evidence Ledger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto no-print">
          <div
            role="tablist"
            aria-label="Witness management views"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'roster'}
              onClick={() => setActiveSubTab('roster')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeSubTab === 'roster'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Witness Roster ({witnesses.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'statements'}
              onClick={() => setActiveSubTab('statements')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeSubTab === 'statements'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Witness Statements ({statements.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'questions'}
              onClick={() => setActiveSubTab('questions')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeSubTab === 'questions'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Question Planner ({questions.length})
            </button>
          </div>

          {activeSubTab === 'roster' && (
            <button
              type="button"
              onClick={() => (showForm ? handleCancelForm() : handleOpenAdd())}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showForm ? (
                <>
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Close Form</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Witness</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {activeSubTab === 'statements' ? (
        <WitnessStatementsPanel
          witnesses={witnesses}
          exhibits={exhibits}
          statements={statements}
          draftRequest={draftRequest}
          onAddStatement={onAddStatement}
          onUpdateStatement={onUpdateStatement}
          onDeleteStatement={onDeleteStatement}
          onJumpToAddWitness={handleJumpToAddWitness}
        />
      ) : activeSubTab === 'questions' ? (
        <CrossExaminationPlanner
          profile={profile}
          opposingPartyName={opposingPartyName}
          witnesses={witnesses}
          exhibits={exhibits}
          paragraphs={paragraphs}
          claimItems={claimItems}
          scottResponses={scottResponses}
          contradictions={contradictions}
          questions={questions}
          onAddQuestion={onAddQuestion}
          onUpdateQuestion={onUpdateQuestion}
          onDeleteQuestion={onDeleteQuestion}
          onMoveQuestion={onMoveQuestion}
        />
      ) : (
        <>
          {/* Summary Metrics Line */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 tabular-nums">
        <span>
          Cataloged Witnesses:{' '}
          <strong className="font-mono text-slate-900">{witnesses.length}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">
          ·
        </span>
        <span>
          Signed Statements Obtained:{' '}
          <strong className="font-mono text-slate-900">
            {statementCount}/{witnesses.length}
          </strong>
        </span>
        {subpoenaCount > 0 && (
          <>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-amber-700 font-medium">
              Requires Subpoena / Summons:{' '}
              <strong className="font-mono">{subpoenaCount}</strong>
            </span>
          </>
        )}
      </div>

      {/* Add / Edit Witness Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50/70 border border-slate-200 rounded-md p-5 space-y-4 no-print"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {editingId ? 'Edit Witness Record' : 'Add Potential Witness'}
            </h3>
            <span className="text-xs text-slate-500">
              Direct first-hand testimony reduces hearsay risk (Evidence Act s 59)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="wit-name"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Full Name <span className="text-red-700">*</span>
              </label>
              <input
                id="wit-name"
                type="text"
                required
                value={formState.fullName}
                onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                placeholder="e.g. David Tran"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="wit-role"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Role, Relationship or Credentials
              </label>
              <input
                id="wit-role"
                type="text"
                value={formState.relationshipOrRole}
                onChange={(e) =>
                  setFormState({ ...formState, relationshipOrRole: e.target.value })
                }
                placeholder="e.g. Licensed Plumber (Licence No. 294810C) or Neighbour"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <label
                htmlFor="wit-category"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Witness Category
              </label>
              <select
                id="wit-category"
                value={formState.category}
                onChange={(e) =>
                  setFormState({ ...formState, category: e.target.value as WitnessCategory })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                {WITNESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="wit-status"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Attendance / Summons Status
              </label>
              <select
                id="wit-status"
                value={formState.attendanceStatus}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    attendanceStatus: e.target.value as WitnessAttendanceStatus,
                  })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                {ATTENDANCE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="wit-phone"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Phone Number
              </label>
              <input
                id="wit-phone"
                type="tel"
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                placeholder="e.g. 0412 345 678"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <label
                htmlFor="wit-email"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Email Address
              </label>
              <input
                id="wit-email"
                type="email"
                value={formState.email}
                onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                placeholder="name@example.com.au"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label
                htmlFor="wit-address"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Organisation or Service Address (for summons / correspondence)
              </label>
              <input
                id="wit-address"
                type="text"
                value={formState.addressOrOrg}
                onChange={(e) => setFormState({ ...formState, addressOrOrg: e.target.value })}
                placeholder="e.g. Business name, street address, suburb & state"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label
                htmlFor="wit-relevance"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Expected Testimony &amp; Relevance to Your Case{' '}
                <span className="text-red-700">*</span>
              </label>
              <textarea
                id="wit-relevance"
                rows={3}
                required
                value={formState.testimonyRelevance}
                onChange={(e) =>
                  setFormState({ ...formState, testimonyRelevance: e.target.value })
                }
                placeholder="Summarise the specific dates, observations, or technical findings this witness can testify to, and which exhibits or issues they corroborate."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-200">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formState.statementObtained}
                onChange={(e) =>
                  setFormState({ ...formState, statementObtained: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer"
              />
              <span>Signed witness statement or affidavit already obtained</span>
            </label>

            <div className="flex items-center gap-2.5 self-end sm:self-auto">
              <button
                type="button"
                onClick={handleCancelForm}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 border border-slate-300 bg-white rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Save Witness'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Category Filter Toolbar */}
      {witnesses.length > 0 && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
          <div className="relative max-w-sm w-full">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter witnesses by name, role, or testimony..."
              aria-label="Filter witnesses"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>

          <div
            role="group"
            aria-label="Filter witnesses by category"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md"
          >
            {(['All', ...WITNESS_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'Expert / Trade Specialist'
                  ? 'Expert / Trade'
                  : cat === 'Official / Records Custodian'
                    ? 'Records / Official'
                    : cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Witness Roster */}
      {witnesses.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-md p-8 text-center space-y-2.5">
          <p className="text-sm font-semibold text-slate-900">No witnesses cataloged yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Record anyone who directly saw key events, inspected property or goods, or holds
            official records you may need to call or summon for your hearing.
          </p>
          <div className="pt-1 no-print">
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add First Witness</span>
            </button>
          </div>
        </div>
      ) : filteredWitnesses.length === 0 ? (
        <div className="border border-slate-200 rounded-md p-6 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">
            No witnesses match your current filter
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('All');
            }}
            className="text-xs font-medium text-blue-900 underline underline-offset-4 cursor-pointer"
          >
            Clear witness filters
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 border-t border-slate-200">
          {filteredWitnesses.map((witness) => {
            const needsSubpoena =
              witness.attendanceStatus === 'Subpoena / Summons Required';

            return (
              <li
                key={witness.id}
                id={`witness-${witness.id}`}
                className="py-5 space-y-3 scroll-mt-24 print-avoid-break"
              >
                {/* Row 1: Identity + Status + Actions */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h3 className="text-base font-semibold text-slate-900">
                        {witness.fullName}
                      </h3>
                      <span className="text-xs text-slate-500">
                        {witness.relationshipOrRole}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-medium text-slate-700">{witness.category}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={
                          needsSubpoena
                            ? 'font-semibold text-amber-800'
                            : 'text-slate-600'
                        }
                      >
                        {witness.attendanceStatus}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={
                          witness.statementObtained
                            ? 'font-medium text-emerald-800'
                            : 'text-slate-500'
                        }
                      >
                        {witness.statementObtained
                          ? 'Signed statement obtained'
                          : 'Statement not yet obtained'}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 no-print">
                    {(() => {
                      const count = statementCountsByWitness.get(witness.id) ?? 0;
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenWitnessStatements(
                              witness.id,
                              count > 0 ? 'filter' : 'draft'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-900 bg-white hover:bg-blue-50 border border-slate-300 rounded transition-colors whitespace-nowrap cursor-pointer tabular-nums"
                        >
                          <FileText className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {count > 0
                              ? `Statements (${count})`
                              : 'Draft Statement'}
                          </span>
                        </button>
                      );
                    })()}

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateWitness(witness.id, {
                          statementObtained: !witness.statementObtained,
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                        witness.statementObtained
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {witness.statementObtained ? (
                        <>
                          <Check className="w-3 h-3" aria-hidden="true" />
                          <span>Statement Filed</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3 h-3" aria-hidden="true" />
                          <span>Mark Statement Obtained</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartEdit(witness)}
                      aria-label={`Edit witness ${witness.fullName}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteWitness(witness.id)}
                      aria-label={`Delete witness ${witness.fullName}`}
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Row 2: Contact Particulars */}
                {(witness.phone || witness.email || witness.addressOrOrg) && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                    {witness.phone && (
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-800">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        {witness.phone}
                      </span>
                    )}
                    {witness.email && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        {witness.email}
                      </span>
                    )}
                    {witness.addressOrOrg && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin
                          className="w-3.5 h-3.5 text-slate-400 shrink-0"
                          aria-hidden="true"
                        />
                        {witness.addressOrOrg}
                      </span>
                    )}
                  </div>
                )}

                {/* Row 3: Expected Testimony Relevance */}
                <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Expected Testimony &amp; Case Relevance
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {witness.testimonyRelevance}
                  </p>
                </div>

                {/* Row 4: Witness Outreach & Contact Log */}
                <WitnessContactLog
                  witnessId={witness.id}
                  witnessName={witness.fullName}
                  entries={witness.contactLog ?? []}
                  onAddEntry={(entry) => handleAddContactEntry(witness, entry)}
                  onDeleteEntry={(entryId) => handleDeleteContactEntry(witness, entryId)}
                />
              </li>
            );
          })}
        </ul>
      )}
        </>
      )}
    </section>
  );
}
