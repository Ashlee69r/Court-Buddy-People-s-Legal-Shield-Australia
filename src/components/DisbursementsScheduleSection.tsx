import { FormEvent, useMemo, useState } from 'react';
import { AlertTriangle, Check, FileText, Import, Plus, Trash2 } from 'lucide-react';
import { formatAudCurrency, formatAustralianDate } from '../data/australianLegalData';
import {
  CaseProfile,
  DisbursementCategory,
  DisbursementEntry,
  SubpoenaRecord,
} from '../types/legal';
import { downloadDisbursementsSchedulePdf } from '../utils/filingPdfs';

interface DisbursementsScheduleSectionProps {
  profile: CaseProfile;
  subpoenas: SubpoenaRecord[];
  disbursements: DisbursementEntry[];
  onAddDisbursement: (entry: Omit<DisbursementEntry, 'id'>) => void;
  onToggleReceiptHeld: (id: string) => void;
  onDeleteDisbursement: (id: string) => void;
}

const CATEGORIES: DisbursementCategory[] = [
  'Court / Registry Filing Fee',
  'Process Server / Service Fee',
  'Subpoena Conduct Money',
  'Expert Witness / Report Fee',
  'Transcript / Audio Copy',
  'Printing & Court Book Binding',
  'Litigation Travel / Parking',
  'Personal Time / Lost Wages (Caution)',
];

