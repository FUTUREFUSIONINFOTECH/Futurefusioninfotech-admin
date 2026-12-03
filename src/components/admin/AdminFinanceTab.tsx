import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { printInvoiceDocument, printPaymentReceipt, printQuotationDocument } from '../../lib/exportUtils';
import { createRecord, logAudit, sendNotification, updateRecord } from '../../lib/firestoreService';
import {
  Customer,
  Invoice,
  InvoiceType,
  LineItem,
  Payment,
  PaymentGateway,
  PaymentStatus,
  Project,
  Quotation,
  QuotationStatus,
  clampStr,
  formatINR,
  normalizeEmail,
} from '../../types/domain';

interface AdminFinanceTabProps {
  mode: 'quotations' | 'payments' | 'invoices';
  quotations: Quotation[];
  payments: Payment[];
  invoices: Invoice[];
  customers: Customer[];
  projects: Project[];
  actorUid: string;
  actorEmail: string;
  actorRole: string;
}

export const AdminFinanceTab: React.FC<AdminFinanceTabProps> = ({
  mode,
  quotations,
  payments,
  invoices,
  customers,
  projects,
  actorUid,
  actorEmail,
  actorRole,
}) => {
  const [showNewQuote, setShowNewQuote] = useState(false);
  const [showNewPayment, setShowNewPayment] = useState(false);
  const [showNewInvoice, setShowNewInvoice] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  const [qtForm, setQtForm] = useState({
    customerId: customers[0]?.id || '',
    projectId: '',
    service: 'Website & Web Portal Development',
    gstRate: 18,
    advancePercent: 40,
    validityDate: '2026-12-31',
    notes: '40% advance upon approval via Razorpay; 60% upon final staging sign-off.',
  });

  const [qtItems, setQtItems] = useState<LineItem[]>([
    { description: 'UI/UX Architecture & Responsive Web Portal', quantity: 1, unitPrice: 60000, amount: 60000 },
    { description: 'Backend API, Database & Razorpay Payment Integration', quantity: 1, unitPrice: 40000, amount: 40000 },
  ]);

  const [payForm, setPayForm] = useState({
    customerId: customers[0]?.id || '',
    projectId: projects[0]?.id || '',
    gateway: 'Razorpay' as PaymentGateway,
    paymentType: 'Advance' as Payment['paymentType'],
    amount: 40000,
    status: 'Pending' as PaymentStatus,
  });

  const [invForm, setInvForm] = useState({
    invoiceType: 'GST Invoice' as InvoiceType,
    customerId: customers[0]?.id || '',
    projectId: projects[0]?.id || '',
    description: 'Milestone Software Engineering Services',
    subtotal: 100000,
    taxMode: 'intra' as 'intra' | 'inter',
    dueDate: '2026-12-25',
  });

  function updateLineItem(idx: number, patch: Partial<LineItem>) {
    setQtItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, ...patch };
        next.amount = Number(next.quantity || 0) * Number(next.unitPrice || 0);
        return next;
      })
    );
  }

  async function handleCreateQuotation(e: React.FormEvent) {
    e.preventDefault();
    const customer = customers.find((c) => c.id === qtForm.customerId) || customers[0];
    const cleanItems = qtItems.filter((i) => i.description.trim() && i.amount >= 0);
    const subtotal = cleanItems.reduce((sum, i) => sum + Number(i.amount || 0), 0);
    const gstRate = Number(qtForm.gstRate || 18);
    const gstAmount = Math.round((subtotal * gstRate) / 100);
    const total = subtotal + gstAmount;
    const advancePercent = Number(qtForm.advancePercent || 40);
    const advanceAmount = Math.round((total * advancePercent) / 100);
    const quotationNo = `FFIT-QT-2026-${Math.floor(100 + Math.random() * 900)}`;
    const cleanEmail = normalizeEmail(customer?.email);

    const id = await createRecord('quotations', 'quot', {
      quotationNo,
      customerId: customer?.id || 'cust_general',
      customerName: customer?.companyName || 'Direct Client',
      customerEmail: cleanEmail,
      customerUid: customer?.customerUid || '',
      projectId: qtForm.projectId || '',
      service: clampStr(qtForm.service, 160),
      items: cleanItems.slice(0, 25),
      subtotal,
      gstRate,
      gstAmount,
      total,
      advancePercent,
      advanceAmount,
      validityDate: qtForm.validityDate,
      status: 'Sent',
      notes: clampStr(qtForm.notes, 1200),
    });
    await logAudit(actorUid, actorEmail, actorRole, 'CREATE_QUOTATION', 'quotations', id, `Issued quotation ${quotationNo} for ${formatINR(total)}`);
    if (customer?.customerUid) {
      await sendNotification(
        customer.customerUid,
        cleanEmail,
        `New Quotation ${quotationNo}`,
        `A quotation of ${formatINR(total)} for ${qtForm.service} is ready for review & PDF download in your Client Portal.`,
        'quotation'
      );
    }
    setShowNewQuote(false);
  }

  async function handleGenerateAdvanceLink(q: Quotation) {
    const refNo = `PAY-FFIT-${Math.floor(1000 + Math.random() * 9000)}`;
    const link = `${window.location.origin}/?portal=client&pay=${refNo}`;
    const id = await createRecord('payments', 'pay', {
      referenceNo: refNo,
      quotationId: q.id,
      invoiceId: '',
      projectId: q.projectId || '',
      customerId: q.customerId,
      customerName: q.customerName,
      customerEmail: normalizeEmail(q.customerEmail),
      customerUid: q.customerUid || '',
      gateway: 'Razorpay',
      paymentType: 'Advance',
      amount: q.advanceAmount,
      status: 'Pending',
      transactionId: '',
      paymentLink: link,
      paidAt: '',
    });
    await logAudit(actorUid, actorEmail, actorRole, 'CREATE_PAYMENT_LINK', 'payments', id, `Generated ${formatINR(q.advanceAmount)} Razorpay link for ${q.quotationNo}`);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link).catch(() => {});
    }
    setCopiedId(q.id);
    setTimeout(() => setCopiedId(''), 3000);
  }

  async function handleCreatePayment(e: React.FormEvent) {
    e.preventDefault();
    const customer = customers.find((c) => c.id === payForm.customerId) || customers[0];
    const refNo = `PAY-FFIT-${Math.floor(1000 + Math.random() * 9000)}`;
    const cleanEmail = normalizeEmail(customer?.email);

    const id = await createRecord('payments', 'pay', {
      referenceNo: refNo,
      quotationId: '',
      invoiceId: '',
      projectId: payForm.projectId || '',
      customerId: customer?.id || 'cust_general',
      customerName: customer?.companyName || 'Direct Client',
      customerEmail: cleanEmail,
      customerUid: customer?.customerUid || '',
      gateway: payForm.gateway,
      paymentType: payForm.paymentType,
      amount: Number(payForm.amount || 0),
      status: payForm.status,
      transactionId: payForm.status === 'Paid' ? `RZP_${Date.now()}` : '',
      paymentLink: `${window.location.origin}/?portal=client&pay=${refNo}`,
      paidAt: payForm.status === 'Paid' ? new Date().toISOString().slice(0, 10) : '',
    });
    await logAudit(actorUid, actorEmail, actorRole, 'CREATE_PAYMENT', 'payments', id, `Logged ${payForm.paymentType} payment ${refNo}`);
    setShowNewPayment(false);
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    const customer = customers.find((c) => c.id === invForm.customerId) || customers[0];
    const subtotal = Number(invForm.subtotal || 0);
    const isReceipt = invForm.invoiceType === 'Receipt Voucher' || invForm.invoiceType === 'Payment Receipt';
    const cgst = !isReceipt && invForm.taxMode === 'intra' ? Math.round(subtotal * 0.09) : 0;
    const sgst = !isReceipt && invForm.taxMode === 'intra' ? Math.round(subtotal * 0.09) : 0;
    const igst = !isReceipt && invForm.taxMode === 'inter' ? Math.round(subtotal * 0.18) : 0;
    const total = subtotal + cgst + sgst + igst;
    const prefix =
      invForm.invoiceType === 'GST Invoice'
        ? 'FFIT-INV'
        : invForm.invoiceType === 'Proforma Invoice'
        ? 'FFIT-PI'
        : invForm.invoiceType === 'Receipt Voucher'
        ? 'FFIT-RV'
        : 'FFIT-PR';
    const invoiceNo = `${prefix}-2026-${Math.floor(100 + Math.random() * 900)}`;
    const cleanEmail = normalizeEmail(customer?.email);

    const id = await createRecord('invoices', 'inv', {
      invoiceNo,
      invoiceType: invForm.invoiceType,
      customerId: customer?.id || 'cust_general',
      customerName: customer?.companyName || 'Direct Client',
      customerEmail: cleanEmail,
      customerGst: customer?.gstNumber || '',
      customerUid: customer?.customerUid || '',
      projectId: invForm.projectId || '',
      quotationId: '',
      items: [{ description: clampStr(invForm.description, 180), quantity: 1, unitPrice: subtotal, amount: subtotal }],
      subtotal,
      cgst,
      sgst,
      igst,
      total,
      status: isReceipt ? 'Paid' : 'Issued',
      dueDate: invForm.dueDate,
    });
    await logAudit(actorUid, actorEmail, actorRole, 'CREATE_INVOICE', 'invoices', id, `Generated ${invForm.invoiceType} ${invoiceNo}`);
    if (customer?.customerUid) {
      await sendNotification(
        customer.customerUid,
        cleanEmail,
        `New ${invForm.invoiceType}: ${invoiceNo}`,
        `${invForm.invoiceType} ${invoiceNo} for ${formatINR(total)} is now available in your Client Portal.`,
        'invoice'
      );
    }
    setShowNewInvoice(false);
  }

  if (mode === 'quotations') {
    const subtotalNum = qtItems.reduce((sum, i) => sum + Number(i.amount || 0), 0);
    const gstNum = Math.round((subtotalNum * Number(qtForm.gstRate || 0)) / 100);
    const totalNum = subtotalNum + gstNum;
    const advNum = Math.round((totalNum * Number(qtForm.advancePercent || 40)) / 100);
    const selectedCustomerProjects = projects.filter(
      (p) => p.customerId === (qtForm.customerId || customers[0]?.id)
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Project Quotation PDF Builder</h3>
            <p className="text-xs text-slate-500">
              Create itemized GST quotations per project, export official PDF, share via WhatsApp/Email, or send Razorpay advance link.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewQuote(!showNewQuote)}
            className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
          >
            {showNewQuote ? 'Close Builder' : 'Create Project Quotation'}
          </button>
        </div>

        {showNewQuote && (
          <form onSubmit={handleCreateQuotation} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Client Account</label>
                <select
                  value={qtForm.customerId || customers[0]?.id || ''}
                  onChange={(e) => setQtForm({ ...qtForm, customerId: e.target.value, projectId: '' })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.companyName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Link to Project (Optional)</label>
                <select
                  value={qtForm.projectId}
                  onChange={(e) => {
                    const proj = projects.find((p) => p.id === e.target.value);
                    setQtForm({
                      ...qtForm,
                      projectId: e.target.value,
                      service: proj ? proj.title : qtForm.service,
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="">New / Unlinked Proposal</option>
                  {selectedCustomerProjects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Primary Service / Title</label>
                <input required value={qtForm.service} onChange={(e) => setQtForm({ ...qtForm, service: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Quotation Line Items</label>
                <button
                  type="button"
                  onClick={() =>
                    setQtItems((prev) => [...prev, { description: '', quantity: 1, unitPrice: 15000, amount: 15000 }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3D91] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Line Item
                </button>
              </div>
              <div className="space-y-2">
                {qtItems.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      required
                      placeholder="Module / Deliverable description"
                      value={item.description}
                      onChange={(e) => updateLineItem(idx, { description: e.target.value })}
                      className="sm:col-span-6 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => updateLineItem(idx, { quantity: Number(e.target.value) })}
                      className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-tabular"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Unit Price (₹)"
                      value={item.unitPrice}
                      onChange={(e) => updateLineItem(idx, { unitPrice: Number(e.target.value) })}
                      className="sm:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-tabular"
                    />
                    <div className="sm:col-span-1 text-xs font-mono-tabular font-bold text-right">
                      {formatINR(item.amount)}
                    </div>
                    <div className="sm:col-span-1 text-right">
                      {qtItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setQtItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">GST Rate (%)</label>
                <input type="number" min={0} max={28} value={qtForm.gstRate} onChange={(e) => setQtForm({ ...qtForm, gstRate: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Advance Milestone (%)</label>
                <input type="number" min={10} max={100} value={qtForm.advancePercent} onChange={(e) => setQtForm({ ...qtForm, advancePercent: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Valid Until</label>
                <input type="date" required value={qtForm.validityDate} onChange={(e) => setQtForm({ ...qtForm, validityDate: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs">
              <div>Subtotal: <strong className="font-mono-tabular">{formatINR(subtotalNum)}</strong></div>
              <div>GST ({qtForm.gstRate}%): <strong className="font-mono-tabular">{formatINR(gstNum)}</strong></div>
              <div>Total Value: <strong className="font-mono-tabular text-[#0B3D91]">{formatINR(totalNum)}</strong></div>
              <div>Advance ({qtForm.advancePercent}%): <strong className="font-mono-tabular text-emerald-700">{formatINR(advNum)}</strong></div>
            </div>
            <button type="submit" disabled={customers.length === 0} className="px-5 py-2.5 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg disabled:opacity-50">
              Issue Quotation &amp; Enable PDF
            </button>
          </form>
        )}

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Quotation No</th>
                <th className="py-3 px-4">Customer &amp; Service</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">GST</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Advance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">PDF &amp; Razorpay Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {quotations.map((q) => {
                const whatsappMsg = encodeURIComponent(
                  `Hello ${q.customerName}, your Future Fusion Info Tech quotation ${q.quotationNo} for ${q.service} is ready. Total: ${formatINR(q.total)} (Advance: ${formatINR(q.advanceAmount)}). Valid until ${q.validityDate}.`
                );
                const mailSubject = encodeURIComponent(`Quotation ${q.quotationNo} — Future Fusion Info Tech`);
                return (
                  <tr key={q.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-mono-tabular font-bold text-slate-900">{q.quotationNo}</div>
                      <div className="text-xs text-slate-500">Valid: {q.validityDate}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{q.customerName}</div>
                      <div className="text-xs text-slate-500">{q.service}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">{formatINR(q.subtotal)}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-600">{formatINR(q.gstAmount)}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900">{formatINR(q.total)}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700">{formatINR(q.advanceAmount)}</td>
                    <td className="py-3 px-4">
                      <select
                        value={q.status}
                        onChange={(e) =>
                          updateRecord('quotations', q.id, { status: e.target.value as QuotationStatus })
                        }
                        className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Sent">Sent</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => printQuotationDocument(q)}
                          className="px-2.5 py-1 text-xs font-semibold bg-[#0B3D91] text-white rounded hover:bg-[#072863]"
                        >
                          Download PDF
                        </button>
                        <a
                          href={`mailto:${q.customerEmail || ''}?subject=${mailSubject}&body=${whatsappMsg}`}
                          className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100"
                        >
                          Email
                        </a>
                        <a
                          href={`https://wa.me/?text=${whatsappMsg}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200 rounded hover:bg-emerald-50"
                        >
                          WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => handleGenerateAdvanceLink(q)}
                          className="px-2.5 py-1 text-xs font-semibold text-[#0B3D91] border border-[#0B3D91]/30 rounded hover:bg-blue-50"
                        >
                          {copiedId === q.id ? 'Link Copied' : 'Razorpay Link'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === 'payments') {
    const payClientProjects = projects.filter(
      (p) => p.customerId === (payForm.customerId || customers[0]?.id)
    );
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Advance &amp; Balance Payment System (Razorpay)</h3>
            <p className="text-xs text-slate-500">
              Generate Razorpay payment links per client &amp; project and track live Paid, Pending, Failed &amp; Refunded transactions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewPayment(!showNewPayment)}
            className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
          >
            {showNewPayment ? 'Close Form' : 'Create Razorpay Link'}
          </button>
        </div>

        {showNewPayment && (
          <form onSubmit={handleCreatePayment} className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              value={payForm.customerId || customers[0]?.id || ''}
              onChange={(e) => setPayForm({ ...payForm, customerId: e.target.value, projectId: '' })}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.companyName}</option>
              ))}
            </select>
            <select
              value={payForm.projectId}
              onChange={(e) => setPayForm({ ...payForm, projectId: e.target.value })}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="">Select Project (Optional)</option>
              {payClientProjects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            <select value={payForm.gateway} onChange={(e) => setPayForm({ ...payForm, gateway: e.target.value as PaymentGateway })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="Razorpay">Razorpay (Primary)</option>
              <option value="Cashfree">Cashfree</option>
              <option value="PhonePe PG">PhonePe PG</option>
              <option value="PayU">PayU</option>
            </select>
            <select value={payForm.paymentType} onChange={(e) => setPayForm({ ...payForm, paymentType: e.target.value as Payment['paymentType'] })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="Advance">Advance</option>
              <option value="Milestone">Milestone</option>
              <option value="Balance">Balance</option>
            </select>
            <input type="number" required min={1} placeholder="Amount (INR)" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular" />
            <button type="submit" disabled={customers.length === 0} className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg disabled:opacity-50">
              Generate Payment Link
            </button>
          </form>
        )}

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Reference No</th>
                <th className="py-3 px-4">Customer &amp; Project</th>
                <th className="py-3 px-4">Type &amp; Gateway</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {payments.map((p) => {
                const projTitle = projects.find((pr) => pr.id === p.projectId)?.title;
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono-tabular font-semibold text-slate-900">
                      {p.referenceNo}
                      {p.transactionId && <div className="text-xs font-normal text-slate-500">{p.transactionId}</div>}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium">{p.customerName}</div>
                      {projTitle && <div className="text-xs text-slate-500">{projTitle}</div>}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{p.paymentType} · {p.gateway}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900">{formatINR(p.amount)}</td>
                    <td className="py-3 px-4">
                      <select
                        value={p.status}
                        onChange={(e) => {
                          const st = e.target.value as PaymentStatus;
                          updateRecord('payments', p.id, {
                            status: st,
                            paidAt: st === 'Paid' ? new Date().toISOString().slice(0, 10) : p.paidAt || '',
                          });
                        }}
                        className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Failed">Failed</option>
                        <option value="Refunded">Refunded</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        {p.status === 'Paid' && (
                          <button
                            type="button"
                            onClick={() => printPaymentReceipt(p, projTitle)}
                            className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100"
                          >
                            Receipt PDF
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (p.paymentLink && navigator.clipboard) {
                              navigator.clipboard.writeText(p.paymentLink).catch(() => {});
                            }
                            setCopiedId(p.id);
                            setTimeout(() => setCopiedId(''), 2500);
                          }}
                          className="px-3 py-1 text-xs font-semibold text-[#0B3D91] border border-[#0B3D91]/30 rounded hover:bg-blue-50"
                        >
                          {copiedId === p.id ? 'Copied' : 'Copy Link'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // INVOICES MODULE
  const invSub = Number(invForm.subtotal || 0);
  const isInvReceipt = invForm.invoiceType === 'Receipt Voucher' || invForm.invoiceType === 'Payment Receipt';
  const invGst = isInvReceipt ? 0 : Math.round(invSub * 0.18);
  const invClientProjects = projects.filter(
    (p) => p.customerId === (invForm.customerId || customers[0]?.id)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Invoice &amp; Receipt Management</h3>
          <p className="text-xs text-slate-500">
            Generate GST Invoices, Proforma Invoices, Receipt Vouchers &amp; Payment Receipts synced directly to the Client Portal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewInvoice(!showNewInvoice)}
          className="px-4 py-2 bg-[#0B3D91] text-white text-xs font-semibold rounded-lg hover:bg-[#072863]"
        >
          {showNewInvoice ? 'Close Form' : 'Generate Invoice'}
        </button>
      </div>

      {showNewInvoice && (
        <form onSubmit={handleCreateInvoice} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select value={invForm.invoiceType} onChange={(e) => setInvForm({ ...invForm, invoiceType: e.target.value as InvoiceType })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="GST Invoice">GST Invoice</option>
              <option value="Proforma Invoice">Proforma Invoice</option>
              <option value="Receipt Voucher">Receipt Voucher</option>
              <option value="Payment Receipt">Payment Receipt</option>
            </select>
            <select value={invForm.customerId || customers[0]?.id || ''} onChange={(e) => setInvForm({ ...invForm, customerId: e.target.value, projectId: '' })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.companyName}</option>
              ))}
            </select>
            <select value={invForm.projectId} onChange={(e) => setInvForm({ ...invForm, projectId: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="">Link to Project (Optional)</option>
              {invClientProjects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            <select value={invForm.taxMode} onChange={(e) => setInvForm({ ...invForm, taxMode: e.target.value as 'intra' | 'inter' })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="intra">Intra-State (9% CGST + 9% SGST)</option>
              <option value="inter">Inter-State (18% IGST)</option>
            </select>
            <input required placeholder="Line Item Description" value={invForm.description} onChange={(e) => setInvForm({ ...invForm, description: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input type="number" required placeholder="Taxable Amount (INR)" value={invForm.subtotal} onChange={(e) => setInvForm({ ...invForm, subtotal: Number(e.target.value) })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular" />
          </div>
          <div className="flex flex-wrap items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
            <span>Subtotal: <strong className="font-mono-tabular">{formatINR(invSub)}</strong></span>
            <span>GST (18%): <strong className="font-mono-tabular">{formatINR(invGst)}</strong></span>
            <span>Total Document Value: <strong className="font-mono-tabular text-[#0B3D91]">{formatINR(invSub + invGst)}</strong></span>
            <button type="submit" disabled={customers.length === 0} className="px-4 py-2 bg-[#0B3D91] text-white font-semibold rounded-lg disabled:opacity-50">
              Generate Document
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">Invoice No</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Customer &amp; GSTIN</th>
              <th className="py-3 px-4 text-right">Subtotal</th>
              <th className="py-3 px-4 text-right">GST</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {invoices.map((inv) => {
              const gstTotal = (inv.cgst || 0) + (inv.sgst || 0) + (inv.igst || 0);
              return (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono-tabular font-bold text-slate-900">{inv.invoiceNo}</td>
                  <td className="py-3 px-4 text-xs font-semibold text-slate-700">{inv.invoiceType}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{inv.customerName}</div>
                    <div className="text-xs font-mono-tabular text-slate-500">{inv.customerGst || 'Unregistered'}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular">{formatINR(inv.subtotal)}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-slate-600">{formatINR(gstTotal)}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900">{formatINR(inv.total)}</td>
                  <td className="py-3 px-4">
                    <select
                      value={inv.status}
                      onChange={(e) => updateRecord('invoices', inv.id, { status: e.target.value })}
                      className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md bg-white"
                    >
                      <option value="Issued">Issued</option>
                      <option value="Paid">Paid</option>
                      <option value="Partially Paid">Partially Paid</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => printInvoiceDocument(inv)}
                      className="px-3 py-1 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100"
                    >
                      Export PDF
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
