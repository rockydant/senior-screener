// ========================
// 2026 Reference Values
// ========================

const SSI_MAX_INDIVIDUAL = 994;
const SSI_MAX_COUPLE = 1491;

const SNAP_MAX = { 1:298,2:546,3:785,4:994,5:1183,6:1421,7:1571,8:1789 };
const SNAP_GROSS_LIMIT = { 1:1696,2:2292,3:2888,4:3483,5:4079,6:4675,7:5271,8:5867 };
const SNAP_NET_LIMIT = { 1:1305,2:1763,3:2221,4:2680,5:3138,6:3596,7:4055,8:4513 };

const MSP_RESOURCE_SINGLE = 9950;
const MSP_RESOURCE_COUPLE = 14910;

const QMB_INCOME_SINGLE_MAX = 1565;
const QMB_INCOME_COUPLE_MAX = 2106;
const SLMB_INCOME_SINGLE_MIN = 1565.01;
const SLMB_INCOME_SINGLE_MAX = 1761;
const SLMB_INCOME_COUPLE_MIN = 2106.01;
const SLMB_INCOME_COUPLE_MAX = 2378;
const QI_INCOME_SINGLE_MIN = 1761;
const QI_INCOME_SINGLE_MAX = 1981;
const QI_INCOME_COUPLE_MIN = 2378;
const QI_INCOME_COUPLE_MAX = 2676;

const TX_MEDICAID_ELDERLY_INCOME_SINGLE = 2982;
const TX_MEDICAID_ELDERLY_INCOME_COUPLE = 5964;

const HARRIS_HEALTH_150_FPL = { 1:1956,2:2644,3:3332,4:4020,5:4708,6:5396,7:6084,8:6772 };

export const HCAD_GENERAL_SCHOOL_HOMESTEAD_EXEMPTION = 140000;
export const HCAD_OVER65_SCHOOL_EXEMPTION = 60000;

// Helpers
const canPassBasicStatus = (person) =>
  person.citizenStatus === 'citizen' || person.citizenStatus === 'lpr_5plus';

const householdIncome = (people) =>
  people.reduce((sum, p) => sum + p.monthlyIncome, 0);

const householdAssets = (people) =>
  people.reduce((sum, p) => sum + p.assets, 0);

const snapMaxForSize = (size) =>
  size <= 8 ? SNAP_MAX[size] : SNAP_MAX[8] + (size - 8) * 218;

const snapGrossLimitForSize = (size) =>
  size <= 8 ? SNAP_GROSS_LIMIT[size] : SNAP_GROSS_LIMIT[8] + (size - 8) * 596;

const snapNetLimitForSize = (size) =>
  size <= 8 ? SNAP_NET_LIMIT[size] : SNAP_NET_LIMIT[8] + (size - 8) * 459;

const harrisHealthLimit = (size) =>
  size <= 8 ? HARRIS_HEALTH_150_FPL[size] : HARRIS_HEALTH_150_FPL[8] + (size - 8) * 688;

const snapNetIncomeEstimate = (people, housingCost, medicalCost) => {
  const gross = householdIncome(people);
  return Math.max(0, gross - housingCost - medicalCost);
};

// ========================
// Screeners
// ========================

export function screenSSI(people) {
  const size = people.length;
  const totalIncome = householdIncome(people);
  const totalAssets = householdAssets(people);
  const allStatusOk = people.every(canPassBasicStatus);
  const allAgeOrDisability = people.every(p => p.age >= 65 || p.hasDisability);
  const incomeCap = size === 1 ? SSI_MAX_INDIVIDUAL : SSI_MAX_COUPLE;
  const assetCap = size === 1 ? 2000 : 3000;
  const likely = allStatusOk && allAgeOrDisability && totalAssets <= assetCap && totalIncome < incomeCap;
  const estimated = likely ? Math.max(0, incomeCap - totalIncome) : 0;
  return {
    id: 'ssi',
    program: 'SSI — Supplemental Security Income',
    icon: '🛡️',
    category: 'Income Support',
    likely,
    estimatedMonthly: likely ? `~$${Math.round(estimated)}/mo` : null,
    notes: [
      `Monthly income: $${totalIncome.toFixed(2)}`,
      `Countable assets: $${totalAssets.toFixed(2)} (limit: $${assetCap.toLocaleString()})`,
      'Final SSI amount depends on countable income rules and living arrangement.',
    ],
  };
}

