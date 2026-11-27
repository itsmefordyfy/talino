#!/usr/bin/env node
/**
 * Makes the practice datasets of "Data Analytics and Business Intelligence with AI" (owner's brief, 2026-11-19) and every answer that lessons quote from them.
 * Everything is FICTIONAL ("Mayon Mart", a made-up Philippine retailer, and made-up people) and generated from fixed seeds, so the files and the facts never change
 * unless this script does. Writes:
 *   src/features/courses/content/catalog/courses/data-analytics-bi/datasets.ts   the CSV text, column meanings and the facts (used by lessons and a test)
 *   docs/content/DATA_ANALYTICS_FACTS.md                                          the same facts, readable, for the module writers
 * Run: node scripts/content/make-analytics-datasets.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// ---------- small helpers ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
const weighted = (r, items) => {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [item, w] of items) {
    x -= w;
    if (x < 0) return item;
  }
  return items[items.length - 1][0];
};
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const mean = (xs) => sum(xs) / xs.length;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
/** Excel QUARTILE.INC: linear interpolation on (n-1)p. */
const quantile = (xs, p) => {
  const s = [...xs].sort((a, b) => a - b);
  const h = (s.length - 1) * p;
  const lo = Math.floor(h);
  return s[lo] + (h - lo) * ((s[lo + 1] ?? s[lo]) - s[lo]);
};
const varianceSample = (xs) => {
  const m = mean(xs);
  return sum(xs.map((x) => (x - m) ** 2)) / (xs.length - 1);
};
const correlation = (xs, ys) => {
  const mx = mean(xs);
  const my = mean(ys);
  const num = sum(xs.map((x, i) => (x - mx) * (ys[i] - my)));
  return num / Math.sqrt(sum(xs.map((x) => (x - mx) ** 2)) * sum(ys.map((y) => (y - my) ** 2)));
};
const group = (rows, key, value) => {
  const out = {};
  for (const row of rows) out[key(row)] = (out[key(row)] ?? 0) + value(row);
  return out;
};
const sortedEntries = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
const csvCell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
const toCsv = (header, rows) => [header.join(','), ...rows.map((row) => row.map(csvCell).join(','))].join('\n');
const pad2 = (n) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DATASETS = {};
const FACTS = {};

// ---------- the shared catalogue of Mayon Mart ----------
const PRODUCTS = [
  { name: 'Rice Cooker', category: 'Appliances', price: 1890 },
  { name: 'Electric Fan', category: 'Appliances', price: 1250 },
  { name: 'LED Bulb Pack', category: 'Lighting', price: 349 },
  { name: 'Desk Lamp', category: 'Lighting', price: 650 },
  { name: 'Backpack', category: 'Accessories', price: 799 },
  { name: 'Water Bottle', category: 'Accessories', price: 299 },
  { name: 'Phone Case', category: 'Accessories', price: 199 },
  { name: 'Power Strip', category: 'Appliances', price: 450 },
];
const REGIONS = [['Bicol', 3], ['Metro Manila', 4], ['Cebu', 2], ['Davao', 2]];
const PEOPLE = ['Marites Cruz', 'Paolo Reyes', 'Grace Tan', 'Joel Santos', 'Ines Lopez', 'Ken Ortiz'];

// ---------- 1. Retail Sales (clean) ----------
{
  const r = rng(20260101);
  const rows = [];
  const start = Date.UTC(2026, 0, 5);
  const span = (Date.UTC(2026, 5, 28) - start) / 86400000;
  const days = Array.from({ length: 40 }, () => Math.floor(r() * span)).sort((a, b) => a - b);
  days.forEach((d, i) => {
    const date = new Date(start + d * 86400000).toISOString().slice(0, 10);
    const product = weighted(r, [[PRODUCTS[0], 2], [PRODUCTS[1], 2], [PRODUCTS[2], 3], [PRODUCTS[3], 2], [PRODUCTS[4], 2], [PRODUCTS[5], 3], [PRODUCTS[6], 3], [PRODUCTS[7], 2]]);
    const quantity = weighted(r, [[1, 4], [2, 3], [3, 2], [4, 1], [6, 1]]);
    rows.push({ order_id: `MM-${1001 + i}`, order_date: date, region: weighted(r, REGIONS), product: product.name, category: product.category, quantity, unit_price: product.price, salesperson: pick(r, PEOPLE), channel: r() < 0.62 ? 'Store' : 'Online' });
  });
  const header = ['order_id', 'order_date', 'region', 'product', 'category', 'quantity', 'unit_price', 'salesperson', 'channel'];
  DATASETS['retail-sales'] = {
    id: 'retail-sales',
    file: 'retail-sales.csv',
    title: 'Retail Sales',
    description: 'Forty orders from Mayon Mart, a made-up Philippine retailer, from January to June 2026. One row is one order of one product.',
    columns: [
      ['order_id', 'text', 'Unique order number, MM-1001 and up'],
      ['order_date', 'date (YYYY-MM-DD)', 'The day the order was placed'],
      ['region', 'text', 'Bicol, Metro Manila, Cebu or Davao'],
      ['product', 'text', 'The product sold'],
      ['category', 'text', 'Appliances, Lighting or Accessories'],
      ['quantity', 'whole number', 'Units in the order'],
      ['unit_price', 'number (pesos)', 'Price of one unit'],
      ['salesperson', 'text', 'Who made the sale'],
      ['channel', 'text', 'Store or Online'],
    ],
    csv: toCsv(header, rows.map((o) => header.map((h) => o[h]))),
  };
  const line = (o) => o.quantity * o.unit_price;
  const total = sum(rows.map(line));
  const byProductUnits = sortedEntries(group(rows, (o) => o.product, (o) => o.quantity));
  const byProductRevenue = sortedEntries(group(rows, (o) => o.product, line));
  const byMonth = group(rows, (o) => MONTHS[Number(o.order_date.slice(5, 7)) - 1], line);
  FACTS['retail-sales'] = {
    orders: rows.length,
    totalSales: total,
    averageOrderValue: round(total / rows.length),
    medianOrderValue: median(rows.map(line)),
    unitsSold: sum(rows.map((o) => o.quantity)),
    bestSellerByUnits: byProductUnits.slice(0, 3),
    bestSellerByRevenue: byProductRevenue.slice(0, 3),
    revenueByProduct: byProductRevenue,
    monthlyRevenue: MONTHS.slice(0, 6).map((m) => [m, byMonth[m] ?? 0]),
    revenueByRegion: sortedEntries(group(rows, (o) => o.region, line)),
    ordersByRegion: sortedEntries(group(rows, (o) => o.region, () => 1)),
    revenueBySalesperson: sortedEntries(group(rows, (o) => o.salesperson, line)),
    revenueByChannel: sortedEntries(group(rows, (o) => o.channel, line)),
    revenueByCategory: sortedEntries(group(rows, (o) => o.category, line)),
    largestOrder: rows.map((o) => [o.order_id, line(o)]).sort((a, b) => b[1] - a[1])[0],
    smallestOrder: rows.map((o) => [o.order_id, line(o)]).sort((a, b) => a[1] - b[1])[0],
  };
}

