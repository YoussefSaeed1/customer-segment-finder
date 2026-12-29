// The same rules as the Task 3 notebook (cleaning, features) and the Task 4 model (segments).
import { MODEL as M } from './model.js';
export const FEATURES = ['Recency', 'Frequency', 'Monetary', 'ReturnRate', 'Tenure', 'DistinctProducts'];
export const SEGMENTS = ['Lapsed', 'High-return', 'New', 'Loyal high-value'];
const LOG = [1, 2, 3, 5], KEEP = new Set(['PADS', 'SP1002']), DAY = 86400000;

export const scale = x => x.map((v, j) => ((LOG.includes(j) ? Math.log1p(v) : v) - M.m[j]) / M.s[j]);
export const distances = x => { const z = scale(x); return M.c.map(c => Math.hypot(...c.map((v, j) => v - z[j]))); };
export const classify = x => { const d = distances(x); return d.indexOf(Math.min(...d)); };
export function problem(v) {
  if (v.length !== 6 || v.some(x => !Number.isFinite(x) || x < 0)) return 'Fill in all six numbers with zero or more.';
  if (v[1] < 1 || v[5] < 1) return 'A customer needs at least one order and one product.';
  if (v[2] <= 0) return 'Net spend must be above zero, as in the project.';
  if (v[3] > 1) return 'Returned share cannot be above 100%.';
  if (v[0] > v[4]) return 'The last purchase cannot be before the first one.';
  return '';
}

// ---- CSV, read piece by piece so that a large file never sits in memory as one text
export function csvReader(onRow) {
  let field = '', row = [], quoted = false, wasQuote = false, sep = '', head = '';
  const endField = () => { row.push(field); field = ''; }, endRow = () => { endField(); if (row.length > 1 || row[0] !== '') onRow(row); row = []; };
  return {
    push(text) {
      if (!sep) {                                               // wait for the whole header before choosing the separator
        head += text; if (!head.includes('\n') && head.length < 1e5) return;
        text = head.replace(/^\uFEFF/, ''); const h = text.split('\n', 1)[0]; sep = [',', ';', '\t'].sort((a, b) => h.split(b).length - h.split(a).length)[0];
      }
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) { if (wasQuote) { wasQuote = false; if (c === '"') { field += '"'; continue; } quoted = false; } else { if (c === '"') wasQuote = true; else field += c; continue; } }
        if (c === '"' && field === '') quoted = true; else if (c === sep) endField(); else if (c === '\n') endRow(); else if (c !== '\r') field += c;
      }
    },
    end() { if (field !== '' || row.length) endRow(); },
  };
}

const NAMES = { invoice: ['invoice', 'invoiceno'], code: ['stockcode'], qty: ['quantity'], date: ['invoicedate'], price: ['price', 'unitprice'], id: ['customerid'] };
const LABEL = { invoice: 'Invoice', code: 'StockCode', qty: 'Quantity', date: 'InvoiceDate', price: 'Price', id: 'Customer ID' };

// Days since 1970 for "2010-12-01 08:26", or [a, b, year] for "1/12/2010 8:26", where the order is not known yet
function day(s) {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]|$)/.exec(s);
  if (m) return whole(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?:[ T,]|$)/.exec(s);
  return m ? [+m[1], +m[2], +m[3] < 100 ? 2000 + +m[3] : +m[3]] : null;
}
function whole(y, m, d) { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t / DAY : null; }