export function screenSNAP(people, housingCost, medicalCost) {
  const size = people.length;
  const gross = householdIncome(people);
  const netEst = snapNetIncomeEstimate(people, housingCost, medicalCost);
  const maxAllotment = snapMaxForSize(size);
  const hasElderlyOrDisabled = people.some(p => p.age >= 60 || p.hasDisability);
  const grossLimit = snapGrossLimitForSize(size);
  const netLimit = snapNetLimitForSize(size);
  const grossPass = hasElderlyOrDisabled ? true : gross <= grossLimit;
  const netPass = netEst <= netLimit;
  const likely = grossPass && netPass;
  let estimated = likely ? Math.min(maxAllotment, Math.max(0, maxAllotment - 0.3 * netEst)) : 0;
  return {
    id: 'snap',
    program: 'SNAP / Food Benefits',
    icon: '🛒',
    category: 'Food Assistance',
    likely,
    estimatedMonthly: likely ? `~$${Math.round(estimated)}/mo` : null,
    notes: [
      `Gross income: $${gross.toFixed(2)}/mo`,
      `Estimated net income (after deductions): $${netEst.toFixed(2)}/mo`,
      `Max allotment for ${size}-person household: $${maxAllotment}`,
      'Official SNAP uses additional deductions; see SNAP office for exact amount.',
    ],
  };
}

export function screenMSP(people) {
  const size = people.length;
  const income = householdIncome(people);
  const assets = householdAssets(people);
  const allHaveMedicare = people.every(p => p.hasMedicare);
  const resourceLimit = size === 1 ? MSP_RESOURCE_SINGLE : MSP_RESOURCE_COUPLE;

  if (assets > resourceLimit || !allHaveMedicare) {
    return {
      id: 'msp',
      program: 'Medicare Savings Program (QMB / SLMB / QI)',
      icon: '🏥',
      category: 'Medicare Help',
      likely: false,
      estimatedMonthly: null,
      notes: [
        assets > resourceLimit
          ? `Assets $${assets.toLocaleString()} exceed resource limit $${resourceLimit.toLocaleString()}`
          : 'All household members need Medicare to qualify.',
      ],
    };
  }

  let tier = null;
  if (size === 1) {
    if (income <= QMB_INCOME_SINGLE_MAX) tier = 'QMB';
    else if (income >= SLMB_INCOME_SINGLE_MIN && income < SLMB_INCOME_SINGLE_MAX) tier = 'SLMB';
    else if (income >= QI_INCOME_SINGLE_MIN && income < QI_INCOME_SINGLE_MAX) tier = 'QI';
  } else {
    if (income <= QMB_INCOME_COUPLE_MAX) tier = 'QMB';
    else if (income >= SLMB_INCOME_COUPLE_MIN && income < SLMB_INCOME_COUPLE_MAX) tier = 'SLMB';
    else if (income >= QI_INCOME_COUPLE_MIN && income < QI_INCOME_COUPLE_MAX) tier = 'QI';
  }

  if (!tier) {
    return {
      id: 'msp',
      program: 'Medicare Savings Program',
      icon: '🏥',
      category: 'Medicare Help',
      likely: false,
      estimatedMonthly: null,
      notes: [`Income $${income.toFixed(2)}/mo appears above MSP screening ranges.`],
    };
  }

  const approxPartB = 185.00;
  const estValue = approxPartB * size;
  return {
    id: 'msp',
    program: `Medicare Savings Program — ${tier}`,
    icon: '🏥',
    category: 'Medicare Help',
    likely: true,
    estimatedMonthly: `~$${estValue.toFixed(0)}/mo in premium savings`,
    notes: [
      tier === 'QMB'
        ? 'QMB can help with Medicare Part A/B premiums AND cost-sharing.'
        : 'SLMB/QI typically help with the Part B premium.',
      `Income: $${income.toFixed(2)}/mo | Assets: $${assets.toLocaleString()}`,
    ],
  };
}