// ---------- 2. Raw Sales (messy, for the cleaning project) ----------
{
  const r = rng(20260202);
  const base = [];
  const start = Date.UTC(2026, 1, 2);
  const days = Array.from({ length: 27 }, () => Math.floor(r() * 90)).sort((a, b) => a - b);
  days.forEach((d, i) => {
    const product = pick(r, PRODUCTS);
    base.push({ order_id: `RS-${2001 + i}`, date: new Date(start + d * 86400000), region: weighted(r, REGIONS), product: product.name, quantity: weighted(r, [[1, 4], [2, 3], [3, 2], [5, 1]]), unit_price: product.price, salesperson: pick(r, PEOPLE) });
  });
  const iso = (d) => d.toISOString().slice(0, 10);
  const dmy = (d) => `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  const long = (d) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
  const dmon = (d) => `${d.getUTCDate()}-${MONTHS[d.getUTCMonth()]}-${String(d.getUTCFullYear()).slice(2)}`;
  const dateFormats = [iso, dmy, long, dmon];
  const regionVariant = { Bicol: ['Bicol', 'bicol', 'BICOL', 'Bicol '], 'Metro Manila': ['Metro Manila', 'metro manila', 'MM', 'Metro  Manila'], Cebu: ['Cebu', 'cebu', 'Cebu City'], Davao: ['Davao', 'davao', 'Davao '] };
  const productVariant = (name, i) => (i % 5 === 1 ? name.toLowerCase() : i % 7 === 3 ? name.toUpperCase() : name);
  const missingRegion = new Set([4, 17]);
  const missingQuantity = new Set([9]);
  const missingPerson = new Set([21]);
  const rows = base.map((o, i) => {
    const regionList = regionVariant[o.region];
    return {
      order_id: o.order_id,
      order_date: dateFormats[i % 4 === 0 ? 0 : i % 4](o.date),
      region: missingRegion.has(i) ? '' : i % 3 === 0 ? regionList[0] : regionList[1 + (i % (regionList.length - 1))],
      product: productVariant(o.product, i),
      quantity: missingQuantity.has(i) ? '' : i === 14 ? `${o.quantity} pcs` : o.quantity,
      unit_price: i % 6 === 2 ? `₱${o.unit_price.toLocaleString('en-US')}` : o.unit_price,
      salesperson: missingPerson.has(i) ? '' : o.salesperson,
    };
  });
  // Three exact duplicates, each right after the row it repeats.
  const dupAt = [5, 12, 19];
  const withDups = [];
  rows.forEach((row, i) => {
    withDups.push(row);
    if (dupAt.includes(i)) withDups.push({ ...row });
  });
  const header = ['order_id', 'order_date', 'region', 'product', 'quantity', 'unit_price', 'salesperson'];
  DATASETS['raw-sales'] = {
    id: 'raw-sales',
    file: 'raw-sales.csv',
    title: 'Raw Sales (needs cleaning)',
    description: 'Thirty rows of untidy Mayon Mart sales: duplicates, blanks, four different date styles, inconsistent spelling and prices typed with a peso sign. It is meant to be cleaned.',
    columns: [
      ['order_id', 'text', 'Order number, RS-2001 and up (three are repeated rows)'],
      ['order_date', 'text (mixed styles)', 'The order date, typed four different ways'],
      ['region', 'text', 'Bicol, Metro Manila, Cebu or Davao, spelled many ways, sometimes blank'],
      ['product', 'text', 'Product name, with mixed capitals'],
      ['quantity', 'number or text', 'Units; one is blank and one reads "1 pcs"'],
      ['unit_price', 'number or text', 'Price of one unit; some carry a peso sign and a comma'],
      ['salesperson', 'text', 'Who made the sale; one is blank'],
    ],
    csv: toCsv(header, withDups.map((o) => header.map((h) => o[h]))),
  };
  const cleanTotal = sum(base.filter((_, i) => !missingQuantity.has(i)).map((o) => o.quantity * o.unit_price));
  const twoPcs = base[14];
  FACTS['raw-sales'] = {
    rowsInFile: withDups.length,
    uniqueOrders: base.length,
    exactDuplicateRows: 3,
    duplicatedOrderIds: dupAt.map((i) => base[i].order_id),
    blankRegionOrderIds: [...missingRegion].map((i) => base[i].order_id),
    blankQuantityOrderIds: [...missingQuantity].map((i) => base[i].order_id),
    blankSalespersonOrderIds: [...missingPerson].map((i) => base[i].order_id),
    quantityTextRowOrderId: twoPcs.order_id,
    quantityTextRowValueInFile: `${twoPcs.quantity} pcs`,
    priceWithPesoSignRows: rows.filter((o) => String(o.unit_price).startsWith('₱')).length,
    dateStyles: ['2026-02-17 (year-month-day)', '17/02/2026 (day/month/year)', 'Feb 17, 2026', '17-Feb-26'],
    dateStyleRule: 'row 1 (RS-2001) is year-month-day; the style then repeats every four rows in the order: year-month-day, day/month/year, "Mon D, YYYY", "D-Mon-YY"; every fourth row from RS-2001 is year-month-day',
    dateRule: 'every date in the form 04/02/2026 is DAY/month/year (4 February 2026), the Philippine and UK way; read as month/day it would be April 2',
    cleaningRules: 'dates to YYYY-MM-DD; region to Bicol, Metro Manila, Cebu or Davao (blank becomes Unknown); product in Title Case; quantity as a number (1 pcs becomes 1; a blank stays blank and is flagged); price as a plain number; a blank salesperson becomes Unassigned; remove the 3 repeated rows',
    cleanedRows: base.map((o, i) => [o.order_id, iso(o.date), missingRegion.has(i) ? 'Unknown' : o.region, o.product, missingQuantity.has(i) ? '' : o.quantity, o.unit_price, missingPerson.has(i) ? 'Unassigned' : o.salesperson]),
    salesAfterCleaning_26OrdersWithAKnownQuantity: cleanTotal,
    ordersExcludedFromSales: ['RS-2010 (quantity blank)'],
    cleanedOrdersByRegion: sortedEntries(group(base, (o) => (missingRegion.has(base.indexOf(o)) ? 'Unknown' : o.region), () => 1)),
    rowsAfterCleaning: base.length,
  };
}

// ---------- 3. Customer Orders ----------
{
  const r = rng(20260303);
  const cities = [['Naga City', 5], ['Quezon City', 4], ['Cebu City', 3], ['Davao City', 3], ['Legazpi City', 2]];
  const pay = [['GCash', 4], ['Card', 3], ['Cash on delivery', 3], ['Bank transfer', 1]];
  const customers = Array.from({ length: 27 }, (_, i) => `C-${3001 + i}`);
  const seen = new Set();
  const rows = [];
  for (let i = 0; i < 36; i += 1) {
    const customer = i < 27 ? customers[i] : customers[Math.floor(r() * 9)];
    const items = weighted(r, [[1, 5], [2, 5], [3, 4], [4, 3], [5, 2], [7, 1]]);
    let total = Math.round((items * (520 + r() * 420)) / 10) * 10;
    if (i === 11) total = 9800;
    if (i === 29) total = 8450;
    const first = !seen.has(customer);
    seen.add(customer);
    rows.push({ order_id: `O-${5001 + i}`, customer_id: customer, order_date: new Date(Date.UTC(2026, 3, 1) + Math.floor((i * 75) / 35 + r() * 1.5) * 86400000).toISOString().slice(0, 10), city: weighted(r, cities), items: i === 11 ? 6 : i === 29 ? 5 : items, order_total: total, payment_method: weighted(r, pay), is_first_order: first ? 'Yes' : 'No', delivery_days: 1 + Math.floor(r() * 6) });
  }
  const header = ['order_id', 'customer_id', 'order_date', 'city', 'items', 'order_total', 'payment_method', 'is_first_order', 'delivery_days'];
  DATASETS['customer-orders'] = {
    id: 'customer-orders',
    file: 'customer-orders.csv',
    title: 'Customer Orders',
    description: 'Thirty-six Mayon Mart online orders from 27 customers, April to June 2026. Some customers ordered more than once.',
    columns: [
      ['order_id', 'text', 'Order number, O-5001 and up'],
      ['customer_id', 'text', 'Customer code, C-3001 and up'],
      ['order_date', 'date (YYYY-MM-DD)', 'Day the order was placed'],
      ['city', 'text', 'Delivery city'],
      ['items', 'whole number', 'Items in the order'],
      ['order_total', 'number (pesos)', 'What the customer paid'],
      ['payment_method', 'text', 'GCash, Card, Cash on delivery or Bank transfer'],
      ['is_first_order', 'Yes or No', 'Whether this was the customer’s first order in the file'],
      ['delivery_days', 'whole number', 'Days from order to delivery'],
    ],
    csv: toCsv(header, rows.map((o) => header.map((h) => o[h]))),
  };
  const totals = rows.map((o) => o.order_total);
  const itemsList = rows.map((o) => o.items);
  const modeCount = {};
  itemsList.forEach((n) => (modeCount[n] = (modeCount[n] ?? 0) + 1));
  const q1 = quantile(totals, 0.25);
  const q3 = quantile(totals, 0.75);
  const iqr = q3 - q1;
  FACTS['customer-orders'] = {
    orders: rows.length,
    customers: new Set(rows.map((o) => o.customer_id)).size,
    repeatCustomers: Object.values(group(rows, (o) => o.customer_id, () => 1)).filter((n) => n > 1).length,
    totalRevenue: sum(totals),
    mean: round(mean(totals)),
    median: median(totals),
    min: Math.min(...totals),
    max: Math.max(...totals),
    range: Math.max(...totals) - Math.min(...totals),
    sampleVariance: round(varianceSample(totals)),
    sampleStdDev: round(Math.sqrt(varianceSample(totals))),
    q1: round(q1),
    q3: round(q3),
    iqr: round(iqr),
    outlierFences_1_5_IQR: [round(q1 - 1.5 * iqr), round(q3 + 1.5 * iqr)],
    outlierOrders: rows.filter((o) => o.order_total < q1 - 1.5 * iqr || o.order_total > q3 + 1.5 * iqr).map((o) => [o.order_id, o.order_total]),
    meanItems: round(mean(itemsList)),
    medianItems: median(itemsList),
    modeItems: Object.entries(modeCount).sort((a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0]))[0].map(Number),
    itemsCounts: Object.entries(modeCount).sort((a, b) => Number(a[0]) - Number(b[0])),
    correlationItemsVsTotal: round(correlation(itemsList, totals), 3),
    correlationDeliveryDaysVsTotal: round(correlation(rows.map((o) => o.delivery_days), totals), 3),
    revenueByPayment: sortedEntries(group(rows, (o) => o.payment_method, (o) => o.order_total)),
    ordersByPayment: sortedEntries(group(rows, (o) => o.payment_method, () => 1)),
    revenueByCity: sortedEntries(group(rows, (o) => o.city, (o) => o.order_total)),
    firstOrders: rows.filter((o) => o.is_first_order === 'Yes').length,
    averageDeliveryDays: round(mean(rows.map((o) => o.delivery_days))),
  };
}

// ---------- 4. Product Inventory ----------
{
  const r = rng(20260404);
  const catalogue = [
    ['Rice Cooker 1.8L', 'Appliances', 1890], ['Electric Fan 16in', 'Appliances', 1250], ['Power Strip 5-Way', 'Appliances', 450], ['Electric Kettle', 'Appliances', 980], ['Hand Blender', 'Appliances', 1450], ['Steam Iron', 'Appliances', 1180],
    ['LED Bulb Pack', 'Lighting', 349], ['Desk Lamp', 'Lighting', 650], ['Night Light', 'Lighting', 220], ['Rechargeable Lantern', 'Lighting', 560], ['Solar Garden Light', 'Lighting', 390], ['Ceiling Light 24W', 'Lighting', 890],
    ['Backpack', 'Accessories', 799], ['Water Bottle', 'Accessories', 299], ['Phone Case', 'Accessories', 199], ['Umbrella', 'Accessories', 320], ['Tote Bag', 'Accessories', 249], ['Travel Pouch', 'Accessories', 180],
    ['Extension Cord 5m', 'Electrical', 420], ['Surge Protector', 'Electrical', 690], ['USB Charger', 'Electrical', 340], ['Cable Ties 100pc', 'Electrical', 95], ['Batteries AA 8pc', 'Electrical', 260], ['Electrical Tape', 'Electrical', 70],
  ];
  const rows = catalogue.map(([name, category, price], i) => {
    const cost = Math.round(price * (0.55 + r() * 0.15));
    const sold = Math.round(6 + r() * 54);
    const reorder = Math.round(sold * (0.6 + r() * 0.5));
    let stock = Math.round(sold * (0.3 + r() * 2.4));
    if (i % 5 === 2) stock = Math.max(0, Math.round(reorder * (0.35 + r() * 0.5)));
    return { sku: `SKU-${100 + i}`, product: name, category, stock_on_hand: stock, reorder_level: reorder, unit_cost: cost, unit_price: price, units_sold_30d: sold, supplier_lead_days: 3 + Math.floor(r() * 12) };
  });
  const header = ['sku', 'product', 'category', 'stock_on_hand', 'reorder_level', 'unit_cost', 'unit_price', 'units_sold_30d', 'supplier_lead_days'];
  DATASETS['product-inventory'] = {
    id: 'product-inventory',
    file: 'product-inventory.csv',
    title: 'Product Inventory',
    description: 'Twenty-four Mayon Mart products with stock, reorder level, cost, price, last-30-day sales and the supplier’s lead time.',
    columns: [
      ['sku', 'text', 'Stock code, SKU-100 and up'],
      ['product', 'text', 'Product name'],
      ['category', 'text', 'Appliances, Lighting, Accessories or Electrical'],
      ['stock_on_hand', 'whole number', 'Units on the shelf and in the stockroom today'],
      ['reorder_level', 'whole number', 'Reorder when stock falls to this number or lower'],
      ['unit_cost', 'number (pesos)', 'What one unit costs Mayon Mart'],
      ['unit_price', 'number (pesos)', 'What one unit sells for'],
      ['units_sold_30d', 'whole number', 'Units sold in the last 30 days'],
      ['supplier_lead_days', 'whole number', 'Days the supplier takes to deliver an order'],
    ],
    csv: toCsv(header, rows.map((o) => header.map((h) => o[h]))),
  };
  const days = (o) => (o.units_sold_30d === 0 ? Infinity : (o.stock_on_hand / o.units_sold_30d) * 30);
  const below = rows.filter((o) => o.stock_on_hand <= o.reorder_level);
  FACTS['product-inventory'] = {
    products: rows.length,
    inventoryValueAtCost: sum(rows.map((o) => o.stock_on_hand * o.unit_cost)),
    inventoryValueAtPrice: sum(rows.map((o) => o.stock_on_hand * o.unit_price)),
    unitsInStock: sum(rows.map((o) => o.stock_on_hand)),
    belowOrAtReorderLevel: below.map((o) => [o.sku, o.product, o.stock_on_hand, o.reorder_level]),
    countBelowOrAtReorderLevel: below.length,
    daysOfCover_lowestFive: rows.map((o) => [o.sku, o.product, round(days(o), 1)]).sort((a, b) => a[2] - b[2]).slice(0, 5),
    daysOfCover_highestThree: rows.map((o) => [o.sku, o.product, round(days(o), 1)]).sort((a, b) => b[2] - a[2]).slice(0, 3),
    stockoutRisk_coverShorterThanLeadTime: rows.filter((o) => days(o) < o.supplier_lead_days).map((o) => [o.sku, o.product, round(days(o), 1), o.supplier_lead_days]),
    grossProfitLast30dByCategory: sortedEntries(group(rows, (o) => o.category, (o) => o.units_sold_30d * (o.unit_price - o.unit_cost))),
    revenueLast30dByCategory: sortedEntries(group(rows, (o) => o.category, (o) => o.units_sold_30d * o.unit_price)),
    revenueLast30dTotal: sum(rows.map((o) => o.units_sold_30d * o.unit_price)),
    topSellerByUnits: rows.map((o) => [o.product, o.units_sold_30d]).sort((a, b) => b[1] - a[1])[0],
    slowestSellerByUnits: rows.map((o) => [o.product, o.units_sold_30d]).sort((a, b) => a[1] - b[1])[0],
  };
}

// ---------- 5. Marketing Campaigns ----------
{
  const r = rng(20260505);
  const list = [
    ['Mayon Summer Sale', 'Facebook'], ['Back to School Deals', 'Facebook'], ['Search: Rice Cooker', 'Google Ads'], ['Search: Electric Fan', 'Google Ads'], ['Payday Email Blast', 'Email'], ['Welcome Series', 'Email'], ['Cart Reminder Email', 'Email'], ['TikTok Unboxing Clips', 'TikTok'],
    ['TikTok Flash Sale', 'TikTok'], ['Creator Review Collab', 'Influencer'], ['Creator Giveaway', 'Influencer'], ['Shopping Ads: Lighting', 'Google Ads'], ['Facebook Retargeting', 'Facebook'], ['Mid-Year Email Promo', 'Email'], ['Local Page Boost', 'Facebook'], ['Brand Search', 'Google Ads'],
  ];
  const profile = { Facebook: [38000, 0.012, 0.045, 0.2], 'Google Ads': [24000, 0.035, 0.05, 0.3], Email: [3500, 0.2, 0.08, 0.2], TikTok: [52000, 0.01, 0.03, 0.12], Influencer: [30000, 0.018, 0.04, 0.18] };
  const rows = list.map(([name, channel], i) => {
    const [imp, ctr, convRate] = profile[channel];
    const impressions = Math.round((imp * (0.7 + r() * 0.8)) / 100) * 100;
    const clicks = Math.round(impressions * ctr * (0.7 + r() * 0.7));
    const signups = Math.round(clicks * convRate * (0.7 + r() * 0.7));
    const orders = Math.max(1, Math.round(signups * (0.35 + r() * 0.35)));
    const spend = channel === 'Email' ? Math.round((1500 + r() * 2500) / 50) * 50 : Math.round((9000 + r() * 21000) / 500) * 500;
    return { campaign: name, channel, start_date: `2026-${pad2(1 + Math.floor(i * 5 / 16))}-${pad2(1 + ((i * 7) % 27))}`, spend, impressions, clicks, signups, orders, revenue: Math.round((orders * (900 + r() * 700)) / 10) * 10 };
  });
  const header = ['campaign', 'channel', 'start_date', 'spend', 'impressions', 'clicks', 'signups', 'orders', 'revenue'];
  DATASETS['marketing-campaigns'] = {
    id: 'marketing-campaigns',
    file: 'marketing-campaigns.csv',
    title: 'Marketing Campaigns',
    description: 'Sixteen Mayon Mart campaigns on five channels with what each cost and what it brought in, January to June 2026.',
    columns: [
      ['campaign', 'text', 'Campaign name'],
      ['channel', 'text', 'Facebook, Google Ads, Email, TikTok or Influencer'],
      ['start_date', 'date (YYYY-MM-DD)', 'The day the campaign started'],
      ['spend', 'number (pesos)', 'What the campaign cost'],
      ['impressions', 'whole number', 'Times the ad or email was shown'],
      ['clicks', 'whole number', 'Clicks or opens-through to the shop'],
      ['signups', 'whole number', 'Customer accounts or email signups the campaign brought'],
      ['orders', 'whole number', 'Orders traced to the campaign'],
      ['revenue', 'number (pesos)', 'Sales from those orders'],
    ],
    csv: toCsv(header, rows.map((o) => header.map((h) => o[h]))),
  };
  const roas = (o) => o.revenue / o.spend;
  FACTS['marketing-campaigns'] = {
    campaigns: rows.length,
    totalSpend: sum(rows.map((o) => o.spend)),
    totalRevenue: sum(rows.map((o) => o.revenue)),
    overallRoas: round(sum(rows.map((o) => o.revenue)) / sum(rows.map((o) => o.spend)), 2),
    totalOrders: sum(rows.map((o) => o.orders)),
    costPerOrder: round(sum(rows.map((o) => o.spend)) / sum(rows.map((o) => o.orders)), 2),
    byChannel: Object.fromEntries(Object.entries(group(rows, (o) => o.channel, (o) => o.spend)).map(([k, spend]) => [k, { spend, revenue: sum(rows.filter((o) => o.channel === k).map((o) => o.revenue)), orders: sum(rows.filter((o) => o.channel === k).map((o) => o.orders)), roas: round(sum(rows.filter((o) => o.channel === k).map((o) => o.revenue)) / spend, 2) }])),
    bestCampaignByRoas: rows.map((o) => [o.campaign, round(roas(o), 2)]).sort((a, b) => b[1] - a[1]).slice(0, 3),
    worstCampaignByRoas: rows.map((o) => [o.campaign, round(roas(o), 2)]).sort((a, b) => a[1] - b[1]).slice(0, 3),
    ctrPercent_byCampaign: rows.map((o) => [o.campaign, round((o.clicks / o.impressions) * 100, 2)]),
    conversionRateClicksToOrdersPercent_byCampaign: rows.map((o) => [o.campaign, round((o.orders / o.clicks) * 100, 2)]),
    costPerClick_byCampaign: rows.map((o) => [o.campaign, round(o.spend / o.clicks, 2)]),
    revenueByChannel: sortedEntries(group(rows, (o) => o.channel, (o) => o.revenue)),
    correlationSpendVsRevenue: round(correlation(rows.map((o) => o.spend), rows.map((o) => o.revenue)), 3),
  };
}

// ---------- 6. Customer Feedback (hand-written) ----------
{
  const entries = [
    ['2026-04-02', 'App review', 5, 'Quality', 'The rice cooker works great and looks nice.'],
    ['2026-04-03', 'Email', 2, 'Delivery', 'My fan came in seven days, I was told three.'],
    ['2026-04-05', 'Facebook', 4, 'Price', 'Good prices compared with the mall.'],
    ['2026-04-07', 'Store survey', 5, 'Support', 'The staff in the Naga store explained everything clearly.'],
    ['2026-04-09', 'App review', 1, 'Website', 'The checkout page froze twice and I gave up.'],
    ['2026-04-11', 'Email', 3, 'Quality', 'The lamp is fine but the cable feels thin.'],
    ['2026-04-14', 'Facebook', 4, 'Delivery', 'Arrived a day early, well packed.'],
    ['2026-04-16', 'Store survey', 4, 'Price', 'Fair price, wish there were more bundles.'],
    ['2026-04-19', 'App review', 2, 'Support', 'Nobody answered my message for two days.'],
    ['2026-04-22', 'Email', 5, 'Support', 'They replaced my broken kettle without any fuss.'],
    ['2026-04-25', 'Facebook', 3, 'Website', 'Hard to find the return policy on the site.'],
    ['2026-04-28', 'Store survey', 5, 'Quality', 'The backpack is sturdy and the zip is smooth.'],
    ['2026-05-02', 'App review', 4, 'Quality', 'Bulbs are bright and have lasted well.'],
    ['2026-05-04', 'Email', 1, 'Delivery', 'The parcel was damaged and late.'],
    ['2026-05-06', 'Facebook', 2, 'Price', 'Shipping costs more than the item.'],
    ['2026-05-09', 'Store survey', 4, 'Website', 'The site is easy to use on my phone.'],
    ['2026-05-12', 'App review', 5, 'Delivery', 'Fast delivery to Davao, thank you.'],
    ['2026-05-14', 'Email', 3, 'Support', 'The reply was polite but did not solve my problem.'],
    ['2026-05-17', 'Facebook', 4, 'Quality', 'Phone case fits well and the colour is nice.'],
    ['2026-05-20', 'Store survey', 2, 'Price', 'Cheaper at another shop this week.'],
    ['2026-05-23', 'App review', 5, 'Website', 'Easy to track my order.'],
    ['2026-05-26', 'Email', 4, 'Delivery', 'On time and the rider called before arriving.'],
    ['2026-05-29', 'Facebook', 1, 'Quality', 'The fan stopped working after a week.'],
    ['2026-06-02', 'Store survey', 5, 'Support', 'Helped me pick the right power strip.'],
    ['2026-06-05', 'App review', 3, 'Price', 'Prices are okay but sales feel too rare.'],
    ['2026-06-08', 'Email', 2, 'Delivery', 'Courier left the parcel with a neighbour.'],
    ['2026-06-11', 'Facebook', 4, 'Support', 'Quick reply on Messenger.'],
    ['2026-06-15', 'Store survey', 5, 'Quality', 'The water bottle keeps drinks cold all day.'],
    ['2026-06-18', 'App review', 2, 'Website', 'The app logged me out again and again.'],
    ['2026-06-22', 'Email', 4, 'Price', 'The payday sale was a good deal.'],
  ];
  const header = ['feedback_id', 'date', 'channel', 'rating', 'topic', 'comment'];
  const rows = entries.map((e, i) => [`F-${7001 + i}`, ...e]);
  DATASETS['customer-feedback'] = {
    id: 'customer-feedback',
    file: 'customer-feedback.csv',
    title: 'Customer Feedback',
    description: 'Thirty pieces of Mayon Mart customer feedback, April to June 2026, with a 1 to 5 rating, a topic and the customer’s own words (written for this course).',
    columns: [
      ['feedback_id', 'text', 'F-7001 and up'],
      ['date', 'date (YYYY-MM-DD)', 'Day the feedback arrived'],
      ['channel', 'text', 'App review, Email, Facebook or Store survey'],
      ['rating', 'whole number 1 to 5', '5 is best'],
      ['topic', 'text', 'Delivery, Price, Quality, Support or Website'],
      ['comment', 'text', 'What the customer wrote'],
    ],
    csv: toCsv(header, rows),
  };
  const ratings = entries.map((e) => e[2]);
  const byTopic = {};
  entries.forEach((e) => (byTopic[e[3]] = [...(byTopic[e[3]] ?? []), e[2]]));
  const byChannel = {};
  entries.forEach((e) => (byChannel[e[1]] = [...(byChannel[e[1]] ?? []), e[2]]));
  const dist = {};
  ratings.forEach((x) => (dist[x] = (dist[x] ?? 0) + 1));
  FACTS['customer-feedback'] = {
    responses: entries.length,
    averageRating: round(mean(ratings), 2),
    medianRating: median(ratings),
    ratingCounts: [1, 2, 3, 4, 5].map((n) => [n, dist[n] ?? 0]),
    lowRatings_1or2: ratings.filter((x) => x <= 2).length,
    highRatings_4or5: ratings.filter((x) => x >= 4).length,
    percentHigh_4or5: round((ratings.filter((x) => x >= 4).length / ratings.length) * 100, 1),
    averageByTopic: Object.entries(byTopic).map(([k, v]) => [k, round(mean(v), 2), v.length]).sort((a, b) => a[1] - b[1]),
    averageByChannel: Object.entries(byChannel).map(([k, v]) => [k, round(mean(v), 2), v.length]).sort((a, b) => a[1] - b[1]),
    lowestTopic: Object.entries(byTopic).map(([k, v]) => [k, round(mean(v), 2)]).sort((a, b) => a[1] - b[1])[0],
    averageByMonth: ['04', '05', '06'].map((m) => [MONTHS[Number(m) - 1], round(mean(entries.filter((e) => e[0].slice(5, 7) === m).map((e) => e[2])), 2), entries.filter((e) => e[0].slice(5, 7) === m).length]),
  };
}

// ---------- 7. Employee Performance ----------
{
  const r = rng(20260707);
  const team = [['Marites Cruz', 'Bicol'], ['Paolo Reyes', 'Metro Manila'], ['Grace Tan', 'Metro Manila'], ['Joel Santos', 'Cebu'], ['Ines Lopez', 'Davao'], ['Ken Ortiz', 'Cebu']];
  const strength = [1.12, 0.94, 1.05, 0.82, 1.0, 0.9];
  const rows = [];
  ['Apr', 'May', 'Jun'].forEach((month, m) => {
    team.forEach(([name, region], i) => {
      const target = [150000, 180000, 200000, 150000, 160000, 140000][i] + m * 5000;
      const actual = Math.round((target * strength[i] * (0.93 + r() * 0.14)) / 100) * 100;
      const calls = Math.round(120 + (actual / target) * 160 + r() * 60);
      rows.push({ employee: name, region, month, sales_target: target, sales_actual: actual, customer_calls: calls, satisfaction_score: round(3.6 + Math.min(1.2, (actual / target) * 0.5 + r() * 0.4), 1) });
    });
  });
  const header = ['employee', 'region', 'month', 'sales_target', 'sales_actual', 'customer_calls', 'satisfaction_score'];
  DATASETS['employee-performance'] = {
    id: 'employee-performance',
    file: 'employee-performance.csv',
    title: 'Employee Performance',
    description: 'Eighteen rows: six Mayon Mart salespeople for April, May and June 2026, with their sales target, what they sold, how many customer calls they handled and a satisfaction score.',
    columns: [
      ['employee', 'text', 'Salesperson'],
      ['region', 'text', 'Where they work'],
      ['month', 'text', 'Apr, May or Jun (2026)'],
      ['sales_target', 'number (pesos)', 'Their goal for the month'],
      ['sales_actual', 'number (pesos)', 'What they sold'],
      ['customer_calls', 'whole number', 'Customer calls handled'],
      ['satisfaction_score', 'number 1 to 5', 'Average customer rating of their service'],
    ],
    csv: toCsv(header, rows.map((o) => header.map((h) => o[h]))),
  };
  const attain = (o) => o.sales_actual / o.sales_target;
  const byEmp = {};
  rows.forEach((o) => (byEmp[o.employee] = [...(byEmp[o.employee] ?? []), o]));
  FACTS['employee-performance'] = {
    rows: rows.length,
    totalTarget: sum(rows.map((o) => o.sales_target)),
    totalActual: sum(rows.map((o) => o.sales_actual)),
    overallAttainmentPercent: round((sum(rows.map((o) => o.sales_actual)) / sum(rows.map((o) => o.sales_target))) * 100, 1),
    byEmployee: Object.entries(byEmp).map(([k, v]) => ({ employee: k, actual: sum(v.map((o) => o.sales_actual)), target: sum(v.map((o) => o.sales_target)), attainmentPercent: round((sum(v.map((o) => o.sales_actual)) / sum(v.map((o) => o.sales_target))) * 100, 1), avgSatisfaction: round(mean(v.map((o) => o.satisfaction_score)), 2) })).sort((a, b) => b.actual - a.actual),
    byMonth: ['Apr', 'May', 'Jun'].map((m) => [m, sum(rows.filter((o) => o.month === m).map((o) => o.sales_actual)), sum(rows.filter((o) => o.month === m).map((o) => o.sales_target))]),
    rowsAboveTarget: rows.filter((o) => attain(o) >= 1).length,
    correlationCallsVsActual: round(correlation(rows.map((o) => o.customer_calls), rows.map((o) => o.sales_actual)), 3),
    correlationSatisfactionVsAttainment: round(correlation(rows.map((o) => o.satisfaction_score), rows.map(attain)), 3),
    actualByRegion: sortedEntries(group(rows, (o) => o.region, (o) => o.sales_actual)),
  };
}

// ---------- 8. Monthly Business Revenue (24 months) ----------
{
  const r = rng(20260808);
  const season = [0.9, 0.92, 0.96, 0.98, 1.0, 0.97, 0.98, 1.0, 1.03, 1.06, 1.12, 1.32];
  const rows = [];
  for (let i = 0; i < 24; i += 1) {
    const month = i % 12;
    const year = 2024 + Math.floor(i / 12);
    const revenue = Math.round((480000 * 1.019 ** i * season[month] * (0.97 + r() * 0.06)) / 100) * 100;
    const orders = Math.round(revenue / (930 + r() * 90));
    rows.push({ month: `${year}-${pad2(month + 1)}`, revenue, orders, new_customers: Math.round(orders * (0.16 + r() * 0.05)), ad_spend: Math.round((revenue * (0.08 + r() * 0.025)) / 100) * 100 });
  }
  const header = ['month', 'revenue', 'orders', 'new_customers', 'ad_spend'];
  DATASETS['monthly-revenue'] = {
    id: 'monthly-revenue',
    file: 'monthly-revenue.csv',
    title: 'Monthly Business Revenue',
    description: 'Twenty-four months of Mayon Mart revenue, orders, new customers and advertising spend, January 2024 to December 2025.',
    columns: [
      ['month', 'text (YYYY-MM)', 'The month'],
      ['revenue', 'number (pesos)', 'Sales for the month'],
      ['orders', 'whole number', 'Orders for the month'],
      ['new_customers', 'whole number', 'Customers who ordered for the first time'],
      ['ad_spend', 'number (pesos)', 'Advertising spend for the month'],
    ],
    csv: toCsv(header, rows.map((o) => header.map((h) => o[h]))),
  };
  const rev = rows.map((o) => o.revenue);
  const x = rev.map((_, i) => i + 1);
  const mx = mean(x);
  const my = mean(rev);
  const slope = sum(x.map((xi, i) => (xi - mx) * (rev[i] - my))) / sum(x.map((xi) => (xi - mx) ** 2));
  const intercept = my - slope * mx;
  const y24 = sum(rev.slice(0, 12));
  const y25 = sum(rev.slice(12));
  const growth = y25 / y24;
  // Hold-out test: forecast Oct to Dec 2025 (months 22 to 24) from data through Sep 2025 (months 1 to 21).
  const train = rev.slice(0, 21);
  const tx = train.map((_, i) => i + 1);
  const tmx = mean(tx);
  const tmy = mean(train);
  const tslope = sum(tx.map((xi, i) => (xi - tmx) * (train[i] - tmy))) / sum(tx.map((xi) => (xi - tmx) ** 2));
  const tint = tmy - tslope * tmx;
  const actual3 = rev.slice(21);
  const avg3 = mean(train.slice(-3));
  const naive = [0, 1, 2].map(() => avg3);
  const trend = [22, 23, 24].map((k) => tint + tslope * k);
  const growthSoFar = sum(train.slice(12, 21)) / sum(train.slice(0, 9));
  const seasonal = [9, 10, 11].map((k) => rev[k] * growthSoFar);
  const mape = (fc) => round(mean(fc.map((f, i) => Math.abs(f - actual3[i]) / actual3[i])) * 100, 1);
  const mae = (fc) => round(mean(fc.map((f, i) => Math.abs(f - actual3[i]))), 0);
  const nextMonths = ['2026-01', '2026-02', '2026-03'];
  FACTS['monthly-revenue'] = {
    months: rows.length,
    revenue2024: y24,
    revenue2025: y25,
    yearOverYearGrowthPercent: round((growth - 1) * 100, 1),
    ordersTotal2024: sum(rows.slice(0, 12).map((o) => o.orders)),
    ordersTotal2025: sum(rows.slice(12).map((o) => o.orders)),
    newCustomers2025: sum(rows.slice(12).map((o) => o.new_customers)),
    adSpend2025: sum(rows.slice(12).map((o) => o.ad_spend)),
    bestMonth: rows.map((o) => [o.month, o.revenue]).sort((a, b) => b[1] - a[1])[0],
    weakestMonth: rows.map((o) => [o.month, o.revenue]).sort((a, b) => a[1] - b[1])[0],
    decemberVsNovember2025Percent: round((rev[23] / rev[22] - 1) * 100, 1),
    decemberVsJanuary2025Times: round(rev[23] / rev[12], 2),
    movingAverage3_lastThree: [21, 22, 23].map((k) => [rows[k].month, round(mean(rev.slice(k - 2, k + 1)), 0)]),
    averageRevenuePerOrder2025: round(y25 / sum(rows.slice(12).map((o) => o.orders)), 2),
    linearTrend_allMonths: { slopePerMonth: round(slope, 2), intercept: round(intercept, 2), note: 'x = 1 for 2024-01 through 24 for 2025-12; Excel: SLOPE(revenue, x), INTERCEPT(revenue, x), FORECAST.LINEAR' },
    forecastNextThree_linearTrend: nextMonths.map((m, i) => [m, round(intercept + slope * (25 + i), 0)]),
    forecastNextThree_sameMonthLastYear_timesGrowth: nextMonths.map((m, i) => [m, round(rev[12 + i] * growth, 0)]),
    growthFactor2025Over2024: round(growth, 4),
    forecastNextThree_average_of_last3_months: nextMonths.map((m) => [m, round(mean(rev.slice(-3)), 0)]),
    holdoutTest_forecastOctToDec2025_fromDataThroughSep2025: {
      actual: actual3,
      method_lastThreeMonthsAverage: { forecast: naive.map((v) => round(v, 0)), mae: mae(naive), mapePercent: mape(naive) },
      method_linearTrend: { forecast: trend.map((v) => round(v, 0)), mae: mae(trend), mapePercent: mape(trend) },
      method_sameMonthLastYear_timesGrowthSoFar: { forecast: seasonal.map((v) => round(v, 0)), growthFactorUsed: round(growthSoFar, 4), mae: mae(seasonal), mapePercent: mape(seasonal) },
    },
    correlationAdSpendVsRevenue: round(correlation(rows.map((o) => o.ad_spend), rev), 3),
    revenueByMonth2025: rows.slice(12).map((o) => [o.month, o.revenue]),
  };
}

// ---------- write ----------
/** Arrays of plain values on one line, so the facts file stays short. */
const compact = (text) => text.replace(/\[\s*([^\[\]{}]*?)\s*\]/g, (_, inner) => `[${inner.replace(/\s*\n\s*/g, ' ')}]`).replace(/\[\s*(\[[^\n]*\])\s*,?\s*\n/g, (m) => m);

const outTs = join(ROOT, 'src/features/courses/content/catalog/courses/data-analytics-bi/datasets.ts');
mkdirSync(dirname(outTs), { recursive: true });
const ts = `// GENERATED by scripts/content/make-analytics-datasets.mjs (fixed seeds: re-running changes nothing). Every business, person and number is fictional.
// Lessons paste these CSVs; \`datasets.test.ts\` recomputes the key facts from the CSV text so a lesson's numbers can be trusted.

export type DatasetColumn = { name: string; type: string; meaning: string };
export type Dataset = { id: string; file: string; title: string; description: string; columns: DatasetColumn[]; csv: string };

export const DATASETS: Record<string, Dataset> = ${JSON.stringify(
  Object.fromEntries(Object.entries(DATASETS).map(([k, d]) => [k, { ...d, columns: d.columns.map(([name, type, meaning]) => ({ name, type, meaning })) }])),
  null,
  2,
)};

export const DATASET_FACTS: Record<string, Record<string, unknown>> = ${JSON.stringify(FACTS, null, 2)};
`;
writeFileSync(outTs, ts);

const md = [
  '# Data Analytics and Business Intelligence with AI: dataset facts (generated)',
  '',
  'Generated by `scripts/content/make-analytics-datasets.mjs` from fixed seeds. **Quote numbers only from here (or from simple arithmetic on a CSV a lesson shows).** All fictional (Mayon Mart, a made-up Philippine retailer). Pesos are written ₱ with thousands separators in prose.',
  'The full CSV of each dataset is in `src/features/courses/content/catalog/courses/data-analytics-bi/datasets.ts` (`DATASETS[id].csv`); import it and put it in a `code` block (language `csv`, label = the file name) so lessons and data can never disagree.',
  '',
  ...Object.keys(DATASETS).flatMap((id) => {
    const d = DATASETS[id];
    return [
      `## ${d.title} (\`${d.file}\`, id \`${id}\`)`,
      '',
      d.description,
      '',
      'Columns:',
      ...d.columns.map(([n, t, m]) => `- \`${n}\` (${t}): ${m}`),
      '',
      '```',
      d.csv,
      '```',
      '',
      'Facts:',
      '```json',
      compact(JSON.stringify(FACTS[id], null, 1)),
      '```',
      '',
    ];
  }),
].join('\n');
writeFileSync(join(ROOT, 'docs/content/DATA_ANALYTICS_FACTS.md'), md);
console.log('datasets:', Object.keys(DATASETS).join(', '));
console.log(Object.entries(DATASETS).map(([k, d]) => `${k}: ${d.csv.split('\n').length - 1} rows`).join('\n'));
