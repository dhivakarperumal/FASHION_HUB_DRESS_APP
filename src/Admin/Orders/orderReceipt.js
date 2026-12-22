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

export function buildOrderReceiptHtml(details, receiptSettings = {}) {
  const logoSource = getReceiptLogoSource(receiptSettings.logoUrl);
  const customers = details.customers.map((customer) => {
    const address = [
      customer.address,
      customer.city,
      customer.district,
      customer.state,
      customer.pincode,
    ].filter(Boolean).join(', ');
    return `
      <div class="customer">
        <strong>${escapeHtml(customer.name || details.customerName)}</strong>
        ${customer.phone ? `<div>Phone: ${escapeHtml(customer.phone)}</div>` : ''}
        ${customer.email ? `<div>Email: ${escapeHtml(customer.email)}</div>` : ''}
        ${address ? `<div>${escapeHtml(address)}</div>` : ''}
      </div>
    `;
  }).join('');
  const items = details.items.map((item, index) => {
    const quantity = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;
    const variant = [item.color, item.size].filter(Boolean).join(' / ') || '—';
    return `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${escapeHtml(item.product_name || 'Product')}</strong>${item.category ? `<small>${escapeHtml(item.category)}</small>` : ''}</td>
        <td>${escapeHtml(variant)}</td>
        <td class="numeric">${quantity}</td>
        <td class="numeric">${formatCurrency(price)}</td>
        <td class="numeric"><strong>${formatCurrency(quantity * price)}</strong></td>
      </tr>
    `;
  }).join('');
  const unitCount = details.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  return `<!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Order #${escapeHtml(details.orderNumber)} receipt</title>
        <style>
          @page { size: A4; margin: 14mm; }
          * { box-sizing: border-box; }
          body { margin: 0; color: #381024; font: 12px Arial, sans-serif; }
          .receipt { max-width: 760px; margin: 0 auto; }
          .brand { display: flex; justify-content: space-between; gap: 20px; padding: 8px 0 16px; border-bottom: 1px solid #e8d5c2; }
          .brand-info { display: flex; align-items: center; gap: 12px; }
          .brand-logo { width: 64px; height: 64px; object-fit: contain; }
          h1 { margin: 0 0 6px; font-size: 20px; color: #4a1034; }
          .muted, small { color: #776779; }
          .receipt-title { text-align: right; }
          .eyebrow { color: #8d235b; font-size: 9px; font-weight: bold; letter-spacing: 1.4px; text-transform: uppercase; }
          .order-number { margin-top: 5px; font-size: 17px; font-weight: bold; }
          .status { display: inline-block; margin-top: 7px; padding: 5px 10px; border: 1px solid #e4c4d5; border-radius: 20px; background: #fbf2f7; color: #701e50; font-size: 10px; font-weight: bold; }
          .columns { display: grid; grid-template-columns: 1.2fr 1fr; gap: 12px; margin: 16px 0; }
          .panel { padding: 12px; border: 1px solid #ead8c7; border-radius: 8px; background: #fffdfa; }
          .panel-title { margin-bottom: 8px; color: #701e50; font-size: 9px; font-weight: bold; letter-spacing: 1.2px; text-transform: uppercase; }
          .customer + .customer { margin-top: 8px; padding-top: 8px; border-top: 1px solid #eee3d9; }
          .customer div { margin-top: 4px; }
          .detail-row, .total-row { display: flex; justify-content: space-between; gap: 12px; margin-top: 6px; }
          .detail-row span:first-child { color: #776779; }
          .items-heading { margin: 18px 0 8px; color: #701e50; font-size: 10px; font-weight: bold; letter-spacing: 1.2px; text-transform: uppercase; }
          table { width: 100%; border-collapse: collapse; }
          thead { background: #4a1034; color: white; }
          th, td { padding: 9px 7px; border-bottom: 1px solid #ead8c7; text-align: left; vertical-align: top; }
          th { font-size: 8px; letter-spacing: .5px; text-transform: uppercase; }
          td { font-size: 10px; }
          td small { display: block; margin-top: 3px; }
          .numeric { text-align: right; white-space: nowrap; }
          .summary { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
          .notes { border-style: dashed; }
          .grand-total { margin-top: 10px; padding: 10px; border: 1px solid #e4c4d5; border-radius: 6px; background: #fbf2f7; color: #4a1034; font-weight: bold; }
          .footer { margin-top: 20px; padding-top: 12px; border-top: 1px solid #ead8c7; color: #776779; text-align: center; font-size: 10px; }
          @media print { .receipt { max-width: none; } }
        </style>
      </head>
      <body>
        <main class="receipt">
          <header class="brand">
            <div class="brand-info">
              ${logoSource ? `<img class="brand-logo" src="${escapeHtml(logoSource)}" alt="Shop logo">` : ''}
              <div>
                <h1>${escapeHtml(receiptSettings.shopName || 'Fashion Hub & Dress Studio')}</h1>
                <div class="muted">Order receipt</div>
              </div>
            </div>
            <div class="receipt-title">
              <div class="eyebrow">Order Receipt</div>
              <div class="order-number">#${escapeHtml(details.orderNumber)}</div>
              <div class="muted">${escapeHtml(formatDate(details.createdAt))}</div>
              <span class="status">${escapeHtml(details.status)}</span>
            </div>
          </header>
          <section class="columns">
            <div class="panel">
              <div class="panel-title">Billed &amp; shipped to</div>
              ${customers || `<div class="customer"><strong>${escapeHtml(details.customerName)}</strong></div>`}
            </div>
            <div class="panel">
              <div class="panel-title">Order &amp; payment details</div>
              <div class="detail-row"><span>Order type</span><strong>${escapeHtml(details.orderType)}</strong></div>
              <div class="detail-row"><span>Payment method</span><strong>${escapeHtml(details.paymentMethod)}</strong></div>
              <div class="detail-row"><span>Payment status</span><strong>${escapeHtml(details.paymentStatus)}</strong></div>
              ${details.paid != null ? `<div class="detail-row"><span>Amount paid</span><strong>${formatCurrency(details.paid)}</strong></div>` : ''}
              ${details.balance != null ? `<div class="detail-row"><span>Balance due</span><strong>${formatCurrency(details.balance)}</strong></div>` : ''}
            </div>
          </section>
          <div class="items-heading">Order items (${details.items.length})</div>
          <table>
            <thead><tr><th>S.No.</th><th>Product</th><th>Color / size</th><th class="numeric">Qty</th><th class="numeric">Unit price</th><th class="numeric">Amount</th></tr></thead>
            <tbody>${items || '<tr><td colspan="6">No item breakdown available.</td></tr>'}</tbody>
          </table>
          <section class="summary">
            <div class="panel notes">
              <div class="panel-title">Summary notes</div>
              <div class="muted">Items count: ${details.items.length} product(s) (${unitCount} unit(s))</div>
            </div>
            <div class="panel">
              <div class="detail-row"><span>Subtotal</span><strong>${formatCurrency(details.subtotal)}</strong></div>
              ${details.discount > 0 ? `<div class="detail-row"><span>Discount</span><strong>−${formatCurrency(details.discount)}</strong></div>` : ''}
              ${details.gst > 0 ? `<div class="detail-row"><span>GST (${escapeHtml(details.gstRate)}%)</span><strong>${formatCurrency(details.gst)}</strong></div>` : ''}
              <div class="detail-row"><span>Delivery</span><strong>${details.delivery > 0 ? formatCurrency(details.delivery) : 'Free'}</strong></div>
              <div class="detail-row grand-total"><span>Grand total</span><strong>${formatCurrency(details.total)}</strong></div>
            </div>
          </section>
          <footer class="footer">Thank you for shopping with Fashion Hub &amp; Dress Studio.</footer>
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
