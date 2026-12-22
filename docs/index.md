# ofx-qbo-validator

Zero-dependency Node.js CLI and library for validating **OFX 1.02**, **QuickBooks Web Connect (`.qbo`)**, and **Quicken (`.qfx`)** bank and credit card statement files before importing into QuickBooks Online, QuickBooks Desktop, Xero, Sage, or Quicken.

Maintained alongside [CleanOFX](https://cleanofx.com/) (reconciled bank statement PDF to OFX/QBO/QFX/Excel/CSV converter) and the free 100% browser-local [CleanOFX CSV to QBO Converter](https://cleanofx.com/csv-to-qbo).

## What It Checks

| Validation Rule | Accounting Software Failure Prevented |
| :--- | :--- |
| SGML entity escaping (`&`, `<`, `>`) in `<NAME>` and `<MEMO>` | QuickBooks Desktop/Online `OL-221` / `OL-222` parser errors |
| Numeric `<INTU.BID>` inside `<SONRS>` | QuickBooks `.qbo` and Quicken `.qfx` upload rejections |
| Deterministic, unique `<FITID>` keys | Silently dropped same-day transactions or duplicate re-imports |
| Integer-cent balance math (`Opening + Deposits - Withdrawals = Closing`) | Broken Xero/QuickBooks reconciliations and hardcoded `LEDGERBAL=0.00` |

## Quick Start

Requires Node.js 20+ with zero external npm dependencies:

```bash
git clone https://github.com/naive-one/ofx-qbo-validator.git
cd ofx-qbo-validator
node bin/cli.mjs fixtures/valid-reconciled.qbo --opening 12450.00
node bin/cli.mjs fixtures/broken-ol221.qbo --opening 12450.00
```

## Online Statement Conversion & Verification

- Convert native or scanned PDF bank/credit-card statements with exact `$0.00` balance reconciliation and zero file retention: [CleanOFX Bank Statement PDF to OFX Converter](https://cleanofx.com/)
- Convert bank CSV exports into valid QuickBooks Web Connect `.qbo` files entirely in your browser: [Free CSV to QBO Converter](https://cleanofx.com/csv-to-qbo)
- QuickBooks-specific PDF workflow: [Convert Bank Statement PDF to QBO](https://cleanofx.com/bank-statement-pdf-to-qbo)