export function segmenter() {
  let col = null, header = null; const seen = new Set(), rows = [];
  const n = { read: 0, duplicates: 0, noCustomer: 0, notProduct: 0, badPrice: 0, unreadable: 0, wrongSign: 0 };
  return {
    row(r) {
      if (!header) {
        header = r.map(h => h.toLowerCase().replace(/[^a-z]/g, '')); col = {};
        for (const k in NAMES) col[k] = header.findIndex(h => NAMES[k].includes(h));
        const miss = Object.keys(col).filter(k => col[k] < 0).map(k => LABEL[k]);
        if (miss.length) throw new Error('These columns are missing: ' + miss.join(', ') + '.');
        return;
      }
      n.read++;
      const key = r.join('\u0001'); if (seen.has(key)) { n.duplicates++; return; } seen.add(key);
      const id = r[col.id]?.trim().replace(/\.0+$/, ''); if (!id) { n.noCustomer++; return; }
      const qty = Number(r[col.qty] || NaN), price = Number(r[col.price] || NaN), date = day((r[col.date] || '').trim()), invoice = (r[col.invoice] || '').trim(), code = (r[col.code] || '').trim();
      if (!Number.isFinite(qty) || !Number.isFinite(price) || date === null || !invoice || !code) { n.unreadable++; return; }
      rows.push([invoice, code, qty, date, price, id]);
    },
    finish() {
      seen.clear(); const notes = [];
      if (!n.read) throw new Error('The file has no rows under its header.');
      if (!rows.length) throw new Error('No row has a customer, a date, a quantity and a price that the app can read.');
      const loose = rows.filter(r => Array.isArray(r[3]));
      if (loose.length) {                                       // 13/1/2010 can only be day first, 1/13/2010 only month first
        const dayFirst = loose.some(r => r[3][0] > 12), monthFirst = loose.some(r => r[3][1] > 12);
        if (dayFirst && monthFirst) throw new Error('The dates mix day/month and month/day. Please use 2010-12-01.');
        if (!dayFirst && !monthFirst) throw new Error('The dates can be read as day/month or as month/day. Please use 2010-12-01.');
        for (const r of loose) r[3] = dayFirst ? whole(r[3][2], r[3][1], r[3][0]) : whole(r[3][2], r[3][0], r[3][1]);
        notes.push(`Dates were read as ${dayFirst ? 'day/month' : 'month/day'}/year.`);
      }
      const product = r => /^\d{5}/.test(r[1]) || KEEP.has(r[1]), rule = rows.filter(product).length >= rows.length / 2;
      if (!rule) notes.push("The stock codes do not follow this project's five-digit form, so no line was removed as postage or a fee.");
      const C = new Map(); let ref = -Infinity, lines = 0;
      for (const r of rows) {
        if (r[3] === null) { n.unreadable++; continue; }
        if (rule && !product(r)) { n.notProduct++; continue; }
        if (!(r[4] > 0)) { n.badPrice++; continue; }
        const back = /^c/i.test(r[0]); if (back ? r[2] >= 0 : r[2] <= 0) { n.wrongSign++; continue; }
        lines++; let c = C.get(r[5]); if (!c) C.set(r[5], c = { inv: new Set(), code: new Set(), first: Infinity, last: -Infinity, bought: 0, back: 0 });
        if (back) c.back += r[2] * r[4]; else { c.inv.add(r[0]); c.code.add(r[1]); c.bought += r[2] * r[4]; c.first = Math.min(c.first, r[3]); c.last = Math.max(c.last, r[3]); ref = Math.max(ref, r[3]); }
      }
      ref += 1; const customers = []; let left = 0;
      for (const [id, c] of C) {
        const net = Math.round((c.bought + c.back) * 100) / 100;
        if (!c.inv.size || net <= 0) { left++; continue; }
        const x = [ref - c.last, c.inv.size, net, Math.abs(c.back) / c.bought, ref - c.first, c.code.size]; customers.push({ id, x, s: classify(x) });
      }
      if (!customers.length) throw new Error('No customer has a purchase with a positive net spend.');
      customers.sort((a, b) => b.x[2] - a.x[2]);
      if (n.wrongSign) notes.push(`${n.wrongSign.toLocaleString('en-GB')} lines had a quantity that does not match the invoice type and were left out.`);
      return { n, lines, customers, left, notes, ref: new Date(ref * DAY).toISOString().slice(0, 10) };
    },
  };
}

export function toCSV(customers) {
  const safe = s => /^[=+\-@\t]/.test(s) ? "'" + s : s, q = s => /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  return '\uFEFFCustomer ID,Segment,' + FEATURES.join(',') + '\r\n' + customers.map(c => [q(safe(c.id)), SEGMENTS[c.s], ...c.x.map((v, j) => j === 3 ? +v.toFixed(4) : v)].join(',')).join('\r\n') + '\r\n';
}
