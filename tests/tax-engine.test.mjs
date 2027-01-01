import test from 'node:test';
import assert from 'node:assert/strict';
import TaxEngine from '../public/tax-engine.js';

test('§ 32a EStG 2025: Grundfreibetrag und alle Tarifzonen', () => {
  assert.equal(TaxEngine.calculateIncomeTax(0, 2025, false).est, 0);
  assert.equal(TaxEngine.calculateIncomeTax(12096, 2025, false).est, 0);
  assert.ok(TaxEngine.calculateIncomeTax(12097, 2025, false).est >= 0);

  // Zone 2
  const z2 = TaxEngine.calculateIncomeTax(15000, 2025, false);
  assert.ok(z2.est > 400 && z2.est < 600);

  // Zone 3
  const z3 = TaxEngine.calculateIncomeTax(45000, 2025, false);
  assert.ok(z3.est > 8500 && z3.est < 10500);

  // Zone 4 (42 %)
  const z4 = TaxEngine.calculateIncomeTax(100000, 2025, false);
  assert.equal(z4.est, Math.floor(0.42 * 100000 - 10911.92));

  // Zone 5 (45 %)
  const z5 = TaxEngine.calculateIncomeTax(300000, 2025, false);
  assert.equal(z5.est, Math.floor(0.45 * 300000 - 19246.67));
});

test('§ 32a EStG 2026: Grundfreibetrag und Splitting-Vorteil', () => {
  assert.equal(TaxEngine.calculateIncomeTax(12348, 2026, false).est, 0);
  const single = TaxEngine.calculateIncomeTax(80000, 2026, false);
  const splitting = TaxEngine.calculateIncomeTax(80000, 2026, true);
  assert.equal(splitting.est, TaxEngine.calculateIncomeTax(40000, 2026, false).est * 2);
  assert.ok(splitting.est < single.est, 'Splitting muss günstiger sein bei Einzelverdiener');
});

test('Solidaritätszuschlag: Freigrenze und Milderungszone', () => {
  assert.equal(TaxEngine.calculateSolidaritySurcharge(19950, 2025, false), 0);
  const mitigated = TaxEngine.calculateSolidaritySurcharge(21000, 2025, false);
  assert.ok(mitigated > 0 && mitigated < 21000 * 0.055);
  const full = TaxEngine.calculateSolidaritySurcharge(100000, 2025, false);
  assert.equal(full, 5500);
});

test('Progressionsvorbehalt § 32b EStG erhöht Steuer', () => {
  const without = TaxEngine.calculateWithProgression(30000, 0, 2026, false);
  const withProg = TaxEngine.calculateWithProgression(30000, 12000, 2026, false);
  assert.ok(withProg.est > without.est);
  assert.ok(withProg.progressionDelta > 0);
});

test('Werbungskosten-Pauschale vs. Einzelkosten & § 35a-Deckelung', () => {
  const lowInput = {
    ...TaxEngine.getDefaultInput(2026),
    grossSalary: 40000,
    paidWageTax: 5500,
    bankFee: 16,
    householdServices: 50000, // 20% wäre 10.000, gedeckelt bei 4.000 €
    craftsmanLabor: 20000     // 20% wäre 4.000, gedeckelt bei 1.200 €
  };
  const lowRes = TaxEngine.calculateFullReturn(lowInput);
  assert.equal(lowRes.usedWorkCosts, 1230);
  assert.equal(lowRes.workCostsBeatsPausch, false);
  assert.equal(lowRes.sec35aServices, 4000);
  assert.equal(lowRes.sec35aCraftsman, 1200);
  assert.equal(lowRes.sec35aTotal, 5200);

  const highRes = TaxEngine.calculateFullReturn({
    ...lowInput,
    commuteKm: 30,
    commuteDays: 200
  });
  assert.equal(highRes.workCostsBeatsPausch, true);
  assert.ok(highRes.usedWorkCosts > 1230);
});

test('ELSTER-XML ist wohlgeformt und escapet Sonderzeichen', () => {
  const input = {
    ...TaxEngine.getSampleInput(2026),
    firstName: 'Anna & Max',
    taxOffice: 'Bonn <Innenstadt>'
  };
  const result = TaxEngine.calculateFullReturn(input);
  const xml = TaxEngine.generateElsterXml(input, result);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('Anna &amp; Max'));
  assert.ok(xml.includes('Bonn &lt;Innenstadt&gt;'));
  assert.ok(xml.includes('<SteuertrainerElsterExport'));
  assert.ok(xml.includes('</SteuertrainerElsterExport>'));
});