export function screenTXMedicaid(people) {
  const size = people.length;
  const income = householdIncome(people);
  const assets = householdAssets(people);
  const allStatusOk = people.every(canPassBasicStatus);
  const allAgeOrDisability = people.every(p => p.age >= 65 || p.hasDisability);
  const incomeLimit = size === 1 ? TX_MEDICAID_ELDERLY_INCOME_SINGLE : TX_MEDICAID_ELDERLY_INCOME_COUPLE;
  const likely = allStatusOk && allAgeOrDisability && income <= incomeLimit;
  return {
    id: 'txmedicaid',
    program: 'Texas Medicaid — Elderly & Long-Term Care',
    icon: '⚕️',
    category: 'Healthcare',
    likely,
    estimatedMonthly: likely ? 'Varies by services needed' : null,
    notes: [
      `Income: $${income.toFixed(2)}/mo (limit: $${incomeLimit.toLocaleString()}/mo)`,
      `Assets: $${assets.toLocaleString()}`,
      'Final eligibility also depends on medical need and care level.',
    ],
  };
}

export function screenHarrisHealth(people, livesInHarrisCounty) {
  const size = people.length;
  const income = householdIncome(people);
  const limit = harrisHealthLimit(size);
  const likely = livesInHarrisCounty && income <= limit;
  return {
    id: 'harrishealth',
    program: 'Harris Health Financial Assistance',
    icon: '🏨',
    category: 'Local Healthcare',
    likely,
    estimatedMonthly: likely ? 'Reduced-cost healthcare services' : null,
    notes: [
      livesInHarrisCounty ? '✓ Harris County resident' : '✗ Harris County residency required',
      `Income: $${income.toFixed(2)}/mo (150% FPL screen: $${limit.toLocaleString()}/mo)`,
    ],
  };
}

export function screenPropertyTax(people, ownsHome, homesteadPrimary) {
  const qualifyingSeniors = people.filter(p => p.age >= 65);
  const likely = ownsHome && homesteadPrimary && qualifyingSeniors.length > 0;
  return {
    id: 'propertytax',
    program: 'Texas Over-65 Homestead Property Tax Exemptions',
    icon: '🏡',
    category: 'Tax Relief',
    likely,
    estimatedMonthly: likely ? 'Depends on home value & tax rates' : null,
    notes: [
      ownsHome ? '✓ Owns home' : '✗ Must own home',
      homesteadPrimary ? '✓ Primary homestead' : '✗ Must be primary homestead',
      `School homestead exemption: $${HCAD_GENERAL_SCHOOL_HOMESTEAD_EXEMPTION.toLocaleString()}`,
      `Additional over-65 school exemption: $${HCAD_OVER65_SCHOOL_EXEMPTION.toLocaleString()}`,
    ],
  };
}

export function screenMETRO(people, livesInMetroArea) {
  const notes = [];
  let anyLikely = false;
  for (const p of people) {
    if (p.age >= 70) {
      anyLikely = true;
      notes.push(`${p.name}: Age 70+ — likely FREE rides`);
    } else if (p.age >= 65) {
      anyLikely = true;
      notes.push(`${p.name}: Age 65–69 — likely half-price fare`);
    }
  }
  if (!notes.length) notes.push('No one meets the senior fare age requirement.');
  return {
    id: 'metro',
    program: 'Houston METRO Senior Fare',
    icon: '🚌',
    category: 'Transportation',
    likely: anyLikely && livesInMetroArea,
    estimatedMonthly: anyLikely && livesInMetroArea ? 'Transportation savings' : null,
    notes: [
      ...notes,
      livesInMetroArea ? '✓ Houston METRO area resident' : '✗ Must live in METRO service area',
    ],
  };
}

export function screenSSNote(people) {
  const totalSS = people.reduce((s, p) => s + (p.getSsRetirement ? p.ssAmount : 0), 0);
  return {
    id: 'ss',
    program: 'Social Security Retirement',
    icon: '📋',
    category: 'Income Support',
    likely: people.some(p => p.age >= 62),
    estimatedMonthly: totalSS > 0 ? `$${totalSS.toFixed(2)}/mo (as entered)` : 'Unknown — check SSA',
    notes: [
      'This tool does not compute benefits from work history.',
      'For accurate amounts, check your SSA statement at ssa.gov.',
    ],
  };
}

export function runAllScreeners(formData) {
  const { people, household } = formData;
  return [
    screenSSNote(people),
    screenSSI(people),
    screenSNAP(people, household.housingCost, household.medicalCost),
    screenMSP(people),
    screenTXMedicaid(people),
    screenHarrisHealth(people, household.livesInHarrisCounty),
    screenPropertyTax(people, household.ownsHome, household.homesteadPrimary),
    screenMETRO(people, household.livesInMetroArea),
  ];
}
