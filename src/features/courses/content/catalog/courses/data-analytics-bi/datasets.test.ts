import { describe, expect, test } from '@jest/globals';

import { DATASET_FACTS, DATASETS } from './datasets';

/** A small quote-aware CSV reader: the datasets use quotes only around cells that contain a comma. */
function parse(csv: string): Record<string, string>[] {
  const lines = csv.split('\n');
  const split = (line: string): string[] => {
    const cells: string[] = [];
    let cell = '';
    let quoted = false;
    for (const ch of line) {
      if (ch === '"') quoted = !quoted;
      else if (ch === ',' && !quoted) {
        cells.push(cell);
        cell = '';
      } else cell += ch;
    }
    cells.push(cell);
    return cells;
  };
  const header = split(lines[0]!);
  return lines.slice(1).map((line) => Object.fromEntries(split(line).map((value, i) => [header[i]!, value])));
}
const num = (value: string | undefined) => Number(value);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const facts = (id: string) => DATASET_FACTS[id]! as Record<string, any>;

describe('data analytics practice datasets', () => {
  test('every dataset has its columns in the header, a description and no empty row', () => {
    for (const dataset of Object.values(DATASETS)) {
      const header = dataset.csv.split('\n')[0]!.split(',');
      expect(header).toEqual(dataset.columns.map((column) => column.name));
      expect(dataset.description.length).toBeGreaterThan(40);
      expect(dataset.csv.split('\n').every((line) => line.trim() !== '')).toBe(true);
    }
  });

  test('retail sales: totals, product and region answers agree with the CSV', () => {
    const rows = parse(DATASETS['retail-sales']!.csv);
    const line = (o: Record<string, string>) => num(o.quantity) * num(o.unit_price);
    expect(rows).toHaveLength(facts('retail-sales').orders);
    expect(sum(rows.map(line))).toBe(facts('retail-sales').totalSales);
    expect(sum(rows.filter((o) => o.region === 'Cebu').map(line))).toBe(facts('retail-sales').revenueByRegion.find((e: [string, number]) => e[0] === 'Cebu')[1]);
    expect(sum(rows.filter((o) => o.product === 'Rice Cooker').map((o) => num(o.quantity)))).toBe(facts('retail-sales').bestSellerByUnits.find((e: [string, number]) => e[0] === 'Rice Cooker')[1]);
    expect(sum(rows.filter((o) => o.order_date.startsWith('2026-04')).map(line))).toBe(facts('retail-sales').monthlyRevenue.find((e: [string, number]) => e[0] === 'Apr')[1]);
    expect(new Set(rows.map((o) => o.order_id)).size).toBe(rows.length);
  });

  test('raw sales: three repeated rows, the blanks and the peso signs are really there', () => {
    const lines = DATASETS['raw-sales']!.csv.split('\n').slice(1);
    expect(lines).toHaveLength(facts('raw-sales').rowsInFile);
    expect(lines.length - new Set(lines).size).toBe(3);
    const rows = parse(DATASETS['raw-sales']!.csv);
    expect(new Set(rows.map((o) => o.order_id)).size).toBe(facts('raw-sales').uniqueOrders);
    expect(rows.filter((o) => o.region === '').map((o) => o.order_id)).toEqual(facts('raw-sales').blankRegionOrderIds);
    expect(rows.filter((o) => o.quantity === '').map((o) => o.order_id)).toEqual(facts('raw-sales').blankQuantityOrderIds);
    expect(rows.filter((o) => o.unit_price.startsWith('₱'))).toHaveLength(facts('raw-sales').priceWithPesoSignRows);
    // The answer key: cleaned rows give the stated sales total.
    const cleaned = facts('raw-sales').cleanedRows as (string | number)[][];
    expect(cleaned).toHaveLength(facts('raw-sales').rowsAfterCleaning);
    expect(sum(cleaned.filter((r) => r[4] !== '').map((r) => Number(r[4]) * Number(r[5])))).toBe(facts('raw-sales').salesAfterCleaning_26OrdersWithAKnownQuantity);
    expect(cleaned.every((r) => /^\d{4}-\d{2}-\d{2}$/.test(String(r[1])))).toBe(true);
  });

  test('customer orders: mean, median, range and outliers', () => {
    const totals = parse(DATASETS['customer-orders']!.csv).map((o) => num(o.order_total));
    const sorted = [...totals].sort((a, b) => a - b);
    expect(totals).toHaveLength(facts('customer-orders').orders);
    expect(sum(totals)).toBe(facts('customer-orders').totalRevenue);
    expect(Math.round((sum(totals) / totals.length) * 100) / 100).toBe(facts('customer-orders').mean);
    expect((sorted[17]! + sorted[18]!) / 2).toBe(facts('customer-orders').median);
    expect(sorted[sorted.length - 1]! - sorted[0]!).toBe(facts('customer-orders').range);
    for (const [id, total] of facts('customer-orders').outlierOrders as [string, number][]) {
      expect(parse(DATASETS['customer-orders']!.csv).find((o) => o.order_id === id)!.order_total).toBe(String(total));
    }
  });

  test('inventory: items at or below the reorder level', () => {
    const rows = parse(DATASETS['product-inventory']!.csv);
    expect(rows.filter((o) => num(o.stock_on_hand) <= num(o.reorder_level))).toHaveLength(facts('product-inventory').countBelowOrAtReorderLevel);
    expect(sum(rows.map((o) => num(o.stock_on_hand) * num(o.unit_cost)))).toBe(facts('product-inventory').inventoryValueAtCost);
  });

  test('marketing campaigns: spend, revenue and ROAS', () => {
    const rows = parse(DATASETS['marketing-campaigns']!.csv);
    expect(sum(rows.map((o) => num(o.spend)))).toBe(facts('marketing-campaigns').totalSpend);
    expect(sum(rows.map((o) => num(o.revenue)))).toBe(facts('marketing-campaigns').totalRevenue);
    expect(Math.round((sum(rows.map((o) => num(o.revenue))) / sum(rows.map((o) => num(o.spend)))) * 100) / 100).toBe(facts('marketing-campaigns').overallRoas);
  });

  test('customer feedback: average rating and rating counts', () => {
    const ratings = parse(DATASETS['customer-feedback']!.csv).map((o) => num(o.rating));
    expect(ratings).toHaveLength(facts('customer-feedback').responses);
    expect(Math.round((sum(ratings) / ratings.length) * 100) / 100).toBe(facts('customer-feedback').averageRating);
    expect(ratings.every((rating) => rating >= 1 && rating <= 5)).toBe(true);
  });

  test('employee performance: attainment', () => {
    const rows = parse(DATASETS['employee-performance']!.csv);
    expect(Math.round((sum(rows.map((o) => num(o.sales_actual))) / sum(rows.map((o) => num(o.sales_target)))) * 1000) / 10).toBe(facts('employee-performance').overallAttainmentPercent);
  });

  test('monthly revenue: yearly totals, growth and the trend line', () => {
    const rows = parse(DATASETS['monthly-revenue']!.csv);
    const revenue = rows.map((o) => num(o.revenue));
    expect(rows).toHaveLength(24);
    expect(sum(revenue.slice(0, 12))).toBe(facts('monthly-revenue').revenue2024);
    expect(sum(revenue.slice(12))).toBe(facts('monthly-revenue').revenue2025);
    expect(Math.round((sum(revenue.slice(12)) / sum(revenue.slice(0, 12)) - 1) * 1000) / 10).toBe(facts('monthly-revenue').yearOverYearGrowthPercent);
    const x = revenue.map((_, i) => i + 1);
    const mx = sum(x) / 24;
    const my = sum(revenue) / 24;
    const slope = sum(x.map((xi, i) => (xi - mx) * (revenue[i]! - my))) / sum(x.map((xi) => (xi - mx) ** 2));
    expect(Math.round(slope * 100) / 100).toBe(facts('monthly-revenue').linearTrend_allMonths.slopePerMonth);
  });
});
