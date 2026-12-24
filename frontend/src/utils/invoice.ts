import { formatCurrency, formatDate } from '../api/client';
import type { Order, Payment } from '../types';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function openPrintableInvoice(order: Order, payments: Payment[], customerName?: string, customerEmail?: string) {
  const subtotal = order.items.reduce((sum, i) => sum + i.lineTotal, 0);
  const discount = order.discountAmount || 0;
  const latestSuccess = payments.find((p) => p.status === 'SUCCESS') || payments[0];

  const rowsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.productName)}</td>
        <td style="text-align:center;">${item.quantity}</td>
        <td style="text-align:right;">${formatCurrency(item.unitPrice)}</td>
        <td style="text-align:right;font-weight:700;">${formatCurrency(item.lineTotal)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CartSphere Invoice ${escapeHtml(order.orderNumber)}</title>
  <style>
    * { box-sizing: border-box; font-family: Inter, system-ui, -apple-system, sans-serif; }
    body { margin: 0; padding: 32px; background: #f8fafc; color: #0f172a; }
    .sheet { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; }
    .head { background: #12151B; color: #fff; padding: 28px 32px; display: flex; justify-content: space-between; align-items: flex-start; }
    .brand { font-size: 24px; font-weight: 800; letter-spacing: -0.5px; }
    .brand span { color: #F5D51E; }
    .meta { text-align: right; font-size: 12px; color: #cbd5e1; line-height: 1.6; }
    .meta strong { color: #fff; font-size: 14px; }
    .body { padding: 28px 32px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 26px; font-size: 13px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; }
    .box h4 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
    th { text-align: left; padding: 10px 12px; background: #f1f5f9; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; border-bottom: 1px solid #cbd5e1; }
    td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
    .totals { margin-top: 20px; margin-left: auto; max-width: 280px; font-size: 13px; }
    .totals .row { display: flex; justify-content: space-between; padding: 6px 0; color: #475569; }
    .totals .grand { border-top: 2px solid #0f172a; margin-top: 8px; padding-top: 10px; font-size: 17px; font-weight: 800; color: #0f172a; }
    .foot { border-top: 1px solid #e2e8f0; padding: 18px 32px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    .print-bar { text-align: center; margin-bottom: 18px; }
    .print-btn { background: #F5D51E; color: #111419; border: none; border-radius: 999px; padding: 10px 24px; font-weight: 800; cursor: pointer; font-size: 13px; }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { border: none; border-radius: 0; }
      .print-bar { display: none; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="sheet">
    <div class="head">
      <div>
        <div class="brand">Cart<span>Sphere</span></div>
        <div style="font-size:12px;color:#94a3b8;margin-top:4px;">Tax Invoice / Order Receipt (Simulated Demo)</div>
      </div>
      <div class="meta">
        <strong>${escapeHtml(order.orderNumber)}</strong><br/>
        Issued: ${escapeHtml(formatDate(order.createdAt))}<br/>
        Order Status: ${escapeHtml(order.status)}<br/>
        Payment: ${escapeHtml(order.paymentStatus)}
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div class="box">
          <h4>Billed &amp; Shipped To</h4>
          ${customerName ? `<strong>${escapeHtml(customerName)}</strong><br/>` : ''}
          ${customerEmail ? `<span style="color:#475569;">${escapeHtml(customerEmail)}</span><br/>` : ''}
          <div style="margin-top:4px;">${escapeHtml(order.shippingAddress)}</div>
          <div style="margin-top:2px;color:#475569;">Phone: ${escapeHtml(order.shippingPhone)}</div>
        </div>
        <div class="box">
          <h4>Payment Details</h4>
          ${
            latestSuccess
              ? `<strong>${escapeHtml(latestSuccess.paymentReference)}</strong><br/>
                 Method: ${escapeHtml(latestSuccess.paymentMethod.replace('_', ' '))}<br/>
                 Status: ${escapeHtml(latestSuccess.status)}<br/>
                 Paid: ${formatCurrency(latestSuccess.amount)}`
              : '<span style="color:#64748b;">No payment recorded yet.</span>'
          }
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th style="text-align:center;">Qty</th>
            <th style="text-align:right;">Unit Price</th>
            <th style="text-align:right;">Line Total</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="totals">
        <div class="row"><span>Subtotal</span><span>${formatCurrency(subtotal)}</span></div>
        ${
          discount > 0
            ? `<div class="row" style="color:#059669;"><span>Promo (${escapeHtml(order.couponCode || 'DISCOUNT')})</span><span>-${formatCurrency(discount)}</span></div>`
            : ''
        }
        <div class="row"><span>Shipping</span><span>Free</span></div>
        <div class="row grand"><span>Total</span><span>${formatCurrency(order.totalAmount)}</span></div>
      </div>
    </div>
    <div class="foot">
      <span>Thank you for shopping with CartSphere.</span>
      <span>Simulated payment receipt &mdash; no real charge occurred.</span>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=860,height=920');
  if (!win) {
    return false;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
