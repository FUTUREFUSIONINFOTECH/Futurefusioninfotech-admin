import { Invoice, Payment, Quotation, formatINR } from '../types/domain';

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadExcel(filename: string, sheetName: string, headers: string[], rows: (string | number)[][]): void {
  const escapeXml = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const headerCells = headers.map((h) => `<th>${escapeXml(h)}</th>`).join('');
  const bodyRows = rows
    .map((r) => `<tr>${r.map((c) => `<td>${escapeXml(c)}</td>`).join('')}</tr>`)
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
<head><meta charset="utf-8" /><title>${escapeXml(sheetName)}</title></head>
<body>
<table border="1">
  <thead><tr>${headerCells}</tr></thead>
  <tbody>${bodyRows}</tbody>
</table>
</body>
</html>`;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeHtml(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function printQuotationDocument(q: Quotation): void {
  const items = q.items && q.items.length > 0
    ? q.items
    : [{ description: q.service, quantity: 1, unitPrice: q.subtotal, amount: q.subtotal }];

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Quotation ${escapeHtml(q.quotationNo)} | Future Fusion Info Tech</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #0f172a; margin: 40px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0b3d91; padding-bottom: 18px; margin-bottom: 24px; }
    .brand h1 { margin: 0; font-size: 22px; color: #0b3d91; }
    .brand p { margin: 2px 0; font-size: 12px; color: #475569; }
    .doc-meta { text-align: right; font-size: 13px; }
    .doc-meta h2 { margin: 0 0 6px; font-size: 20px; color: #0f172a; }
    .grid { display: flex; justify-content: space-between; margin-bottom: 24px; gap: 24px; }
    .box { flex: 1; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
    th { background: #0b3d91; color: #fff; text-align: left; padding: 10px 12px; }
    td { border-bottom: 1px solid #e2e8f0; padding: 10px 12px; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .totals { width: 340px; margin-left: auto; font-size: 13px; }
    .totals td { border: none; padding: 6px 8px; }
    .totals .grand { font-weight: 700; font-size: 15px; border-top: 2px solid #0f172a; color: #0b3d91; }
    .footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>Future Fusion Info Tech</h1>
      <p>Connecting Ideas. Creating Futures.</p>
      <p>Email: futurefusioninfotech@gmail.com | +91 95005 53499</p>
      <p>Web: https://futurefusioninfotech.com</p>
    </div>
    <div class="doc-meta">
      <h2>QUOTATION</h2>
      <div><strong>No:</strong> ${escapeHtml(q.quotationNo)}</div>
      <div><strong>Valid Until:</strong> ${escapeHtml(q.validityDate)}</div>
      <div><strong>Status:</strong> ${escapeHtml(q.status)}</div>
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <strong>Prepared For</strong><br/>
      ${escapeHtml(q.customerName)}<br/>
      ${escapeHtml(q.customerEmail || '')}
    </div>
    <div class="box">
      <strong>Primary Service</strong><br/>
      ${escapeHtml(q.service)}<br/>
      Advance Milestone: ${q.advancePercent ?? 40}% (${escapeHtml(formatINR(q.advanceAmount))})
    </div>
  </div>
  <table>
    <thead>
      <tr><th>Description</th><th class="num">Qty</th><th class="num">Unit Price</th><th class="num">Amount</th></tr>
    </thead>
    <tbody>
      ${items.map((item) => `
        <tr>
          <td>${escapeHtml(item.description)}</td>
          <td class="num">${item.quantity}</td>
          <td class="num">${escapeHtml(formatINR(item.unitPrice))}</td>
          <td class="num">${escapeHtml(formatINR(item.amount))}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
  <table class="totals">
    <tr><td>Subtotal</td><td class="num">${escapeHtml(formatINR(q.subtotal))}</td></tr>
    <tr><td>GST (${q.gstRate}%)</td><td class="num">${escapeHtml(formatINR(q.gstAmount))}</td></tr>
    <tr class="grand"><td>Total Quotation Value</td><td class="num">${escapeHtml(formatINR(q.total))}</td></tr>
    <tr><td>Advance Payable (${q.advancePercent ?? 40}%)</td><td class="num">${escapeHtml(formatINR(q.advanceAmount))}</td></tr>
  </table>
  ${q.notes ? `<div class="box"><strong>Terms &amp; Notes:</strong><br/>${escapeHtml(q.notes)}</div>` : ''}
  <div class="footer">Generated by Future Fusion Info Tech Business Platform. Print or Save as PDF via browser print dialog.</div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = url;
  document.body.appendChild(iframe);
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      document.body.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 1500);
  };
}

