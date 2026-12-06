import { useState } from "react";
import { ArrowDown, ArrowRight, Bank, DownloadSimple, Receipt, TrendUp, Wallet } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, DataTable, Panel, Select } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { HBarList } from "../../components/admin/AdminCharts";
import { can, updateInvoiceStatus, useCurrentUser, useDb } from "../../lib/store";
import { financeSummary, toNgn } from "../../lib/metrics";
import { downloadFile, formatDate, money, toCsv } from "../../lib/utils";
import type { Invoice } from "../../lib/types";

const STATUS_OPTIONS = [
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "overdue", label: "Overdue" },
];

export function FinancePage() {
  const db = useDb();
  const user = useCurrentUser();
  const finance = financeSummary(db);
  const canWrite = can(user?.role, "finance:write");
  const [feedback, setFeedback] = useState("");

  const clientRevenue = db.clients.map((client) => ({ label: client.name, value: toNgn(client.arr, client.currency), color: "bg-mint-400" }));
  const expenseBreakdown = db.expenses.map((expense) => ({ label: expense.label, value: toNgn(expense.amount, expense.currency), color: "bg-amber-400" }));

  const exportInvoices = () => {
    downloadFile("tk-invoices.csv", toCsv(db.invoices.map((invoice) => ({
      reference: invoice.ref,
      client: db.clients.find((client) => client.id === invoice.clientId)?.name ?? "",
      amount: invoice.amount,
      currency: invoice.currency,
      status: invoice.status,
      issued: invoice.issued,
      due: invoice.due,
    }))), "text/csv");
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Intelligence"
        title="Finance overview"
        description="Commercial snapshot from issued invoices, recorded expenses and recurring client revenue. This is not a statutory ledger."
        actions={<button type="button" onClick={exportInvoices} className="btn btn-secondary btn-sm"><DownloadSimple size={12} /> Export invoices</button>}
      />

      {feedback && <div className="mb-3 rounded-lg border border-electric-400/20 bg-electric-500/[0.05] p-3 text-[10px] text-mist-300">{feedback}</div>}

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
        <AdminStat label="Collected" value={money(finance.collected, "NGN", true)} hint="Paid invoices" tone="mint" icon={<Wallet size={13} />} />
        <AdminStat label="Outstanding" value={money(finance.expected, "NGN", true)} hint="Pending + overdue" tone="amber" icon={<Receipt size={13} />} />
        <AdminStat label="Overdue" value={money(finance.overdue, "NGN", true)} hint="Requires follow-up" tone="rose" icon={<ArrowDown size={13} />} />
        <AdminStat label="Recurring / month" value={money(finance.mrr, "NGN", true)} hint="Client ARR ÷ 12" tone="cyan" icon={<TrendUp size={13} />} />
        <AdminStat label="Expenses" value={money(finance.expenses, "NGN", true)} hint="Recorded this period" tone="violet" icon={<Bank size={13} />} />
        <AdminStat label="Operating margin" value={`${finance.margin}%`} hint="Collected minus expense" tone={finance.margin >= 40 ? "mint" : "amber"} icon={<TrendUp size={13} />} />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Invoices" description="Issued invoices in the demo workspace" noPadding>
          <DataTable
            rows={db.invoices}
            minWidth={760}
            columns={[
              { key: "ref", header: "Invoice", render: (invoice: Invoice) => <div><div className="font-mono text-[10px] text-mist-200">{invoice.ref}</div><div className="mt-0.5 text-[8.5px] text-mist-600">{db.clients.find((client) => client.id === invoice.clientId)?.name}</div></div> },
              { key: "amount", header: "Amount", render: (invoice: Invoice) => <span className="font-mono text-[10.5px] text-mist-100">{money(invoice.amount, invoice.currency)}</span> },
              { key: "issued", header: "Issued", render: (invoice: Invoice) => <span className="text-[9px] text-mist-500">{formatDate(invoice.issued)}</span> },
              { key: "due", header: "Due", render: (invoice: Invoice) => <span className="text-[9px] text-mist-500">{formatDate(invoice.due)}</span> },
              { key: "status", header: "Status", render: (invoice: Invoice) => <StatusBadge status={invoice.status} /> },
              { key: "action", header: "Update", render: (invoice: Invoice) => canWrite ? <Select value={invoice.status} onChange={(value) => { try { updateInvoiceStatus(invoice.id, value as Invoice["status"]); setFeedback(`${invoice.ref} marked ${value}.`); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update invoice."); } }} options={STATUS_OPTIONS} label={`Update ${invoice.ref}`} className="w-[95px]" /> : <span className="text-[8px] text-mist-600">Read-only</span> },
            ]}
          />
        </Panel>

        <div className="space-y-3">
          <Panel title="Revenue by client" description="Annualised contract value · Naira equivalent">
            <HBarList items={clientRevenue} format={(value) => money(value, "NGN", true)} />
          </Panel>
          <Panel title="Expense categories" description="Recorded operating costs">
            <HBarList items={expenseBreakdown} format={(value) => money(value, "NGN", true)} />
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[9px]"><span className="text-mist-500">Total recorded</span><span className="font-mono text-mist-200">{money(finance.expenses, "NGN")}</span></div>
          </Panel>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Panel title="Payment integration" description="Current configuration status">
          <div className="flex items-start gap-3 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3">
            <Bank size={17} className="mt-0.5 text-amber-400" />
            <div>
              <div className="text-[10.5px] font-medium text-mist-200">No payment provider connected</div>
              <p className="mt-1 text-[9px] leading-4 text-mist-500">Invoice status is updated manually in this environment. A production deployment should connect a provider such as Paystack or Stripe through the server API, with webhook verification and reconciliation controls. No live payment is simulated.</p>
            </div>
          </div>
        </Panel>
        <Panel title="Financial controls" description="What the internal platform enforces">
          <ul className="space-y-2 text-[9px] leading-4 text-mist-400">
            <li className="flex gap-2"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-mint-400" />Only the owner role can record invoice status changes or accepted proposal values.</li>
            <li className="flex gap-2"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-mint-400" />All changes are written to the audit log with actor and timestamp.</li>
            <li className="flex gap-2"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-mint-400" />Figures shown are management estimates from demo data, not statutory accounts.</li>
            <li className="flex gap-2"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-mint-400" />AI may summarise finance data but cannot initiate payments or change prices.</li>
          </ul>
          <button type="button" onClick={() => setFeedback("Finance detail is refreshed from the current workspace records.")} className="btn btn-secondary btn-sm mt-3">Refresh figures <ArrowRight size={12} /></button>
        </Panel>
      </div>
    </>
  );
}
