# Houston Senior Benefits Screener

A multi-step React web app to screen seniors in Houston / Harris County, Texas for potential benefit programs.

## Programs Screened
- SSI (Supplemental Security Income)
- SNAP / Food Benefits
- Medicare Savings Program (QMB / SLMB / QI)
- Texas Medicaid for Elderly / Long-Term Care
- Harris Health Financial Assistance
- Texas Over-65 Homestead Property Tax Exemptions
- Houston METRO Senior Fare Program
- Social Security Retirement (informational)

## Running Locally

```bash
npm install
npm start
```

## Deploy to Vercel

### Option 1: Vercel CLI
```bash
npm install -g vercel
vercel
```

### Option 2: Vercel GitHub Integration
1. Push this folder to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your repository
4. Vercel auto-detects Create React App — just click Deploy

## Tech Stack
- React 18 (Create React App)
- Pure CSS (no UI library)
- Lora + DM Sans fonts (Google Fonts)
- No backend required — all calculations run client-side

## Notes
- Reference values are from 2026 (Texas HHSC / SSA / USDA)
- This is a screening estimator, not a legal eligibility determination
- Always verify results with the relevant agency before applying
