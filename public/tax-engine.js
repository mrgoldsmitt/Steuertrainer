/**
 * Steuertrainer – Deutsche Einkommensteuer-Engine 2025 & 2026
 * Berechnet § 32a EStG, Splitting, § 32b Progressionsvorbehalt, Soli inkl. Milderungszone,
 * Kirchensteuer, § 33 zumutbare Eigenbelastung, § 35a Direktabzüge, Kindergeld vs.
 * Kinderfreibetrag (§ 31), Sparer-Pauschbetrag (§ 32d), Optimierungshinweise & ELSTER-XML.
 *
 * Kompatibel mit Browser (window.TaxEngine) und Node.js (export / module).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.TaxEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const TAX_PARAMS = {
    2025: {
      year: 2025,
      grundfreibetrag: 12096,
      zone2End: 17443,
      zone2A: 932.30,
      zone2B: 1400,
      zone3End: 68480,
      zone3A: 176.64,
      zone3B: 2397,
      zone3C: 1015.13,
      zone4End: 277825,
      zone4Sub: 10911.92,
      zone5Sub: 19246.67,
      soliThresholdSingle: 19950,
      kinderfreibetragTotal: 9600, // KFB + BEA zusammen pro Kind
      kindergeldMonthly: 255,
      arbeitnehmerPausch: 1230,
      sonderausgabenPausch: 36,
      sparerPausch: 1000,
      homeofficeRate: 6,
      homeofficeMaxDays: 210,
      homeofficeMax: 1260,
      commuteRateShort: 0.30,
      commuteRateLong: 0.38,
      commuteUniformFromKm1: false,
      childcareShare: 0.80,
      childcareMax: 4800,
      kistDefaultRate: 0.09
    },
    2026: {
      year: 2026,
      grundfreibetrag: 12348,
      zone2End: 17799,
      zone2A: 914.51,
      zone2B: 1400,
      zone3End: 69878,
      zone3A: 173.10,
      zone3B: 2397,
      zone3C: 1034.87,
      zone4End: 277825,
      zone4Sub: 11135.63,
      zone5Sub: 19470.38,
      soliThresholdSingle: 20350,
      kinderfreibetragTotal: 9756,
      kindergeldMonthly: 259,
      arbeitnehmerPausch: 1230,
      sonderausgabenPausch: 36,
      sparerPausch: 1000,
      homeofficeRate: 6,
      homeofficeMaxDays: 210,
      homeofficeMax: 1260,
      commuteRateShort: 0.30,
      commuteRateLong: 0.38,
      commuteUniformFromKm1: true, // Optionale Berücksichtigung 0,38 € ab km 1
      childcareShare: 0.80,
      childcareMax: 4800,
      kistDefaultRate: 0.09
    }
  };

  const BUNDESLAENDER = {
    BW: { name: 'Baden-Württemberg', kistRate: 0.08 },
    BY: { name: 'Bayern', kistRate: 0.08 },
    BE: { name: 'Berlin', kistRate: 0.09 },
    BB: { name: 'Brandenburg', kistRate: 0.09 },
    HB: { name: 'Bremen', kistRate: 0.09 },
    HH: { name: 'Hamburg', kistRate: 0.09 },
    HE: { name: 'Hessen', kistRate: 0.09 },
    MV: { name: 'Mecklenburg-Vorpommern', kistRate: 0.09 },
    NI: { name: 'Niedersachsen', kistRate: 0.09 },
    NW: { name: 'Nordrhein-Westfalen', kistRate: 0.09 },
    RP: { name: 'Rheinland-Pfalz', kistRate: 0.09 },
    SL: { name: 'Saarland', kistRate: 0.09 },
    SN: { name: 'Sachsen', kistRate: 0.09 },
    ST: { name: 'Sachsen-Anhalt', kistRate: 0.09 },
    SH: { name: 'Schleswig-Holstein', kistRate: 0.09 },
    TH: { name: 'Thüringen', kistRate: 0.09 }
  };

  const DISABILITY_ALLOWANCE = {
    0: 0,
    20: 384,
    25: 384,
    30: 620,
    35: 620,
    40: 860,
    45: 860,
    50: 1140,
    55: 1140,
    60: 1420,
    65: 1420,
    70: 1780,
    75: 1780,
    80: 2120,
    85: 2120,
    90: 2460,
    95: 2460,
    100: 2840
  };

  function getParams(year) {
    return TAX_PARAMS[Number(year)] || TAX_PARAMS[2026];
  }

  function num(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function nonNeg(value) {
    return Math.max(0, num(value));
  }

  function round2(value) {
    return Math.round((num(value) + Number.EPSILON) * 100) / 100;
  }

  function formatEuro(value) {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(round2(value));
  }

  function formatPercent(value, digits = 1) {
    return `${(num(value) * 100).toFixed(digits).replace('.', ',')} %`;
  }

  function rawTariffSingle(zvEFloat, p) {
    const x = Math.floor(Math.max(0, zvEFloat));
    if (x <= p.grundfreibetrag) {
      return 0;
    }
    if (x <= p.zone2End) {
      const y = (x - p.grundfreibetrag) / 10000;
      return Math.floor((p.zone2A * y + p.zone2B) * y);
    }
    if (x <= p.zone3End) {
      const z = (x - p.zone2End) / 10000;
      return Math.floor((p.zone3A * z + p.zone3B) * z + p.zone3C);
    }
    if (x <= p.zone4End) {
      return Math.floor(0.42 * x - p.zone4Sub);
    }
    return Math.floor(0.45 * x - p.zone5Sub);
  }

  /**
   * Einkommensteuer nach § 32a EStG inkl. Grenz- & Durchschnittssteuersatz.
   */
  function calculateIncomeTax(zvE, year = 2026, splitting = false) {
    const p = getParams(year);
    const cleanZvE = Math.floor(Math.max(0, num(zvE)));
    const taxBase = splitting ? cleanZvE / 2 : cleanZvE;
    const taxSingle = rawTariffSingle(taxBase, p);
    const est = splitting ? taxSingle * 2 : taxSingle;

    // Grenzsteuersatz über kleinen Zuwachs (+100 € glättet Ganzzahlrundung)
    let marginalRate = 0;
    if (cleanZvE > 0) {
      const step = splitting ? 200 : 100;
      const basePlus = splitting ? (cleanZvE + step) / 2 : cleanZvE + step;
      const estPlus = splitting ? rawTariffSingle(basePlus, p) * 2 : rawTariffSingle(basePlus, p);
      marginalRate = (estPlus - est) / step;
    }

    const averageRate = cleanZvE > 0 ? est / cleanZvE : 0;

    return {
      est,
      zvE: cleanZvE,
      marginalRate: round2(marginalRate * 100) / 100,
      averageRate: round2(averageRate * 100) / 100
    };
  }

  /**
   * Progressionsvorbehalt nach § 32b EStG (z. B. Elterngeld, Arbeitslosengeld I, Krankengeld).
   */
  function calculateWithProgression(zvE, progressionIncome, year = 2026, splitting = false) {
    const cleanZvE = Math.floor(Math.max(0, num(zvE)));
    const prog = Math.floor(Math.max(0, num(progressionIncome)));
    if (prog <= 0 || cleanZvE <= 0) {
      const base = calculateIncomeTax(cleanZvE, year, splitting);
      return { ...base, specialRate: base.averageRate, progressionDelta: 0 };
    }
    const baseEst = calculateIncomeTax(cleanZvE, year, splitting).est;
    const combinedZvE = cleanZvE + prog;
    const combinedEst = calculateIncomeTax(combinedZvE, year, splitting).est;
    const specialRate = combinedZvE > 0 ? combinedEst / combinedZvE : 0;
    const progEst = Math.floor(cleanZvE * specialRate);
    return {
      est: progEst,
      zvE: cleanZvE,
      specialRate,
      progressionDelta: progEst - baseEst,
      marginalRate: calculateIncomeTax(combinedZvE, year, splitting).marginalRate,
      averageRate: cleanZvE > 0 ? progEst / cleanZvE : 0
    };
  }

  /**
   * Solidaritätszuschlag inkl. Freigrenze und 11,9 % Milderungszone.
   */
  function calculateSolidaritySurcharge(est, year = 2026, splitting = false) {
    const p = getParams(year);
    const cleanEst = Math.max(0, num(est));
    const threshold = splitting ? p.soliThresholdSingle * 2 : p.soliThresholdSingle;
    if (cleanEst <= threshold) {
      return 0;
    }
    const fullSoli = cleanEst * 0.055;
    const mitigated = (cleanEst - threshold) * 0.119;
    return round2(Math.min(fullSoli, mitigated));
  }

  /**
   * Gestaffelte zumutbare Eigenbelastung nach § 33 Abs. 3 EStG (BFH-Rechtsprechung in 3 Stufen).
   */
  function calculateReasonableBurden(gdE, splitting = false, children = 0) {
    const income = Math.max(0, num(gdE));
    const kids = Math.max(0, Math.floor(num(children)));
    if (income <= 0) return 0;

    let r1; let r2; let r3;
    if (kids >= 3) {
      r1 = 0.01; r2 = 0.01; r3 = 0.02;
    } else if (kids >= 1) {
      r1 = 0.02; r2 = 0.03; r3 = 0.04;
    } else if (splitting) {
      r1 = 0.04; r2 = 0.05; r3 = 0.06;
    } else {
      r1 = 0.05; r2 = 0.06; r3 = 0.07;
    }

    const tier1 = Math.min(income, 15340);
    const tier2 = Math.min(Math.max(0, income - 15340), 51130 - 15340);
    const tier3 = Math.max(0, income - 51130);

    return Math.floor(tier1 * r1 + tier2 * r2 + tier3 * r3);
  }

  /**
   * Entfernungspauschale (Anlage N).
   */
  function calculateCommuteDeduction(kmOneWay, workDays, year = 2026, useUniform38 = false) {
    const km = nonNeg(kmOneWay);
    const days = Math.min(365, nonNeg(workDays));
    if (km <= 0 || days <= 0) return 0;
    const p = getParams(year);
    const uniform = useUniform38 && p.commuteUniformFromKm1;
    if (uniform) {
      return round2(km * 0.38 * days);
    }
    const shortKm = Math.min(km, 20);
    const longKm = Math.max(0, km - 20);
    return round2((shortKm * p.commuteRateShort + longKm * p.commuteRateLong) * days);
  }

  function getDefaultInput(year = 2026) {
    return {
      // Schritt 1: Persönliche Daten
      year: Number(year) === 2025 ? 2025 : 2026,
      firstName: '',
      lastName: '',
      taxId: '',
      birthDate: '',
      street: '',
      zipCity: '',
      taxOffice: '',
      iban: '',
      state: 'NW',
      splitting: false,
      churchTax: false,
      children: 0,
      taxClass: '1',
      // Schritt 2: Einkünfte
      grossSalary: 0,
      paidWageTax: 0,
      paidSoli: 0,
      paidChurchTax: 0,
      paidPension: 0,
      paidHealth: 0,
      paidCare: 0,
      paidUnemployment: 0,
      sideIncome: 0,
      progressionIncome: 0,
      capitalGains: 0,
      paidCapTax: 0,
      // Schritt 3: Werbungskosten (sinnvolle Standard-Pauschale vorbelegt)
      commuteKm: 0,
      commuteDays: 0,
      commuteUniform2026: false,
      homeofficeDays: 0,
      workEquipment: 0,
      bankFee: 16,
      telecomFee: 0,
      trainingCosts: 0,
      applicationCosts: 0,
      mealAllowance: 0,
      unionFees: 0,
      otherWorkCosts: 0,
      // Schritt 4: Sonderausgaben & Vorsorge
      autoImportSocial: true,
      otherInsurance: 0,
      donations: 0,
      childcareCosts: 0,
      firstStudyCosts: 0,
      paidChurchTaxDeductible: 0,
      // Schritt 5: Außergewöhnliche Belastungen & § 35a
      medicalCosts: 0,
      disabilityGrade: 0,
      householdServices: 0,
      craftsmanLabor: 0,
      householdMiniJob: 0
    };
  }

  function getSampleInput(year = 2026) {
    return {
      ...getDefaultInput(year),
      firstName: 'Max',
      lastName: 'Mustermann',
      taxId: '12345678901',
      birthDate: '1997-04-12',
      street: 'Musterstraße 12',
      zipCity: '53111 Bonn',
      taxOffice: 'Bonn-Innenstadt',
      iban: 'DE89370400440532013000',
      state: 'NW',
      splitting: false,
      churchTax: false,
      children: 0,
      taxClass: '1',
      grossSalary: 46500,
      paidWageTax: 6850,
      paidSoli: 0,
      paidChurchTax: 0,
      paidPension: 4324,
      paidHealth: 3650,
      paidCare: 837,
      paidUnemployment: 604,
      sideIncome: 0,
      progressionIncome: 0,
      capitalGains: 680,
      paidCapTax: 0,
      commuteKm: 24,
      commuteDays: 145,
      commuteUniform2026: year === 2026,
      homeofficeDays: 75,
      workEquipment: 420,
      bankFee: 16,
      telecomFee: 180,
      trainingCosts: 250,
      applicationCosts: 0,
      mealAllowance: 0,
      unionFees: 0,
      otherWorkCosts: 0,
      autoImportSocial: true,
      otherInsurance: 480,
      donations: 120,
      childcareCosts: 0,
      firstStudyCosts: 0,
      paidChurchTaxDeductible: 0,
      medicalCosts: 260,
      disabilityGrade: 0,
      householdServices: 640,
      craftsmanLabor: 380,
      householdMiniJob: 0
    };
  }

  /**
   * Vollständige Steuererklärungs-Berechnung.
   */
  function calculateFullReturn(rawInput = {}) {
    const input = { ...getDefaultInput(rawInput.year || 2026), ...rawInput };
    const p = getParams(input.year);
    const splitting = Boolean(input.splitting);
    const children = Math.max(0, Math.floor(nonNeg(input.children)));
    const stateInfo = BUNDESLAENDER[input.state] || BUNDESLAENDER.NW;
    const kistRate = input.churchTax ? stateInfo.kistRate : 0;

    // 1. Einkünfte aus nichtselbstständiger Arbeit & Werbungskosten
    const grossSalary = nonNeg(input.grossSalary);
    const commuteDeduction = calculateCommuteDeduction(
      input.commuteKm,
      input.commuteDays,
      p.year,
      Boolean(input.commuteUniform2026)
    );
    const homeofficeDaysUsed = Math.min(p.homeofficeMaxDays, Math.floor(nonNeg(input.homeofficeDays)));
    const homeofficeDeduction = Math.min(p.homeofficeMax, homeofficeDaysUsed * p.homeofficeRate);
    const telecomDeduction = Math.min(240, nonNeg(input.telecomFee));

    const itemizedWorkCosts = round2(
      commuteDeduction +
      homeofficeDeduction +
      nonNeg(input.workEquipment) +
      nonNeg(input.bankFee) +
      telecomDeduction +
      nonNeg(input.trainingCosts) +
      nonNeg(input.applicationCosts) +
      nonNeg(input.mealAllowance) +
      nonNeg(input.unionFees) +
      nonNeg(input.otherWorkCosts)
    );

    const pauschbetrag = p.arbeitnehmerPausch * (splitting ? 1 : 1);
    const usedWorkCosts = grossSalary > 0 ? Math.max(pauschbetrag, itemizedWorkCosts) : itemizedWorkCosts;
    const workCostsBeatsPausch = itemizedWorkCosts > pauschbetrag;
    const incomeEmployment = Math.max(0, round2(grossSalary - usedWorkCosts));

    const sideIncome = nonNeg(input.sideIncome);
    const gdE = round2(incomeEmployment + sideIncome);

    // 2. Sonderausgaben & Vorsorgeaufwendungen
    const paidPension = input.autoImportSocial ? nonNeg(input.paidPension) : 0;
    const paidHealth = input.autoImportSocial ? nonNeg(input.paidHealth) : 0;
    const paidCare = input.autoImportSocial ? nonNeg(input.paidCare) : 0;
    const paidUnemployment = input.autoImportSocial ? nonNeg(input.paidUnemployment) : 0;

    // Vereinfachte steuerliche Anrechnung: Basis-RV voll absetzbar (ab 2023: 100 %), KV/PV ca. 96 % Basisanteil
    const pensionDeductible = round2(paidPension);
    const healthCareCap = splitting ? 3800 : 1900;
    const healthCareBasis = round2(paidHealth * 0.96 + paidCare);
    const otherInsTotal = round2(paidUnemployment + nonNeg(input.otherInsurance));
    const otherProvisionDeductible = round2(Math.max(healthCareBasis, Math.min(healthCareCap, healthCareBasis + otherInsTotal)));
    const provisionTotal = round2(pensionDeductible + otherProvisionDeductible);

    const donationsMax = round2(gdE * 0.20);
    const donationsDeductible = round2(Math.min(nonNeg(input.donations), donationsMax > 0 ? donationsMax : nonNeg(input.donations)));
    const childcareDeductible = round2(Math.min(nonNeg(input.childcareCosts) * p.childcareShare, p.childcareMax * children));
    const firstStudyDeductible = round2(Math.min(nonNeg(input.firstStudyCosts), 6000));
    const kistDeductible = round2(nonNeg(input.paidChurchTaxDeductible));

    const specialExpensesItemized = round2(donationsDeductible + childcareDeductible + firstStudyDeductible + kistDeductible);
    const specialExpensesPausch = p.sonderausgabenPausch * (splitting ? 2 : 1);
    const specialExpensesUsed = Math.max(specialExpensesPausch, specialExpensesItemized);

    // 3. Außergewöhnliche Belastungen (§ 33 & § 33b)
    const medicalCosts = nonNeg(input.medicalCosts);
    const reasonableBurden = calculateReasonableBurden(gdE, splitting, children);
    const agbGeneralDeductible = Math.max(0, round2(medicalCosts - reasonableBurden));
    const disabilityAllowance = DISABILITY_ALLOWANCE[Number(input.disabilityGrade)] || 0;
    const agbTotal = round2(agbGeneralDeductible + disabilityAllowance);

    // 4. Zu versteuerndes Einkommen (ohne / mit Kinderfreibetrag)
    const zvEWithoutKids = Math.max(0, Math.floor(gdE - provisionTotal - specialExpensesUsed - agbTotal));
    const kfbAmount = children * p.kinderfreibetragTotal;
    const kindergeldAnnual = children * p.kindergeldMonthly * 12;

    const taxNoKids = calculateWithProgression(zvEWithoutKids, input.progressionIncome, p.year, splitting);
    let finalZvE = zvEWithoutKids;
    let tariffResult = taxNoKids;
    let kfbApplied = false;
    let kindergeldAddback = 0;

    if (children > 0) {
      const zvEWithKids = Math.max(0, zvEWithoutKids - kfbAmount);
      const taxWithKids = calculateWithProgression(zvEWithKids, input.progressionIncome, p.year, splitting);
      const taxSavingByKfb = taxNoKids.est - taxWithKids.est;
      if (taxSavingByKfb > kindergeldAnnual) {
        kfbApplied = true;
        finalZvE = zvEWithKids;
        tariffResult = taxWithKids;
        kindergeldAddback = kindergeldAnnual;
      }
    }

    // 5. Kapitalerträge & Günstigerprüfung (§ 32d Abs. 6 EStG)
    const sparerPausch = p.sparerPausch * (splitting ? 2 : 1);
    const capitalGains = nonNeg(input.capitalGains);
    const taxableCap = Math.max(0, round2(capitalGains - sparerPausch));
    const paidCapTax = nonNeg(input.paidCapTax);
    const flatCapTax = round2(taxableCap * 0.25);

    let favorableCapCheck = false;
    let effectiveCapTax = flatCapTax;
    if (taxableCap > 0) {
      const withCapEst = calculateWithProgression(finalZvE + taxableCap, input.progressionIncome, p.year, splitting).est;
      const capDeltaAtTariff = withCapEst - tariffResult.est;
      if (capDeltaAtTariff < flatCapTax) {
        favorableCapCheck = true;
        effectiveCapTax = round2(Math.max(0, capDeltaAtTariff));
      }
    }

    // 6. Direktabzüge nach § 35a EStG
    const sec35aServices = round2(Math.min(4000, nonNeg(input.householdServices) * 0.20));
    const sec35aCraftsman = round2(Math.min(1200, nonNeg(input.craftsmanLabor) * 0.20));
    const sec35aMiniJob = round2(Math.min(510, nonNeg(input.householdMiniJob) * 0.20));
    const sec35aTotal = round2(sec35aServices + sec35aCraftsman + sec35aMiniJob);

    const estBefore35a = round2(tariffResult.est + kindergeldAddback);
    const estAfter35a = round2(Math.max(0, estBefore35a - sec35aTotal));
    const assessedTaxBaseForSoli = Math.max(0, tariffResult.est - sec35aTotal);
    const assessedSoli = calculateSolidaritySurcharge(assessedTaxBaseForSoli, p.year, splitting);
    const assessedChurchTax = round2(assessedTaxBaseForSoli * kistRate);

    const totalAssessed = round2(estAfter35a + assessedSoli + assessedChurchTax + effectiveCapTax);
    const totalPaid = round2(
      nonNeg(input.paidWageTax) +
      nonNeg(input.paidSoli) +
      nonNeg(input.paidChurchTax) +
      paidCapTax
    );

    const refundOrPayment = round2(totalPaid - totalAssessed); // positiv = Erstattung

    return {
      year: p.year,
      splitting,
      params: p,
      grossSalary,
      commuteDeduction,
      homeofficeDeduction,
      homeofficeDaysUsed,
      telecomDeduction,
      itemizedWorkCosts,
      pauschbetrag,
      usedWorkCosts,
      workCostsBeatsPausch,
      incomeEmployment,
      sideIncome,
      gdE,
      pensionDeductible,
      otherProvisionDeductible,
      provisionTotal,
      donationsDeductible,
      childcareDeductible,
      firstStudyDeductible,
      specialExpensesUsed,
      reasonableBurden,
      agbGeneralDeductible,
      disabilityAllowance,
      agbTotal,
      zvE: finalZvE,
      kfbApplied,
      kfbAmount,
      kindergeldAnnual,
      marginalRate: tariffResult.marginalRate,
      averageRate: tariffResult.averageRate,
      progressionDelta: tariffResult.progressionDelta || 0,
      taxableCap,
      sparerPausch,
      favorableCapCheck,
      sec35aServices,
      sec35aCraftsman,
      sec35aMiniJob,
      sec35aTotal,
      estBefore35a,
      estAfter35a,
      assessedSoli,
      assessedChurchTax,
      effectiveCapTax,
      totalAssessed,
      totalPaid,
      refundOrPayment,
      isRefund: refundOrPayment >= 0
    };
  }

  /**
   * Zielgerichtete Spar-Tipps („Das kannst du noch rausholen!“).
   */
  function generateOptimizationHints(rawInput, result) {
    const input = { ...getDefaultInput(result.year), ...rawInput };
    const hints = [];
    const margin = Math.max(0.14, result.marginalRate || 0.25);

    if (nonNeg(input.bankFee) < 16) {
      hints.push({
        id: 'bank-fee',
        title: 'Kontoführungsgebühren-Pauschale ansetzen',
        description: 'Das Finanzamt erkennt ohne Beleg 16 € pro Jahr für ein beruflich genutztes Gehaltskonto an.',
        potential: round2((16 - nonNeg(input.bankFee)) * margin),
        priority: 'info'
      });
    }

    const gapToPausch = result.pauschbetrag - result.itemizedWorkCosts;
    if (result.grossSalary > 0 && gapToPausch > 0 && gapToPausch <= 450) {
      hints.push({
        id: 'work-costs-gap',
        title: `Nur noch ${formatEuro(gapToPausch)} bis über die Pauschale!`,
        description: 'Jeder weitere Euro an Arbeitsmitteln (Laptop-Anteil, Fachbücher, Bürostuhl), Homeoffice-Tagen oder Fortbildung senkt ab sofort direkt deine Steuerlast.',
        potential: round2(250 * margin),
        priority: 'tip'
      });
    }

    if (nonNeg(input.homeofficeDays) === 0 && result.grossSalary > 0) {
      hints.push({
        id: 'homeoffice',
        title: 'Homeoffice-Tage prüfen (6 €/Tag)',
        description: 'Für Tage im Homeoffice ohne Arbeitszimmer gibt es 6 € pro Tag (max. 1.260 € / 210 Tage). Auch an Tagen mit kurzer Bürotätigkeit zählen reine Homeoffice-Tage.',
        potential: round2(60 * 6 * margin),
        priority: 'tip'
      });
    }

    if (nonNeg(input.telecomFee) === 0 && result.grossSalary > 0) {
      hints.push({
        id: 'telecom',
        title: 'Telefon & Internet beruflich absetzen',
        description: 'Ohne Einzelnachweis akzeptieren viele Finanzämter pauschal 20 % der Kosten, maximal 20 €/Monat (240 €/Jahr).',
        potential: round2(240 * margin),
        priority: 'info'
      });
    }

    if (nonNeg(input.householdServices) === 0 && nonNeg(input.craftsmanLabor) === 0) {
      hints.push({
        id: 'sec35a',
        title: 'Nebenkostenabrechnung prüfen (§ 35a EStG)',
        description: 'Auch Mieter können Hausmeister, Gartenpflege, Treppenhausreinigung, Winterdienst und Schornsteinfeger absetzen — 20 % gehen direkt von der Steuer ab!',
        potential: 160,
        priority: 'high'
      });
    }

    if (result.taxableCap > 0 && nonNeg(input.paidCapTax) > 0 && result.favorableCapCheck) {
      hints.push({
        id: 'kap-check',
        title: 'Günstigerprüfung in Anlage KAP nutzen',
        description: 'Dein persönlicher Einkommensteuersatz liegt unter 25 % Abgeltungsteuer. Mit Anlage KAP bekommst du zu viel gezahlte Kapitalertragsteuer zurück.',
        potential: round2(Math.max(0, nonNeg(input.paidCapTax) - result.effectiveCapTax)),
        priority: 'high'
      });
    }

    if (result.year === 2026 && nonNeg(input.commuteKm) > 0 && !input.commuteUniform2026) {
      const diff = calculateCommuteDeduction(input.commuteKm, input.commuteDays, 2026, true) -
                   calculateCommuteDeduction(input.commuteKm, input.commuteDays, 2026, false);
      if (diff > 5) {
        hints.push({
          id: 'commute-2026',
          title: 'Entfernungspauschale 2026 ab dem 1. km',
          description: `Aktiviere die Option „0,38 € ab 1. km“ für 2026, um +${formatEuro(diff)} mehr Werbungskosten zu simulieren.`,
          potential: round2(diff * margin),
          priority: 'tip'
        });
      }
    }

    if (nonNeg(input.donations) === 0 && result.grossSalary > 20000) {
      hints.push({
        id: 'donations',
        title: 'Spenden & Mitgliedsbeiträge nicht vergessen',
        description: 'Bis 300 € pro Spende genügt der vereinfachte Kontoauszug als Nachweis für das Finanzamt.',
        potential: round2(100 * margin),
        priority: 'info'
      });
    }

    if (result.medicalCosts > 0 && result.agbGeneralDeductible === 0) {
      hints.push({
        id: 'medical-threshold',
        title: `Zumutbare Belastung nicht überschritten (${formatEuro(result.reasonableBurden)})`,
        description: 'Krankheitskosten wirken erst steuermindernd, wenn sie die zumutbare Eigenbelastung übersteigen. Sammle Zahnarzt-, Brillen- und Rezeptkosten möglichst in einem Jahr.',
        potential: 0,
        priority: 'info'
      });
    }

    return hints;
  }

  /**
   * Strukturierte Mein-ELSTER-Übertragungsübersicht (Anlagen, Zeilen, Kennziffern).
   */
  function generateElsterSummary(rawInput, result) {
    const input = { ...getDefaultInput(result.year), ...rawInput };
    const stateName = (BUNDESLAENDER[input.state] || BUNDESLAENDER.NW).name;

    const forms = [
      {
        id: 'est1a',
        title: 'Hauptvordruck (ESt 1 A)',
        fields: [
          { key: 'taxYear', label: 'Veranlagungszeitraum', line: 'Seite 1, Kopf', value: String(result.year) },
          { key: 'taxId', label: 'Steuer-Identifikationsnummer', line: 'Zeile 6 / 16', value: input.taxId || '–' },
          { key: 'name', label: 'Name', line: 'Zeile 7–8', value: `${input.lastName || '–'}, ${input.firstName || '–'}` },
          { key: 'address', label: 'Anschrift', line: 'Zeile 11–13', value: `${input.street || '–'}, ${input.zipCity || '–'}` },
          { key: 'state', label: 'Bundesland / Finanzamt', line: 'Zeile 1–2', value: `${stateName} (${input.taxOffice || '–'})` },
          { key: 'splitting', label: 'Veranlagungsart', line: 'Zeile 24', value: result.splitting ? 'Zusammenveranlagung' : 'Einzelveranlagung' },
          { key: 'iban', label: 'IBAN (für Erstattung)', line: 'Zeile 31', value: input.iban || '–' }
        ]
      },
      {
        id: 'anlageN',
        title: 'Anlage N (Einkünfte aus nichtselbstständiger Arbeit)',
        fields: [
          { key: 'grossSalary', label: 'Bruttoarbeitslohn', line: 'LStB Zeile 3 / Anlage N Z. 6', value: formatEuro(input.grossSalary) },
          { key: 'paidWageTax', label: 'Einbehaltene Lohnsteuer', line: 'LStB Zeile 4 / Anlage N Z. 7', value: formatEuro(input.paidWageTax) },
          { key: 'paidSoli', label: 'Einbehaltener Solidaritätszuschlag', line: 'LStB Zeile 5', value: formatEuro(input.paidSoli) },
          { key: 'paidChurchTax', label: 'Einbehaltene Kirchensteuer', line: 'LStB Zeile 6', value: formatEuro(input.paidChurchTax) },
          { key: 'commute', label: 'Entfernungspauschale', line: 'Anlage N Z. 31–39', value: `${nonNeg(input.commuteKm)} km × ${nonNeg(input.commuteDays)} Tage (${formatEuro(result.commuteDeduction)})` },
          { key: 'homeoffice', label: 'Tagespauschale Homeoffice', line: 'Anlage N Z. 45', value: `${result.homeofficeDaysUsed} Tage (${formatEuro(result.homeofficeDeduction)})` },
          { key: 'equipment', label: 'Arbeitsmittel', line: 'Anlage N Z. 41–42', value: formatEuro(input.workEquipment) },
          { key: 'bankTel', label: 'Kontoführung & Telefon/Internet', line: 'Anlage N Z. 46–48', value: formatEuro(nonNeg(input.bankFee) + result.telecomDeduction) },
          { key: 'training', label: 'Fortbildungskosten', line: 'Anlage N Z. 44', value: formatEuro(input.trainingCosts) }
        ]
      },
      {
        id: 'vorsorge',
        title: 'Anlage Vorsorgeaufwand',
        fields: [
          { key: 'rv', label: 'Arbeitnehmeranteil Rentenversicherung', line: 'LStB Zeile 23a / Anlage V Z. 4', value: formatEuro(input.autoImportSocial ? input.paidPension : 0) },
          { key: 'kv', label: 'Arbeitnehmeranteil Krankenversicherung', line: 'LStB Zeile 25 / Anlage V Z. 11', value: formatEuro(input.autoImportSocial ? input.paidHealth : 0) },
          { key: 'pv', label: 'Arbeitnehmeranteil Pflegeversicherung', line: 'LStB Zeile 26 / Anlage V Z. 13', value: formatEuro(input.autoImportSocial ? input.paidCare : 0) },
          { key: 'av', label: 'Arbeitslosenversicherung', line: 'LStB Zeile 27 / Anlage V Z. 45', value: formatEuro(input.autoImportSocial ? input.paidUnemployment : 0) },
          { key: 'otherIns', label: 'Weitere Versicherungen (z. B. Haftpflicht)', line: 'Anlage V Z. 48', value: formatEuro(input.otherInsurance) }
        ]
      },
      {
        id: 'sonderausgaben',
        title: 'Anlage Sonderausgaben',
        fields: [
          { key: 'donations', label: 'Spenden & Mitgliedsbeiträge', line: 'Zeile 5', value: formatEuro(input.donations) },
          { key: 'firstStudy', label: 'Aufwendungen Erstausbildung/-studium', line: 'Zeile 13', value: formatEuro(input.firstStudyCosts) },
          { key: 'kistPaid', label: 'Gezahlte Kirchensteuer (Sonderausgabe)', line: 'Zeile 4', value: formatEuro(input.paidChurchTaxDeductible) }
        ]
      },
      {
        id: 'haushalt',
        title: 'Anlage Haushaltsnahe Aufwendungen (§ 35a EStG)',
        fields: [
          { key: 'services', label: 'Haushaltsnahe Dienstleistungen (20 %, max. 4.000 €)', line: 'Zeile 5', value: `${formatEuro(input.householdServices)} → Abzug ${formatEuro(result.sec35aServices)}` },
          { key: 'craftsman', label: 'Handwerkerleistungen Lohnanteil (20 %, max. 1.200 €)', line: 'Zeile 6', value: `${formatEuro(input.craftsmanLabor)} → Abzug ${formatEuro(result.sec35aCraftsman)}` },
          { key: 'minijob', label: 'Haushaltsnahes Beschäftigungsverhältnis', line: 'Zeile 4', value: `${formatEuro(input.householdMiniJob)} → Abzug ${formatEuro(result.sec35aMiniJob)}` }
        ]
      }
    ];

    if (nonNeg(input.capitalGains) > 0 || nonNeg(input.paidCapTax) > 0) {
      forms.push({
        id: 'kap',
        title: 'Anlage KAP (Kapitalerträge)',
        fields: [
          { key: 'capGains', label: 'Kapitalerträge gesamt', line: 'Zeile 7', value: formatEuro(input.capitalGains) },
          { key: 'capTax', label: 'Einbehaltene Kapitalertragsteuer', line: 'Zeile 37', value: formatEuro(input.paidCapTax) },
          { key: 'favCheck', label: 'Antrag Günstigerprüfung', line: 'Zeile 4', value: result.favorableCapCheck ? 'Ja (empfohlen)' : 'Nein' }
        ]
      });
    }

    if (nonNeg(input.children) > 0) {
      forms.push({
        id: 'kind',
        title: 'Anlage Kind',
        fields: [
          { key: 'children', label: 'Anzahl berücksichtigter Kinder', line: 'Kopf', value: String(Math.floor(nonNeg(input.children))) },
          { key: 'childcare', label: 'Kinderbetreuungskosten (absetzbar 80 %)', line: 'Zeile 69', value: `${formatEuro(input.childcareCosts)} → ${formatEuro(result.childcareDeductible)}` },
          { key: 'kindergeld', label: 'Anspruch auf Kindergeld (jährlich)', line: 'Zeile 6', value: formatEuro(result.kindergeldAnnual) }
        ]
      });
    }

    if (nonNeg(input.medicalCosts) > 0 || Number(input.disabilityGrade) > 0) {
      forms.push({
        id: 'agb',
        title: 'Anlage Außergewöhnliche Belastungen',
        fields: [
          { key: 'medical', label: 'Krankheits- / Kurkosten gesamt', line: 'Zeile 19', value: formatEuro(input.medicalCosts) },
          { key: 'gdb', label: 'Grad der Behinderung (GdB)', line: 'Zeile 4', value: `${Number(input.disabilityGrade) || 0} (Pauschbetrag ${formatEuro(result.disabilityAllowance)})` }
        ]
      });
    }

    return forms;
  }

  function escapeXml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Erzeugt wohlgeformtes ELSTER-Übergabe-XML für Dokumentation & Übernahme in Mein ELSTER.
   */
  function generateElsterXml(rawInput, result) {
    const input = { ...getDefaultInput(result.year), ...rawInput };
    const lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<!-- Steuertrainer ELSTER-Export (Lern- und Übertragungshilfe) -->',
      '<!-- Hinweis: Ohne lizenzierte ERiC-Client-Software erfolgt die finale Übermittlung über https://www.elster.de/eportal/start -->',
      `<SteuertrainerElsterExport version="1.0.0" veranlagungsjahr="${escapeXml(result.year)}" erstelltAm="${escapeXml(new Date().toISOString())}">`,
      '  <HauptvordruckESt1A>',
      `    <SteuerId>${escapeXml(input.taxId)}</SteuerId>`,
      `    <Vorname>${escapeXml(input.firstName)}</Vorname>`,
      `    <Nachname>${escapeXml(input.lastName)}</Nachname>`,
      `    <Geburtsdatum>${escapeXml(input.birthDate)}</Geburtsdatum>`,
      `    <Strasse>${escapeXml(input.street)}</Strasse>`,
      `    <PLZOrt>${escapeXml(input.zipCity)}</PLZOrt>`,
      `    <Bundesland>${escapeXml(input.state)}</Bundesland>`,
      `    <Finanzamt>${escapeXml(input.taxOffice)}</Finanzamt>`,
      `    <IBAN>${escapeXml(input.iban)}</IBAN>`,
      `    <Veranlagungsart>${result.splitting ? 'Zusammenveranlagung' : 'Einzelveranlagung'}</Veranlagungsart>`,
      `    <Kirchensteuerpflicht>${input.churchTax ? 'true' : 'false'}</Kirchensteuerpflicht>`,
      `    <AnzahlKinder>${Math.floor(nonNeg(input.children))}</AnzahlKinder>`,
      '  </HauptvordruckESt1A>',
      '  <AnlageN>',
      `    <Bruttoarbeitslohn>${round2(input.grossSalary).toFixed(2)}</Bruttoarbeitslohn>`,
      `    <Lohnsteuer>${round2(input.paidWageTax).toFixed(2)}</Lohnsteuer>`,
      `    <Solidaritaetszuschlag>${round2(input.paidSoli).toFixed(2)}</Solidaritaetszuschlag>`,
      `    <Kirchensteuer>${round2(input.paidChurchTax).toFixed(2)}</Kirchensteuer>`,
      `    <EntfernungKm>${nonNeg(input.commuteKm)}</EntfernungKm>`,
      `    <Arbeitstage>${nonNeg(input.commuteDays)}</Arbeitstage>`,
      `    <Entfernungspauschale>${result.commuteDeduction.toFixed(2)}</Entfernungspauschale>`,
      `    <HomeofficeTage>${result.homeofficeDaysUsed}</HomeofficeTage>`,
      `    <HomeofficePauschale>${result.homeofficeDeduction.toFixed(2)}</HomeofficePauschale>`,
      `    <Arbeitsmittel>${round2(input.workEquipment).toFixed(2)}</Arbeitsmittel>`,
      `    <Kontofuehrung>${round2(input.bankFee).toFixed(2)}</Kontofuehrung>`,
      `    <TelefonInternet>${result.telecomDeduction.toFixed(2)}</TelefonInternet>`,
      `    <Fortbildung>${round2(input.trainingCosts).toFixed(2)}</Fortbildung>`,
      `    <AngesetzteWerbungskosten>${result.usedWorkCosts.toFixed(2)}</AngesetzteWerbungskosten>`,
      '  </AnlageN>',
      '  <AnlageVorsorgeaufwand>',
      `    <Rentenversicherung>${round2(result.pensionDeductible).toFixed(2)}</Rentenversicherung>`,
      `    <Krankenversicherung>${round2(input.autoImportSocial ? input.paidHealth : 0).toFixed(2)}</Krankenversicherung>`,
      `    <Pflegeversicherung>${round2(input.autoImportSocial ? input.paidCare : 0).toFixed(2)}</Pflegeversicherung>`,
      `    <Arbeitslosenversicherung>${round2(input.autoImportSocial ? input.paidUnemployment : 0).toFixed(2)}</Arbeitslosenversicherung>`,
      `    <WeitereVersicherungen>${round2(input.otherInsurance).toFixed(2)}</WeitereVersicherungen>`,
      '  </AnlageVorsorgeaufwand>',
      '  <AnlageHaushaltsnaheAufwendungen>',
      `    <HaushaltsnaheDienstleistungen>${round2(input.householdServices).toFixed(2)}</HaushaltsnaheDienstleistungen>`,
      `    <HandwerkerleistungenLohnanteil>${round2(input.craftsmanLabor).toFixed(2)}</HandwerkerleistungenLohnanteil>`,
      `    <HaushaltsnahesBeschaeftigungsverhaeltnis>${round2(input.householdMiniJob).toFixed(2)}</HaushaltsnahesBeschaeftigungsverhaeltnis>`,
      `    <Steuerermaessigung35a>${result.sec35aTotal.toFixed(2)}</Steuerermaessigung35a>`,
      '  </AnlageHaushaltsnaheAufwendungen>',
      '  <Ergebnis>',
      `    <GesamtbetragDerEinkuenfte>${result.gdE.toFixed(2)}</GesamtbetragDerEinkuenfte>`,
      `    <ZuVersteuerndesEinkommen>${result.zvE.toFixed(2)}</ZuVersteuerndesEinkommen>`,
      `    <FestgesetzteESt>${result.estAfter35a.toFixed(2)}</FestgesetzteESt>`,
      `    <FestgesetzterSoli>${result.assessedSoli.toFixed(2)}</FestgesetzterSoli>`,
      `    <FestgesetzteKiSt>${result.assessedChurchTax.toFixed(2)}</FestgesetzteKiSt>`,
      `    <BereitsGezahlt>${result.totalPaid.toFixed(2)}</BereitsGezahlt>`,
      `    <ErstattungOderNachzahlung>${result.refundOrPayment.toFixed(2)}</ErstattungOderNachzahlung>`,
      '  </Ergebnis>',
      '</SteuertrainerElsterExport>'
    ];
    return lines.join('\n');
  }

  return {
    TAX_PARAMS,
    BUNDESLAENDER,
    DISABILITY_ALLOWANCE,
    getParams,
    round2,
    formatEuro,
    formatPercent,
    calculateIncomeTax,
    calculateWithProgression,
    calculateSolidaritySurcharge,
    calculateReasonableBurden,
    calculateCommuteDeduction,
    getDefaultInput,
    getSampleInput,
    calculateFullReturn,
    generateOptimizationHints,
    generateElsterSummary,
    generateElsterXml
  };
});
