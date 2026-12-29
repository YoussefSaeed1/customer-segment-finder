import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { csvReader, segmenter, classify, toCSV, SEGMENTS } from '../lib/engine.js'; import { call, unknownNumbers, spelledNumber } from '../lib/facts.js';
const run = (text, cut = 7) => { const s = segmenter(), c = csvReader(r => s.row(r)); for (let i = 0; i < text.length; i += cut) c.push(text.slice(i, i + cut)); c.end(); return s.finish(); };
const H = 'Invoice,StockCode,Quantity,InvoiceDate,Price,Customer ID\n';
test('sample file gives the notebook segments', () => { const r = run(fs.readFileSync(new URL('../sample_invoices.csv', import.meta.url), 'utf8'), 9973), e = JSON.parse(fs.readFileSync(new URL('./sample_expected.json', import.meta.url))); assert.equal(r.ref, '2011-12-10'); assert.equal(r.customers.length, Object.keys(e).length); for (const c of r.customers) assert.equal(c.s, e[c.id], c.id); });
test('quotes, semicolons, BOM and old column names', () => { const r = run('\uFEFFInvoiceNo;StockCode;Description;Quantity;InvoiceDate;UnitPrice;CustomerID\r\n1;12345;"A; ""big"" one\nhere";2;2011-01-05;3.5;77.0\r\n'); assert.equal(r.customers[0].id, '77'); assert.equal(r.customers[0].x[2], 7); });
test('dates: order found or refused', () => { assert.match(run(H + '1,12345,1,13/1/2011 8:00,2,5\n2,12345,1,2/1/2011 8:00,2,5\n').notes[0], /day\/month/); assert.throws(() => run(H + '1,12345,1,2/1/2011,2,5\n'), /can be read as/); assert.throws(() => run(H + '1,12345,1,13/1/2011,2,5\n1,12346,1,1/13/2011,2,5\n'), /mix/); });
test('bad files say why', () => { assert.throws(() => run('a,b\n1,2\n'), /missing: Invoice/); assert.throws(() => run(H), /no rows/); assert.throws(() => run(H + 'C1,12345,-1,2011-01-01,2,5\n'), /positive net spend/); });
test('returns lower spend and set the return rate', () => { const r = run(H + '1,12345,10,2011-01-01,10,5\nC2,12345,-2,2011-01-02,10,5\n'); assert.deepEqual(r.customers[0].x, [1, 1, 80, .2, 1, 1]); });
test('download is safe in Excel', () => assert.match(toCSV([{ id: '=1+1', x: [1, 1, 1, 0, 1, 1], s: 0 }]), /'=1\+1,Lapsed/));
test('chat functions', () => { assert.equal(call('classify_customer', { days_since_last_purchase: 23, orders: 6, net_spend_gbp: 5611.73, returned_pct: 0, days_since_first_purchase: 425, different_products: 103 }).segment, 'Loyal high-value'); assert.ok(call('classify_customer', { orders: 5 }).error); assert.ok(call('constructor').error); });
test('unknown numbers are caught', () => { const r = [call('get_segments')]; assert.deepEqual(unknownNumbers('38.5% of customers, about 86% of spend, £2,809', r, ''), []); assert.deepEqual(unknownNumbers('Sales will grow 17.3%', r, ''), ['17.3']); assert.deepEqual(unknownNumbers('٣٨٫٥٪ من العملاء', r, ''), []); });
test('numbers in words are caught', () => { for (const s of ['حوالي تسعة وعشرين في المية من العملاء', 'about thirty percent', 'بيشكلوا التلت في المية']) assert.ok(spelledNumber(s), s); for (const s of ['دول 29.1% من العملاء', '29.1 في المية من العملاء', 'Loyal high-value: 38.5%']) assert.ok(!spelledNumber(s), s); });
test('an invoice such as CA-2017 is a sale, C123 a return', () => { const r = run(H + 'CA-2017-1,12345,2,2011-01-01,5,7\nC123,12345,-1,2011-01-02,5,7\n'); assert.equal(r.customers[0].x[2], 5); });
test('other column names are suggested, then used', () => {
  const text = 'Order ID,Order Date,Customer ID,Customer Name,Segment,Product ID,Sales,Quantity\nA1,2017-01-05,K1,Ann,Home,P1,30,3\n';
  let e; try { run(text); } catch (x) { e = x; } assert.deepEqual(e.guess, { invoice: 0, code: 5, qty: 7, date: 1, price: 6, id: 2 });
  const s = segmenter(e.guess, true), c = csvReader(r => s.row(r)); c.push(text); c.end(); const r = s.finish(); assert.equal(r.customers[0].x[2], 30); assert.equal(r.shift.length, 6);
});