export function DisbursementsScheduleSection({
  profile,
  subpoenas,
  disbursements,
  onAddDisbursement,
  onToggleReceiptHeld,
  onDeleteDisbursement,
}: DisbursementsScheduleSectionProps) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<DisbursementCategory>('Court / Registry Filing Fee');
  const [description, setDescription] = useState('');
  const [supplierOrRegistry, setSupplierOrRegistry] = useState('');
  const [amount, setAmount] = useState('');
  const [receiptRef, setReceiptRef] = useState('');
  const [receiptHeld, setReceiptHeld] = useState(true);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const summary = useMemo(() => {
    const claimable = disbursements.filter(
      (d) => d.category !== 'Personal Time / Lost Wages (Caution)'
    );
    const nonClaimable = disbursements.filter(
      (d) => d.category === 'Personal Time / Lost Wages (Caution)'
    );
    return {
      claimableTotal: claimable.reduce((sum, d) => sum + d.amount, 0),
      nonClaimableTotal: nonClaimable.reduce((sum, d) => sum + d.amount, 0),
      missingReceiptsCount: claimable.filter((d) => !d.receiptHeld).length,
      claimableCount: claimable.length,
    };
  }, [disbursements]);

  const handleImportSubpoenaConduct = () => {
    const existingDescs = new Set(disbursements.map((d) => d.description.toLowerCase()));
    let imported = 0;
    subpoenas.forEach((sub) => {
      if (sub.conductMoneyAmount <= 0) return;
      const desc = `Conduct money — ${sub.kind} (${sub.addressee})`;
      if (existingDescs.has(desc.toLowerCase())) return;
      imported += 1;
      onAddDisbursement({
        date: sub.issueDate || new Date().toISOString().slice(0, 10),
        category: 'Subpoena Conduct Money',
        description: desc,
        supplierOrRegistry: sub.addressee,
        amount: sub.conductMoneyAmount,
        receiptRef: sub.conductMoneyPaid ? 'Paid' : 'Pending',
        receiptHeld: sub.conductMoneyPaid,
      });
    });
    setImportNotice(
      imported > 0
        ? `Imported ${imported} subpoena conduct money ${imported === 1 ? 'entry' : 'entries'} into your schedule.`
        : 'All tracked subpoena conduct money entries are already logged.'
    );
    window.setTimeout(() => setImportNotice(null), 3500);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedAmt = parseFloat(amount);
    if (!description.trim() || Number.isNaN(parsedAmt) || parsedAmt <= 0) return;
    onAddDisbursement({
      date: date || new Date().toISOString().slice(0, 10),
      category,
      description: description.trim(),
      supplierOrRegistry: supplierOrRegistry.trim(),
      amount: parsedAmt,
      receiptRef: receiptRef.trim(),
      receiptHeld,
    });
    setDescription('');
    setSupplierOrRegistry('');
    setAmount('');
    setReceiptRef('');
  };

  return (
    <section
      id="disbursements-schedule"
      aria-labelledby="disbursements-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-6"
    >
      <div className="border-b border-slate-200 pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Out-of-Pocket Costs Recovery · High Court Rule in <em>Cachia v Hanes</em> (1994) 179 CLR 403
          </p>
          <h2 id="disbursements-heading" className="text-lg font-semibold text-slate-900">
            SRL Disbursements &amp; Recoverable Costs Schedule
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Self-represented litigants in Australia cannot claim professional legal fees for their own time, but may recover genuine out-of-pocket disbursements actually incurred (filing fees, service fees, expert reports, transcripts, conduct money) when a costs order is made.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleImportSubpoenaConduct}
            disabled={subpoenas.filter((s) => s.conductMoneyAmount > 0).length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Import className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import Subpoena Conduct Money</span>
          </button>
          <button
            type="button"
            onClick={() => downloadDisbursementsSchedulePdf(profile, disbursements)}
            disabled={disbursements.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Schedule (.pdf)</span>
          </button>
        </div>
      </div>

      {importNotice && (
        <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2">
          {importNotice}
        </p>
      )}

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs text-slate-500">Claimable Out-of-Pocket Total</p>
          <p className="text-xl font-mono font-semibold text-slate-900 tabular-nums">
            {formatAudCurrency(summary.claimableTotal)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {summary.claimableCount} genuine disbursement {summary.claimableCount === 1 ? 'item' : 'items'}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Receipts Missing</p>
          <p className="text-xl font-mono font-semibold text-slate-900 tabular-nums">
            {summary.missingReceiptsCount}
          </p>
          <p className="text-[11px] text-slate-500">Bring tax invoices/receipts to hearing</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Excluded Lay-Time Notes</p>
          <p className="text-xl font-mono font-semibold text-amber-800 tabular-nums">
            {formatAudCurrency(summary.nonClaimableTotal)}
          </p>
          <p className="text-[11px] text-slate-500">Auto-excluded from PDF per Cachia v Hanes</p>
        </div>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50/70 border border-slate-200 rounded-md p-4 space-y-3.5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="disb-date" className="block text-xs font-semibold text-slate-700 mb-1">
              Date Paid
            </label>
            <input
              id="disb-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="disb-cat" className="block text-xs font-semibold text-slate-700 mb-1">
              Disbursement Category
            </label>
            <select
              id="disb-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as DisbursementCategory)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="disb-amt" className="block text-xs font-semibold text-slate-700 mb-1">
              Amount (AUD $)
            </label>
            <input
              id="disb-amt"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 64.00"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>
        </div>

        {category === 'Personal Time / Lost Wages (Caution)' && (
          <div className="flex items-start gap-2 text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded p-3">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Cachia v Hanes Warning:</strong> Australian courts do not award self-represented litigants fees for their own preparation time or general lost wages as party-party costs. Entries in this category are tracked for personal reference only and excluded from your formal claimable PDF total.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label htmlFor="disb-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Expense Description
            </label>
            <input
              id="disb-desc"
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Originating application filing fee"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label htmlFor="disb-sup" className="block text-xs font-semibold text-slate-700 mb-1">
              Registry / Payee
            </label>
            <input
              id="disb-sup"
              type="text"
              value={supplierOrRegistry}
              onChange={(e) => setSupplierOrRegistry(e.target.value)}
              placeholder="e.g. NCAT Registry / Officeworks"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label htmlFor="disb-ref" className="block text-xs font-semibold text-slate-700 mb-1">
              Receipt / Invoice Number
            </label>
            <input
              id="disb-ref"
              type="text"
              value={receiptRef}
              onChange={(e) => setReceiptRef(e.target.value)}
              placeholder="e.g. RCPT-88412"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={receiptHeld}
              onChange={(e) => setReceiptHeld(e.target.checked)}
              className="rounded border-slate-300 text-blue-900"
            />
            <span>I hold the original tax invoice / registry receipt</span>
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Log Disbursement</span>
          </button>
        </div>
      </form>

      {/* Ledger Table */}
      {disbursements.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-md">
          No disbursements recorded yet. Log registry filing fees, service fees, printing costs, or import conduct money from your Subpoena Tracker above.
        </p>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Category &amp; Description</th>
                <th className="py-2.5 px-3 font-semibold">Receipt</th>
                <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {disbursements.map((item) => {
                const isExcluded = item.category === 'Personal Time / Lost Wages (Caution)';
                return (
                  <tr key={item.id} className={isExcluded ? 'bg-amber-50/40' : 'bg-white'}>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatAustralianDate(item.date)}
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-slate-900">{item.description}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.category}
                        {item.supplierOrRegistry ? ` · ${item.supplierOrRegistry}` : ''}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleReceiptHeld(item.id)}
                        className={`inline-flex items-center gap-1 font-medium cursor-pointer ${
                          item.receiptHeld ? 'text-emerald-800' : 'text-amber-800'
                        }`}
                      >
                        {item.receiptHeld && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>
                          {item.receiptHeld
                            ? item.receiptRef || 'Receipt Held'
                            : 'Missing Receipt'}
                        </span>
                      </button>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold tabular-nums text-right text-slate-900 whitespace-nowrap">
                      {formatAudCurrency(item.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteDisbursement(item.id)}
                        aria-label="Delete disbursement"
                        className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
