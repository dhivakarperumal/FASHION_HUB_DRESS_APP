import RNPrint from 'react-native-print';
import api, { API_BASE_URL } from '../../api';
import { getReceiptSettings } from '../Settings/receiptSettingsApi';
import Alert from '../../Components/CustomAlert';

function parseObject(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function parseArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCurrency(value) {
  const amount = Number(value);
  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getReceiptLogoSource(value) {
  const logo = String(value || '').trim();
  if (/^data:image\/(?:png|jpeg|webp);base64,/i.test(logo)) return logo;
  if (/^https?:\/\//i.test(logo)) return logo;
  if (/^\/\//.test(logo)) return `https:${logo}`;
  if (!logo) return '';

  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}/${logo.replace(/^\/+/, '')}`;
}

export function getOrderReceiptDetails(order) {
  const rawOrder = order?.raw || order || {};
  const customer = parseObject(rawOrder.customer);
  const customers = parseArray(rawOrder.customers).length
    ? parseArray(rawOrder.customers)
    : [customer].filter((item) => Object.keys(item).length > 0);
  const items = parseArray(rawOrder.items);
  const subtotal = Number(rawOrder.sub_total) || items.reduce((sum, item) => (
    sum + (Number(item.quantity) || 0) * (Number(item.price) || 0)
  ), 0);
  const discount = Math.max(0, Number(rawOrder.discount_amount) || 0);
  const gst = Math.max(0, Number(rawOrder.gst_amount) || 0);
  const delivery = Math.max(0, Number(rawOrder.delivery_charge) || 0);
  const totalAmount = Number(rawOrder.total_amount);
  const total = Number.isFinite(totalAmount)
    ? totalAmount
    : Math.max(0, subtotal - discount + gst + delivery);
  const paid = rawOrder.paid_amount != null
    ? Math.max(0, Number(rawOrder.paid_amount) || 0)
    : null;

  return {
    orderNumber: rawOrder.order_no || rawOrder.orderNumber || rawOrder.id || '—',
    status: rawOrder.status || rawOrder.order_status || 'Order Placed',
    customerName: rawOrder.customer_name || customer.name || 'Guest Customer',
    customers,
    items,
    subtotal,
    discount,
    gst,
    gstRate: Number(rawOrder.gst_rate) || 0,
    delivery,
    total,
    paid,
    balance: rawOrder.balance_due != null
      ? Math.max(0, Number(rawOrder.balance_due) || 0)
      : paid != null ? Math.max(0, total - paid) : null,
    paymentStatus: rawOrder.payment_status || 'Unpaid',
    paymentMethod: rawOrder.payment_method || 'Not specified',
    orderType: rawOrder.order_type || 'Dress Order',
    createdAt: rawOrder.created_at || rawOrder.createdAt,
  };
}

function formatAddress(parts) {
  const seen = new Set();
  const result = [];
  parts
    .filter(Boolean)
    .flatMap((part) => String(part).split(','))
    .map((segment) => segment.trim())
    .filter(Boolean)
    .forEach((segment) => {
      const key = segment.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      result.push(segment);
    });
  return result.join(', ');
}

function getBadgeTone(value) {
  const normalized = String(value || '').trim().toLowerCase();
  if (
    normalized.includes('delivered')
    || normalized.includes('completed')
    || normalized === 'paid'
  ) {
    return 'tone-success';
  }
  if (
    normalized.includes('cancel')
    || normalized.includes('overdue')
    || normalized.includes('fail')
  ) {
    return 'tone-danger';
  }
  if (normalized.includes('shipped')) {
    return 'tone-info';
  }
  if (
    normalized.includes('pending')
    || normalized.includes('unpaid')
    || normalized.includes('partial')
  ) {
    return 'tone-warning';
  }
  return 'tone-primary';
}

export function buildOrderReceiptHtml(details, receiptSettings = {}) {
  const logoSource = getReceiptLogoSource(receiptSettings.logoUrl);
  const contactLine = [
    receiptSettings.phone && `Phone: ${escapeHtml(receiptSettings.phone)}`,
    receiptSettings.email && `Email: ${escapeHtml(receiptSettings.email)}`,
  ].filter(Boolean).join(' &nbsp;&middot;&nbsp; ');
  const shopDetails = [
    receiptSettings.address
      ? `<div class="shop-detail">${escapeHtml(receiptSettings.address)}</div>`
      : '',
    contactLine
      ? `<div class="shop-detail">${contactLine}</div>`
      : '',
    receiptSettings.gstNumber
      ? `<div class="shop-gst">GSTIN: ${escapeHtml(receiptSettings.gstNumber)}</div>`
      : '',
  ].filter(Boolean).join('');
  const customers = details.customers.map((customer) => {
    const address = formatAddress([
      customer.address,
      customer.city,
      customer.district,
      customer.state,
      customer.pincode,
    ]);
    return `
      <div class="customer">
        <div class="customer-name">${escapeHtml(customer.name || details.customerName)}</div>
        ${customer.phone ? `<div class="customer-line"><span class="field-label">Phone:</span> ${escapeHtml(customer.phone)}</div>` : ''}
        ${customer.email ? `<div class="customer-line"><span class="field-label">Email:</span> ${escapeHtml(customer.email)}</div>` : ''}
        ${address ? `<div class="customer-address">${escapeHtml(address)}</div>` : ''}
      </div>
    `;
  }).join('');
  const items = details.items.map((item, index) => {
    const quantity = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;
    const variant = [item.color, item.size].filter(Boolean).join(' / ') || '—';
    return `
      <tr>
        <td class="col-center muted">${index + 1}</td>
        <td>
          <div class="product-name">${escapeHtml(item.product_name || 'Product')}</div>
          ${item.category ? `<small class="product-meta">${escapeHtml(item.category)}</small>` : ''}
        </td>
        <td class="variant-cell">${escapeHtml(variant)}</td>
        <td class="col-center tabular">${quantity}</td>
        <td class="numeric tabular">${formatCurrency(price)}</td>
        <td class="numeric tabular amount-cell">${formatCurrency(quantity * price)}</td>
      </tr>
    `;
  }).join('');
  const unitCount = details.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const orderTone = getBadgeTone(details.status);
  const paymentTone = getBadgeTone(details.paymentStatus);
  const balanceNote = details.balance != null
    ? (details.balance > 0
      ? `Balance pending: <strong>${formatCurrency(details.balance)}</strong>`
      : 'Payment settled in full')
    : '';

  return `<!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Order #${escapeHtml(details.orderNumber)} receipt</title>
        <style>
          @page { size: A4; margin: 12mm; }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          body {
            margin: 0;
            padding: 0;
            background: #ffffff;
            color: #2c1b22;
            font-family: Roboto, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif;
            font-size: 12.5px;
            line-height: 1.45;
          }
          .tabular { font-variant-numeric: tabular-nums; }
          .receipt {
            max-width: 780px;
            margin: 0 auto;
            border: 1px solid #e8dad4;
            border-radius: 12px;
            background: #ffffff;
          }
          .accent-bar {
            height: 6px;
            margin: -1px -1px 0;
            border-radius: 12px 12px 0 0;
            background: linear-gradient(90deg, #4a1730 0%, #7a284e 52%, #c9a45c 100%);
          }
          .brand {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 20px;
            padding: 20px 24px 18px;
            background: #fffbf7;
            border-bottom: 1px solid #e8dad4;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .brand-identity {
            display: flex;
            align-items: center;
            gap: 15px;
            min-width: 0;
            flex: 1;
          }
          .brand-logo-wrap {
            width: 88px;
            height: 80px;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 6px;
            border: 1px solid #e8dad4;
            border-radius: 12px;
            background: #ffffff;
          }
          .brand-logo {
            max-width: 100%;
            max-height: 100%;
            width: auto;
            height: auto;
            object-fit: contain;
            display: block;
          }
          .brand-shop {
            min-width: 0;
            overflow-wrap: anywhere;
          }
          .brand-shop-name {
            margin: 0 0 5px;
            font-family: Georgia, 'Noto Serif', 'Times New Roman', serif;
            font-size: 21px;
            font-weight: 700;
            line-height: 1.2;
            color: #4a1730;
            letter-spacing: 0.2px;
          }
          .shop-detail {
            margin-top: 2px;
            font-size: 11px;
            line-height: 1.45;
            color: #5c4b53;
            white-space: pre-line;
          }
          .shop-gst {
            display: inline-block;
            margin-top: 6px;
            padding: 2px 8px;
            border: 1px solid #e3cb93;
            border-radius: 5px;
            background: #fff8eb;
            color: #705524;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.4px;
          }
          .receipt-title {
            flex-shrink: 0;
            text-align: right;
            min-width: 165px;
          }
          .eyebrow {
            color: #92743b;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1.8px;
            text-transform: uppercase;
          }
          .order-number {
            margin-top: 4px;
            font-size: 20px;
            font-weight: 800;
            color: #4a1730;
            letter-spacing: -0.2px;
            line-height: 1.2;
          }
          .order-date {
            margin-top: 4px;
            font-size: 11px;
            color: #6e5d65;
          }
          .status, .inline-pill {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            border-radius: 999px;
            font-weight: 700;
            letter-spacing: 0.2px;
            white-space: nowrap;
          }
          .status {
            margin-top: 9px;
            padding: 4px 12px;
            font-size: 10.5px;
          }
          .status-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: currentColor;
            flex-shrink: 0;
          }
          .inline-pill {
            padding: 1px 8px;
            font-size: 10px;
          }
          .tone-primary { border: 1px solid #e4c4d5; background: #fbf2f7; color: #7a284e; }
          .tone-success { border: 1px solid #bfe0cd; background: #f0f8f3; color: #265d40; }
          .tone-warning { border: 1px solid #ecd8ad; background: #fdf8ee; color: #8a5a12; }
          .tone-danger { border: 1px solid #f0c6c6; background: #fdf2f2; color: #962626; }
          .tone-info { border: 1px solid #c4d9ec; background: #f1f6fa; color: #285a82; }
          .receipt-body { padding: 20px 24px 8px; }
          .columns {
            display: grid;
            grid-template-columns: 1.15fr 1fr;
            gap: 14px;
            margin-bottom: 20px;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .panel {
            padding: 14px 16px;
            border: 1px solid #e8dad4;
            border-radius: 10px;
            background: #fffdfa;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .panel-title {
            margin: 0 0 10px;
            padding-bottom: 7px;
            border-bottom: 1px solid #efe4dd;
            color: #7a284e;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1.3px;
            text-transform: uppercase;
          }
          .customer + .customer {
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px dashed #e8dad4;
          }
          .customer-name {
            font-size: 13.5px;
            font-weight: 700;
            color: #2c1b22;
            margin-bottom: 4px;
          }
          .customer-line {
            margin-top: 3px;
            font-size: 11.5px;
            color: #3d2a32;
          }
          .field-label {
            color: #806f76;
            font-weight: 600;
          }
          .customer-address {
            margin-top: 6px;
            font-size: 11.5px;
            line-height: 1.5;
            color: #5c4b53;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            padding: 4px 0;
            font-size: 11.5px;
          }
          .detail-row > span:first-child { color: #6e5d65; }
          .detail-row > strong { color: #2c1b22; font-weight: 700; text-align: right; }
          .detail-divider {
            margin: 6px 0;
            border-top: 1px solid #efe4dd;
          }
          .balance-due > strong { color: #7a284e; }
          .balance-clear > strong { color: #265d40; }
          .items-heading-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 9px;
          }
          .items-heading {
            color: #7a284e;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1.3px;
            text-transform: uppercase;
          }
          .items-badge {
            padding: 2px 9px;
            border-radius: 999px;
            background: #fbf2f7;
            border: 1px solid #e4c4d5;
            color: #7a284e;
            font-size: 10px;
            font-weight: 700;
          }
          .table-wrap { width: 100%; }
          table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 0;
            table-layout: fixed;
          }
          thead { display: table-header-group; }
          tr { break-inside: avoid; page-break-inside: avoid; }
          th {
            padding: 10px 9px;
            background: #4a1730;
            color: #ffffff;
            border-bottom: 2px solid #c9a45c;
            font-size: 9.5px;
            font-weight: 700;
            letter-spacing: 0.7px;
            text-transform: uppercase;
            text-align: left;
            vertical-align: middle;
          }
          th:first-child { border-top-left-radius: 9px; }
          th:last-child { border-top-right-radius: 9px; }
          td {
            padding: 12px 9px;
            border-bottom: 1px solid #efe4dd;
            background: #ffffff;
            font-size: 11.5px;
            color: #2c1b22;
            text-align: left;
            vertical-align: top;
            overflow-wrap: break-word;
          }
          tbody td:first-child { border-left: 1px solid #e8dad4; }
          tbody td:last-child { border-right: 1px solid #e8dad4; }
          tbody tr:nth-child(even) td { background: #fffbf7; }
          tbody tr:last-child td { border-bottom-color: #e8dad4; }
          tbody tr:last-child td:first-child { border-bottom-left-radius: 9px; }
          tbody tr:last-child td:last-child { border-bottom-right-radius: 9px; }
          .product-name {
            font-size: 12px;
            font-weight: 700;
            color: #2c1b22;
            line-height: 1.35;
          }
          .product-meta {
            display: block;
            margin-top: 3px;
            font-size: 10.5px;
            color: #806f76;
          }
          .variant-cell { color: #5c4b53; font-size: 11px; }
          .amount-cell { font-weight: 700; color: #2c1b22; }
          .muted { color: #806f76; }
          .col-center { text-align: center; }
          .numeric { text-align: right; white-space: nowrap; }
          .col-sno { width: 7%; }
          .col-product { width: 38%; }
          .col-variant { width: 17%; }
          .col-qty { width: 8%; }
          .col-price { width: 15%; }
          .col-amount { width: 15%; }
          .empty-row { text-align: center; color: #806f76; padding: 18px 12px; }
          .summary {
            display: grid;
            grid-template-columns: 1fr 1.05fr;
            gap: 14px;
            margin-top: 16px;
            align-items: start;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .notes {
            border-left: 4px solid #c9a45c;
            border-radius: 8px;
            background: #fffbf7;
          }
          .note-line {
            font-size: 11.5px;
            color: #5c4b53;
            line-height: 1.5;
          }
          .note-line + .note-line { margin-top: 5px; }
          .note-line strong { color: #2c1b22; }
          .discount-row > strong { color: #265d40; }
          .detail-row > strong.free-delivery { color: #265d40; }
          .totals-panel { padding: 14px 16px; }
          .grand-total {
            margin: 10px -16px -14px;
            padding: 12px 16px;
            border-radius: 0 0 9px 9px;
            background: #4a1730;
          }
          .grand-total > span:first-child {
            color: #e3cb93;
            font-size: 11.5px;
            font-weight: 700;
            letter-spacing: 0.7px;
            text-transform: uppercase;
          }
          .grand-total > strong {
            color: #ffffff;
            font-size: 16px;
            font-weight: 800;
          }
          .footer {
            position: relative;
            margin: 18px 24px 0;
            padding: 16px 14px 20px;
            border-top: 1px solid #e8dad4;
            color: #6e5d65;
            text-align: center;
            font-size: 11px;
            line-height: 1.55;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .footer::before {
            content: '';
            position: absolute;
            top: -1px;
            left: 50%;
            width: 56px;
            height: 2px;
            transform: translateX(-50%);
            background: #c9a45c;
          }
          .footer-message { white-space: pre-line; overflow-wrap: anywhere; }
          @media screen and (max-width: 560px) {
            body { padding: 10px; }
            .receipt { width: 100%; max-width: 100%; }
            .brand { flex-direction: column; padding: 16px; }
            .brand-identity { flex-direction: column; align-items: flex-start; gap: 10px; }
            .brand-logo-wrap { width: 72px; height: 64px; }
            .receipt-title { text-align: left; min-width: 0; }
            .receipt-body { padding: 16px 16px 4px; }
            .columns, .summary { grid-template-columns: minmax(0, 1fr); }
            .table-wrap { overflow-x: auto; }
            table { min-width: 520px; }
            .footer { margin: 14px 16px 0; }
          }
          @media print {
            body { margin: 0; padding: 0; }
            .receipt { max-width: none; }
            .table-wrap { overflow: visible; }
          }
        </style>
      </head>
      <body>
        <main class="receipt">
          <div class="accent-bar"></div>
          <header class="brand">
            <div class="brand-identity">
              ${logoSource ? `<div class="brand-logo-wrap"><img class="brand-logo" src="${escapeHtml(logoSource)}" alt="Shop logo"></div>` : ''}
              <div class="brand-shop">
                <h1 class="brand-shop-name">${escapeHtml(receiptSettings.shopName || 'Fashion Hub & Dress Studio')}</h1>
                ${shopDetails}
              </div>
            </div>
            <div class="receipt-title">
              <div class="eyebrow">Order Receipt</div>
              <div class="order-number tabular">#${escapeHtml(details.orderNumber)}</div>
              <div class="order-date tabular">${escapeHtml(formatDate(details.createdAt))}</div>
              <span class="status ${orderTone}"><span class="status-dot"></span>${escapeHtml(details.status)}</span>
            </div>
          </header>
          <div class="receipt-body">
            <section class="columns">
              <div class="panel">
                <div class="panel-title">Billed &amp; shipped to</div>
                ${customers || `<div class="customer"><div class="customer-name">${escapeHtml(details.customerName)}</div></div>`}
              </div>
              <div class="panel">
                <div class="panel-title">Order &amp; payment details</div>
                <div class="detail-row"><span>Order type</span><strong>${escapeHtml(details.orderType)}</strong></div>
                <div class="detail-row"><span>Payment method</span><strong>${escapeHtml(details.paymentMethod)}</strong></div>
                <div class="detail-row"><span>Payment status</span><span class="inline-pill ${paymentTone}">${escapeHtml(details.paymentStatus)}</span></div>
                ${(details.paid != null || details.balance != null) ? '<div class="detail-divider"></div>' : ''}
                ${details.paid != null ? `<div class="detail-row"><span>Amount paid</span><strong class="tabular">${formatCurrency(details.paid)}</strong></div>` : ''}
                ${details.balance != null ? `<div class="detail-row ${details.balance > 0 ? 'balance-due' : 'balance-clear'}"><span>Balance due</span><strong class="tabular">${formatCurrency(details.balance)}</strong></div>` : ''}
              </div>
            </section>
            <div class="items-heading-row">
              <div class="items-heading">Order items</div>
              <span class="items-badge tabular">${details.items.length} product${details.items.length === 1 ? '' : 's'} &middot; ${unitCount} unit${unitCount === 1 ? '' : 's'}</span>
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th class="col-sno col-center">S.No.</th>
                    <th class="col-product">Product</th>
                    <th class="col-variant">Color / size</th>
                    <th class="col-qty col-center">Qty</th>
                    <th class="col-price numeric">Unit price</th>
                    <th class="col-amount numeric">Amount</th>
                  </tr>
                </thead>
                <tbody>${items || '<tr><td class="empty-row" colspan="6">No item breakdown available.</td></tr>'}</tbody>
              </table>
            </div>
            <section class="summary">
              <div class="panel notes">
                <div class="panel-title">Summary notes</div>
                <div class="note-line">Items count: <strong>${details.items.length} product(s) (${unitCount} unit(s))</strong></div>
                ${balanceNote ? `<div class="note-line">${balanceNote}</div>` : ''}
              </div>
              <div class="panel totals-panel">
                <div class="detail-row"><span>Subtotal</span><strong class="tabular">${formatCurrency(details.subtotal)}</strong></div>
                ${details.discount > 0 ? `<div class="detail-row discount-row"><span>Discount</span><strong class="tabular">&minus;${formatCurrency(details.discount)}</strong></div>` : ''}
                ${details.gst > 0 ? `<div class="detail-row"><span>GST (${escapeHtml(details.gstRate)}%)</span><strong class="tabular">${formatCurrency(details.gst)}</strong></div>` : ''}
                <div class="detail-row"><span>Delivery</span><strong class="tabular ${details.delivery > 0 ? '' : 'free-delivery'}">${details.delivery > 0 ? formatCurrency(details.delivery) : 'Free'}</strong></div>
                <div class="detail-row grand-total"><span>Grand total</span><strong class="tabular">${formatCurrency(details.total)}</strong></div>
              </div>
            </section>
          </div>
          ${receiptSettings.footerMessage ? `<footer class="footer footer-message">${escapeHtml(receiptSettings.footerMessage)}</footer>` : '<div style="height:16px"></div>'}
        </main>
      </body>
    </html>`;
}

async function getOrderFromApi(order) {
  const requestedOrder = order?.raw || order;
  if (!requestedOrder) throw new Error('Order details are unavailable.');

  const orderId = requestedOrder.id ?? requestedOrder._id ?? requestedOrder.order_id;
  const orderNumber = requestedOrder.order_no
    || requestedOrder.orderNumber
    || requestedOrder.orderNo;
  if (orderId == null && !orderNumber) {
    throw new Error('Order ID is unavailable.');
  }

  const { data } = await api.get('/orders', { params: { status: 'all' } });
  const orders = Array.isArray(data) ? data : data?.orders || data?.data;
  if (!Array.isArray(orders)) throw new Error('The orders response was not a list.');

  const foundOrder = orders.find((item) => (
    (orderId != null && String(item.id ?? item._id ?? item.order_id) === String(orderId))
    || (orderNumber && String(item.order_no || item.orderNumber) === String(orderNumber))
  ));
  if (!foundOrder) throw new Error(`Order #${orderNumber || orderId} was not found.`);
  return foundOrder;
}

export async function printOrderReceipt(order) {
  const [orderFromApi, receiptSettings] = await Promise.all([
    getOrderFromApi(order),
    getReceiptSettings(),
  ]);
  const details = getOrderReceiptDetails(orderFromApi);
  await RNPrint.print({
    html: buildOrderReceiptHtml(details, receiptSettings),
    jobName: `Order-${details.orderNumber}`,
  });
}

export function showOrderPrintError(error) {
  Alert.alert('Could not print receipt', error?.message || 'Please try again.');
}