export function printInvoiceDocument(inv: Invoice): void {
  const items = inv.items && inv.items.length > 0
    ? inv.items
    : [{ description: `${inv.invoiceType} Services`, quantity: 1, unitPrice: inv.subtotal, amount: inv.subtotal }];

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(inv.invoiceType)} ${escapeHtml(inv.invoiceNo)} | Future Fusion Info Tech</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #0f172a; margin: 40px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0b3d91; padding-bottom: 18px; margin-bottom: 24px; }
    .brand h1 { margin: 0; font-size: 22px; color: #0b3d91; }
    .brand p { margin: 2px 0; font-size: 12px; color: #475569; }
    .doc-meta { text-align: right; font-size: 13px; }
    .doc-meta h2 { margin: 0 0 6px; font-size: 20px; color: #0f172a; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; font-size: 13px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
    th { background: #0f172a; color: #fff; text-align: left; padding: 10px 12px; }
    td { border-bottom: 1px solid #e2e8f0; padding: 10px 12px; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .totals { width: 340px; margin-left: auto; font-size: 13px; }
    .totals td { border: none; padding: 6px 8px; }
    .totals .grand { font-weight: 700; font-size: 15px; border-top: 2px solid #0f172a; color: #0b3d91; }
    .footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>Future Fusion Info Tech</h1>
      <p>Connecting Ideas. Creating Futures.</p>
      <p>support@futurefusioninfotech.com | +91 95005 53499</p>
    </div>
    <div class="doc-meta">
      <h2>${escapeHtml(inv.invoiceType.toUpperCase())}</h2>
      <div><strong>Document No:</strong> ${escapeHtml(inv.invoiceNo)}</div>
      <div><strong>Due Date:</strong> ${escapeHtml(inv.dueDate || 'On Receipt')}</div>
      <div><strong>Status:</strong> ${escapeHtml(inv.status)}</div>
    </div>
  </div>
  <div class="box">
    <strong>Billed To:</strong> ${escapeHtml(inv.customerName)}<br/>
    ${inv.customerEmail ? `Email: ${escapeHtml(inv.customerEmail)}<br/>` : ''}
    ${inv.customerGst ? `GSTIN: ${escapeHtml(inv.customerGst)}` : 'GSTIN: Unregistered / Individual'}
  </div>
  <table>
    <thead>
      <tr><th>Line Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr>
    </thead>
    <tbody>
      ${items.map((item) => `
        <tr>
          <td>${escapeHtml(item.description)}</td>
          <td class="num">${item.quantity}</td>
          <td class="num">${escapeHtml(formatINR(item.unitPrice))}</td>
          <td class="num">${escapeHtml(formatINR(item.amount))}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
  <table class="totals">
    <tr><td>Taxable Subtotal</td><td class="num">${escapeHtml(formatINR(inv.subtotal))}</td></tr>
    <tr><td>CGST (9%)</td><td class="num">${escapeHtml(formatINR(inv.cgst ?? 0))}</td></tr>
    <tr><td>SGST (9%)</td><td class="num">${escapeHtml(formatINR(inv.sgst ?? 0))}</td></tr>
    ${inv.igst ? `<tr><td>IGST (18%)</td><td class="num">${escapeHtml(formatINR(inv.igst))}</td></tr>` : ''}
    <tr class="grand"><td>Total Amount</td><td class="num">${escapeHtml(formatINR(inv.total))}</td></tr>
  </table>
  <div class="footer">Authorized Computer-Generated Tax Document — Future Fusion Info Tech.</div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = url;
  document.body.appendChild(iframe);
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      document.body.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 1500);
  };
}

export function printReportDocument(title: string, headers: string[], rows: (string | number)[][]): void {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)} | Future Fusion Info Tech</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #0f172a; margin: 36px; }
    h1 { color: #0b3d91; font-size: 20px; margin-bottom: 4px; }
    p { color: #475569; font-size: 12px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #0f172a; color: #fff; text-align: left; padding: 8px 10px; }
    td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; }
  </style>
</head>
<body>
  <h1>Future Fusion Info Tech — ${escapeHtml(title)}</h1>
  <p>Generated on ${new Date().toLocaleDateString('en-IN')}</p>
  <table>
    <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = url;
  document.body.appendChild(iframe);
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      document.body.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 1500);
  };
}

export function printPaymentReceipt(payment: Payment, projectTitle?: string): void {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Payment Receipt ${escapeHtml(payment.referenceNo)} | Future Fusion Info Tech</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; color: #0f172a; margin: 40px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0b3d91; padding-bottom: 18px; margin-bottom: 24px; }
    .brand h1 { margin: 0; font-size: 22px; color: #0b3d91; }
    .brand p { margin: 2px 0; font-size: 12px; color: #475569; }
    .doc-meta { text-align: right; font-size: 13px; }
    .doc-meta h2 { margin: 0 0 6px; font-size: 20px; color: #16a34a; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; font-size: 13px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
    th { background: #0b3d91; color: #fff; text-align: left; padding: 10px 12px; }
    td { border-bottom: 1px solid #e2e8f0; padding: 10px 12px; }
    .num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 700; }
    .footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>Future Fusion Info Tech</h1>
      <p>Connecting Ideas. Creating Futures.</p>
      <p>https://futurefusioninfotech.com/ | +91 95005 53499</p>
    </div>
    <div class="doc-meta">
      <h2>PAYMENT RECEIPT</h2>
      <div><strong>Receipt Ref:</strong> ${escapeHtml(payment.referenceNo)}</div>
      <div><strong>Transaction ID:</strong> ${escapeHtml(payment.transactionId || 'Verified')}</div>
      <div><strong>Paid Date:</strong> ${escapeHtml(payment.paidAt || new Date().toISOString().slice(0, 10))}</div>
    </div>
  </div>
  <div class="box">
    <strong>Received From:</strong> ${escapeHtml(payment.customerName)}<br/>
    ${payment.customerEmail ? `Email: ${escapeHtml(payment.customerEmail)}<br/>` : ''}
    ${projectTitle ? `Project: ${escapeHtml(projectTitle)}<br/>` : ''}
    <strong>Payment Gateway:</strong> ${escapeHtml(payment.gateway)}
  </div>
  <table>
    <thead>
      <tr><th>Description</th><th>Payment Type</th><th>Status</th><th class="num">Amount Paid (INR)</th></tr>
    </thead>
    <tbody>
      <tr>
        <td>${escapeHtml(projectTitle || 'Software & Digital Transformation Milestone')}</td>
        <td>${escapeHtml(payment.paymentType)}</td>
        <td>${escapeHtml(payment.status)}</td>
        <td class="num">${escapeHtml(formatINR(payment.amount))}</td>
      </tr>
    </tbody>
  </table>
  <div class="footer">Official Digital Payment Receipt — Future Fusion Info Tech (https://futurefusioninfotech.com/).</div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = url;
  document.body.appendChild(iframe);
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      document.body.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 1500);
  };
}

