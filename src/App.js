import React, { useState } from 'react';
import { runAllScreeners } from './screeners';
import './App.css';

// ─────────────────────────────────────────────
// Reusable form primitives
// ─────────────────────────────────────────────

function Field({ label, hint, error, children }) {
  return (
    <div className="field">
      <label className="field-label">{label}</label>
      {hint && <span className="field-hint">{hint}</span>}
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

function TextInput({ value, onChange, prefix, placeholder, type = 'text', ...rest }) {
  return (
    <div className={`input-wrap${prefix ? ' input-wrap--prefix' : ''}`}>
      {prefix && <span className="input-prefix">{prefix}</span>}
      <input
        className="input"
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        {...rest}
      />
    </div>
  );
}

function Select({ value, onChange, options }) {
  return (
    <select className="input select" value={value} onChange={e => onChange(e.target.value)}>
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function Toggle({ value, onChange, label }) {
  return (
    <button
      type="button"
      className={`toggle${value ? ' toggle--on' : ''}`}
      onClick={() => onChange(!value)}
      aria-pressed={value}
    >
      <span className="toggle-knob" />
      <span className="toggle-label">{label || (value ? 'Yes' : 'No')}</span>
    </button>
  );
}

function YesNo({ value, onChange }) {
  return (
    <div className="yesno">
      <button
        type="button"
        className={`yesno-btn${value === true ? ' yesno-btn--active' : ''}`}
        onClick={() => onChange(true)}
      >Yes</button>
      <button
        type="button"
        className={`yesno-btn${value === false ? ' yesno-btn--active' : ''}`}
        onClick={() => onChange(false)}
      >No</button>
    </div>
  );
}

// ─────────────────────────────────────────────
// Step indicators
// ─────────────────────────────────────────────

const STEPS = ['Household', 'Person 1', 'Person 2', 'Results'];

function StepBar({ current, numPeople }) {
  const steps = numPeople === 2 ? STEPS : STEPS.filter(s => s !== 'Person 2');
  return (
    <div className="stepbar">
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <div className={`step-item ${i < current ? 'step-done' : ''} ${i === current ? 'step-active' : ''}`}>
            <div className="step-dot">{i < current ? '✓' : i + 1}</div>
            <span className="step-name">{s}</span>
          </div>
          {i < steps.length - 1 && <div className={`step-line ${i < current ? 'step-line--done' : ''}`} />}
        </React.Fragment>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// Step 0: Household info
// ─────────────────────────────────────────────

const defaultHousehold = {
  numPeople: 1,
  livesInHarrisCounty: null,
  livesInMetroArea: null,
  ownsHome: null,
  homesteadPrimary: null,
  housingCost: '',
  medicalCost: '',
};

function HouseholdStep({ data, onChange, onNext }) {
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (data.livesInHarrisCounty === null) e.livesInHarrisCounty = 'Required';
    if (data.livesInMetroArea === null) e.livesInMetroArea = 'Required';
    if (data.ownsHome === null) e.ownsHome = 'Required';
    if (data.ownsHome && data.homesteadPrimary === null) e.homesteadPrimary = 'Required';
    if (data.housingCost === '') e.housingCost = 'Required';
    if (data.medicalCost === '') e.medicalCost = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => { if (validate()) onNext(); };

  return (
    <div className="step-content">
      <h2 className="step-title">Household Information</h2>
      <p className="step-sub">Tell us about where and how you live.</p>

      <Field label="Number of people being screened">
        <div className="pill-group">
          {[1, 2].map(n => (
            <button
              key={n}
              type="button"
              className={`pill${data.numPeople === n ? ' pill--active' : ''}`}
              onClick={() => onChange({ ...data, numPeople: n })}
            >{n} {n === 1 ? 'person' : 'people'}</button>
          ))}
        </div>
      </Field>

      <Field label="Do they live in Harris County?" error={errors.livesInHarrisCounty}>
        <YesNo value={data.livesInHarrisCounty} onChange={v => onChange({ ...data, livesInHarrisCounty: v })} />
      </Field>

      <Field label="Do they live in the Houston METRO service area?" error={errors.livesInMetroArea}>
        <YesNo value={data.livesInMetroArea} onChange={v => onChange({ ...data, livesInMetroArea: v })} />
      </Field>

      <Field label="Do they own their home?" error={errors.ownsHome}>
        <YesNo value={data.ownsHome} onChange={v => onChange({ ...data, ownsHome: v, homesteadPrimary: v ? data.homesteadPrimary : null })} />
      </Field>

      {data.ownsHome && (
        <Field label="Is it their primary residence / homestead?" error={errors.homesteadPrimary}>
          <YesNo value={data.homesteadPrimary} onChange={v => onChange({ ...data, homesteadPrimary: v })} />
        </Field>
      )}

      <div className="field-row">
        <Field label="Monthly housing cost" hint="Rent, mortgage, taxes, insurance" error={errors.housingCost}>
          <TextInput
            prefix="$"
            type="number"
            value={data.housingCost}
            onChange={v => onChange({ ...data, housingCost: v })}
            placeholder="0"
          />
        </Field>
        <Field label="Monthly out-of-pocket medical costs" hint="Prescriptions, copays, etc." error={errors.medicalCost}>
          <TextInput
            prefix="$"
            type="number"
            value={data.medicalCost}
            onChange={v => onChange({ ...data, medicalCost: v })}
            placeholder="0"
          />
        </Field>
      </div>

      <div className="btn-row">
        <button className="btn btn--primary" type="button" onClick={handleNext}>
          Continue →
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Step 1/2: Person info
// ─────────────────────────────────────────────

const defaultPerson = (label) => ({
  name: label,
  age: '',
  citizenStatus: 'citizen',
  monthlyIncome: '',
  assets: '',
  hasMedicare: null,
  hasDisability: null,
  getSsRetirement: null,
  ssAmount: '',
});

const CITIZEN_OPTIONS = [
  { value: 'citizen', label: 'U.S. Citizen' },
  { value: 'lpr_5plus', label: 'Lawful Permanent Resident (5+ years)' },
  { value: 'lpr_under5', label: 'Lawful Permanent Resident (<5 years)' },
  { value: 'other', label: 'Other / Unsure' },
];

function PersonStep({ person, onChange, onNext, onBack, label }) {
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!person.age || isNaN(Number(person.age)) || Number(person.age) < 0) e.age = 'Enter a valid age';
    if (person.monthlyIncome === '' || isNaN(Number(person.monthlyIncome))) e.monthlyIncome = 'Required';
    if (person.assets === '' || isNaN(Number(person.assets))) e.assets = 'Required';
    if (person.hasMedicare === null) e.hasMedicare = 'Required';
    if (person.hasDisability === null) e.hasDisability = 'Required';
    if (person.getSsRetirement === null) e.getSsRetirement = 'Required';
    if (person.getSsRetirement && (person.ssAmount === '' || isNaN(Number(person.ssAmount)))) e.ssAmount = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => { if (validate()) onNext(); };

  return (
    <div className="step-content">
      <h2 className="step-title">{label}</h2>
      <p className="step-sub">Enter details for this individual.</p>

      <Field label="Full name (optional)">
        <TextInput
          value={person.name}
          onChange={v => onChange({ ...person, name: v })}
          placeholder="e.g. Maria Gonzalez"
        />
      </Field>

      <div className="field-row">
        <Field label="Age" error={errors.age}>
          <TextInput
            type="number"
            value={person.age}
            onChange={v => onChange({ ...person, age: v })}
            placeholder="e.g. 72"
          />
        </Field>
        <Field label="Citizenship / Immigration Status">
          <Select
            value={person.citizenStatus}
            onChange={v => onChange({ ...person, citizenStatus: v })}
            options={CITIZEN_OPTIONS}
          />
        </Field>
      </div>

      <div className="field-row">
        <Field label="Total monthly income" hint="Social Security, pension, retirement, etc." error={errors.monthlyIncome}>
          <TextInput
            prefix="$"
            type="number"
            value={person.monthlyIncome}
            onChange={v => onChange({ ...person, monthlyIncome: v })}
            placeholder="0"
          />
        </Field>
        <Field label="Countable assets" hint="Cash, savings, investments — excluding home & 1 car" error={errors.assets}>
          <TextInput
            prefix="$"
            type="number"
            value={person.assets}
            onChange={v => onChange({ ...person, assets: v })}
            placeholder="0"
          />
        </Field>
      </div>

      <div className="field-row">
        <Field label="Has Medicare?" error={errors.hasMedicare}>
          <YesNo value={person.hasMedicare} onChange={v => onChange({ ...person, hasMedicare: v })} />
        </Field>
        <Field label="Has a recognized disability?" error={errors.hasDisability}>
          <YesNo value={person.hasDisability} onChange={v => onChange({ ...person, hasDisability: v })} />
        </Field>
      </div>

      <Field label="Receiving Social Security retirement?" error={errors.getSsRetirement}>
        <YesNo value={person.getSsRetirement} onChange={v => onChange({ ...person, getSsRetirement: v, ssAmount: v ? person.ssAmount : '' })} />
      </Field>

      {person.getSsRetirement && (
        <Field label="Monthly Social Security amount" error={errors.ssAmount}>
          <TextInput
            prefix="$"
            type="number"
            value={person.ssAmount}
            onChange={v => onChange({ ...person, ssAmount: v })}
            placeholder="0"
          />
        </Field>
      )}

      <div className="btn-row">
        <button className="btn btn--ghost" type="button" onClick={onBack}>← Back</button>
        <button className="btn btn--primary" type="button" onClick={handleNext}>Continue →</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Results step
// ─────────────────────────────────────────────

const CATEGORY_COLORS = {
  'Income Support': '#4a7c59',
  'Food Assistance': '#7c6a23',
  'Medicare Help': '#2a5f8c',
  'Healthcare': '#6b3a7c',
  'Local Healthcare': '#7c3a4a',
  'Tax Relief': '#3a6a7c',
  'Transportation': '#5a3a7c',
};

function ResultCard({ result, index }) {
  const [open, setOpen] = useState(false);
  const color = CATEGORY_COLORS[result.category] || '#555';

  return (
    <div
      className={`result-card ${result.likely ? 'result-card--yes' : 'result-card--no'}`}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className="result-header" onClick={() => setOpen(!open)}>
        <div className="result-icon">{result.icon}</div>
        <div className="result-main">
          <div className="result-name">{result.program}</div>
          <div className="result-badge-row">
            <span className="result-cat" style={{ background: color + '22', color }}>{result.category}</span>
            <span className={`result-status ${result.likely ? 'result-status--yes' : 'result-status--no'}`}>
              {result.likely ? '✓ Likely eligible' : '✗ May not qualify'}
            </span>
          </div>
          {result.estimatedMonthly && (
            <div className="result-value">{result.estimatedMonthly}</div>
          )}
        </div>
        <button className="result-toggle" aria-label="Toggle notes">{open ? '▲' : '▼'}</button>
      </div>
      {open && (
        <div className="result-notes">
          {result.notes.map((n, i) => <p key={i} className="result-note">{n}</p>)}
        </div>
      )}
    </div>
  );
}

function ResultsStep({ formData, onRestart }) {
  const parsedPeople = formData.people.map(p => ({
    ...p,
    age: Number(p.age) || 0,
    monthlyIncome: Number(p.monthlyIncome) || 0,
    assets: Number(p.assets) || 0,
    ssAmount: Number(p.ssAmount) || 0,
  }));

  const parsedHousehold = {
    ...formData.household,
    housingCost: Number(formData.household.housingCost) || 0,
    medicalCost: Number(formData.household.medicalCost) || 0,
  };

  const results = runAllScreeners({ people: parsedPeople, household: parsedHousehold });
  const likelyCount = results.filter(r => r.likely).length;

  return (
    <div className="step-content results-step">
      <div className="results-hero">
        <div className="results-score">
          <span className="results-score-num">{likelyCount}</span>
          <span className="results-score-label">potential programs found</span>
        </div>
        <h2 className="step-title">Your Screening Results</h2>
        <p className="step-sub">
          These are rough estimates only — verify with the relevant agency before applying.
          Click any card to see details.
        </p>
      </div>

      <div className="results-list">
        {results.map((r, i) => <ResultCard key={r.id} result={r} index={i} />)}
      </div>

      <div className="next-steps">
        <h3 className="next-steps-title">📋 Suggested Next Steps</h3>
        <ol className="next-steps-list">
          <li>Verify any likely match directly with the agency before applying.</li>
          <li>Gather: IDs, proof of age, proof of income, bank statements, Medicare card, and proof of address.</li>
          <li>Contact the <strong>Houston-Galveston Area Agency on Aging</strong> for benefits navigation assistance.</li>
          <li>For Harris Health Gold Card, visit a Harris Health Financial Screening Center.</li>
          <li>For SNAP and Medicaid, apply at <strong>YourTexasBenefits.com</strong>.</li>
        </ol>
      </div>

      <div className="disclaimer-box">
        <strong>⚠️ Disclaimer:</strong> This tool provides rough estimates using 2026 reference values. 
        It is not a legal eligibility determination. Immigration rules, special deductions, and 
        program-specific rules may change your actual eligibility. Always verify with official agencies.
      </div>

      <div className="btn-row btn-row--center">
        <button className="btn btn--ghost" type="button" onClick={onRestart}>↺ Start Over</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main App
// ─────────────────────────────────────────────

export default function App() {
  const [step, setStep] = useState(0);
  const [household, setHousehold] = useState(defaultHousehold);
  const [people, setPeople] = useState([defaultPerson('Parent 1'), defaultPerson('Parent 2')]);

  const numPeople = household.numPeople;
  const totalSteps = numPeople === 2 ? 4 : 3;

  const updatePerson = (i, data) => {
    const next = [...people];
    next[i] = data;
    setPeople(next);
  };

  const restart = () => {
    setStep(0);
    setHousehold(defaultHousehold);
    setPeople([defaultPerson('Parent 1'), defaultPerson('Parent 2')]);
  };

  const stepIndex = numPeople === 2
    ? ['household', 'person0', 'person1', 'results']
    : ['household', 'person0', 'results'];

  const currentStepId = stepIndex[step];

  return (
    <div className="app">
      <div className="app-bg" />

      <header className="app-header">
        <div className="app-header-inner">
          <div className="logo">
            <span className="logo-icon">🌟</span>
            <div>
              <div className="logo-title">Senior Benefits Screener</div>
              <div className="logo-sub">Houston &amp; Harris County, Texas</div>
            </div>
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="card">
          {currentStepId !== 'results' && (
            <StepBar current={step} numPeople={numPeople} />
          )}

          {currentStepId === 'household' && (
            <HouseholdStep
              data={household}
              onChange={setHousehold}
              onNext={() => setStep(1)}
            />
          )}

          {currentStepId === 'person0' && (
            <PersonStep
              label={numPeople === 1 ? 'About You' : 'Person 1'}
              person={people[0]}
              onChange={d => updatePerson(0, d)}
              onBack={() => setStep(0)}
              onNext={() => setStep(2)}
            />
          )}

          {currentStepId === 'person1' && (
            <PersonStep
              label="Person 2"
              person={people[1]}
              onChange={d => updatePerson(1, d)}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          )}

          {currentStepId === 'results' && (
            <ResultsStep
              formData={{
                household,
                people: people.slice(0, numPeople),
              }}
              onRestart={restart}
            />
          )}
        </div>
      </main>

      <footer className="app-footer">
        <p>For informational purposes only. Not a legal determination of benefit eligibility.</p>
        <p>2026 Reference Values · Houston-Galveston Area · <a href="https://www.hhs.texas.gov" target="_blank" rel="noreferrer">Texas HHS</a></p>
      </footer>
    </div>
  );
}
