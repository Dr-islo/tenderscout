# TenderScout

**Win the public tenders you actually qualify for.** A tender radar and bid assistant for Pakistani SMEs bidding on PPRA / EPADS tenders. Built for Air Webathon '26.

Live: https://dr-islo.github.io/tenderscout/

- **Customer:** small and mid-size contractors and suppliers bidding on federal and provincial tenders (28,000+ firms are registered on PPRA's e-procurement system).
- **Pain:** tenders are scattered across EPADS, provincial PPRAs and newspapers; each is a long PDF, and one missing or expired document gets a bid rejected.
- **Why pay:** replaces a part-time tender clerk and prevents rejected bids.
- **Why better:** listing sites only list. TenderScout matches, reads the tender, checks eligibility against your vault and prepares the EPADS upload.

## Features
- Sign-in and company profile
- Document vault (CNIC, NTN, GST/STRN, PEC, SECP, tax returns, bank statements, experience letters) with expiry alerts
- Tender radar with a 0-100 match score and plain-language reasons
- Tender reader: drop a PDF or paste text; extracts deadline, bid security, turnover, procurement method and required documents
- Automatic eligibility checklist and downloadable bid pack
- Bid pipeline board (Found, Preparing, Submitted, Won, Lost) with drag and drop
- Dashboard with deadlines, win rate and vault health
- Upload to EPADS: writes a job; a local Playwright agent (agent/epads_agent.py) attaches to your own logged-in Chrome, fills the upload slots and never submits. EPADS passwords are never stored. The demo runs against /epads-sandbox.
- Swappable ingestion adapter (TenderSource) with MockPpraSource, since PPRA has no public API

Keyboard: 1-5 switch views, Cmd/Ctrl+K search.

## Run
    npm install
    npm run dev

## Architecture
Next.js (App Router, static export) deployed to GitHub Pages by .github/workflows/pages.yml. src/lib/data.ts holds the adapter, matcher and rule extractor; src/lib/read.ts does in-browser PDF reading; agent/ is the Python Playwright assistant over CDP.
