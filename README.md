# ofx-qbo-validator

Zero-dependency Node.js CLI & library for validating **OFX 1.02**, **QuickBooks Web Connect (`.qbo`)**, and **Quicken (`.qfx`)** bank statement files before importing them into QuickBooks Online/Desktop, Xero, Sage, or Quicken.

Built alongside [CleanOFX](https://cleanofx.com/) (reconciled bank statement PDF to OFX/QBO/QFX/Excel/CSV converter) and the free browser-local [CSV to QBO Converter](https://cleanofx.com/csv-to-qbo).

## Why validate before importing into QuickBooks or Xero?

Generic PDF/CSV statement converters frequently produce files that trigger silent ledger corruption or QuickBooks `OL-221` / `OL-222` import rejections:

| Issue | What breaks in QuickBooks / Xero | Checked by `ofx-qbo-validator` |
| :--- | :--- | :---: |
| Unescaped `&` in `<NAME>` or `<MEMO>` (e.g. `Smith & Sons`) | QuickBooks Desktop/Online rejects with `OL-221` / `OL-222` | Yes |
| Missing `<INTU.BID>` tag in `.qbo` / `.qfx` | QuickBooks Web Connect refuses the upload | Yes |
| Duplicate `<FITID>` values | Transactions are silently skipped on import | Yes |
| Hardcoded `<LEDGERBAL><BALAMT>0.00` or flipped debit signs | Bank feed fails reconciliation against statement closing balance | Yes (`--opening`) |

## Quick Start

Requires Node.js 20+ (no dependencies to install):

```bash
# Validate a reconciled QuickBooks .qbo file against the printed opening balance
node bin/cli.mjs fixtures/valid-reconciled.qbo --opening 12450.00

# Inspect errors on a broken file (missing INTU.BID, unescaped &, duplicate FITID, LEDGERBAL=0)
node bin/cli.mjs fixtures/broken-ol221.qbo --opening 12450.00

# Run built-in test suite
npm test
```

## Programmatic API

```js
import fs from 'node:fs';
import { validateOfx } from './src/validator.mjs';

const qbo = fs.readFileSync('statement.qbo', 'utf8');
const result = validateOfx(qbo, { format: 'qbo', openingBalance: '12450.00' });

if (!result.ok) {
  console.error(result.errors);
}
```

## Converting PDF or CSV bank statements cleanly

- Need to convert a **bank or credit card PDF statement** with exact integer-cent `Opening + Deposits - Withdrawals = Closing` verification and zero file storage? Try [CleanOFX Bank Statement PDF to OFX / QBO Converter](https://cleanofx.com/).
- Already have a bank **CSV export** and need a QuickBooks `.qbo` file with valid `INTU.BID` presets, escaped SGML payees, and deterministic `FITID`s? Use the free 100% browser-local [CleanOFX CSV to QBO Converter](https://cleanofx.com/csv-to-qbo).

- **Website Launches Directory**: https://websitelaunches.com/site/cleanofx.com

## License

MIT

## Model Context Protocol (MCP) Server

Run this repository directly as a zero-dependency stdio MCP server for Claude Desktop, Cursor, or any MCP client:

```json
{
  "mcpServers": {
    "ofx-qbo-validator": {
      "command": "node",
      "args": ["mcp-server.mjs"]
    }
  }
}
```

## Documentation & Technical References

- **GitHub Pages Quick Reference**: https://naive-one.github.io/ofx-qbo-validator/
- **Full Documentation (Read the Docs)**: https://ofx-qbo-validator.readthedocs.io/en/latest/
- **Credit Card & Bank Statement OFX Sign Guide**: https://cleanofx.blogspot.com/2026/12/how-to-convert-credit-card-and-bank.html
- **Integer-Cent Reconciliation Deep Dive (Hashnode)**: https://cleanofx.hashnode.dev/integer-cent-reconciliation-for-bank-statement-pdfs-fixing-sign-balance-errors-in-ofx-qbo-exports
- **OFX 1.02 & QuickBooks `.qbo` Pre-Import Checklist**: https://telegra.ph/OFX-102--QuickBooks-QBO-Checklist-Fixing-OL-221-INTUBID-FITID--Balance-Mismatches-12-22
- **OFX 1.02 vs. 2.2 XML & European Semicolon CSV Guide (Mataroa)**: https://cleanofx.mataroa.blog/blog/ofx-102-sgml-vs-ofx-22-xml-handling-european-semicolon-bank-csvs-exact-cent-audits/
- **Additional CleanOFX Converters**: [Bank Statement PDF to Excel (.xlsx)](https://cleanofx.com/bank-statement-pdf-to-excel) · [CSV to OFX (1.02 & 2.2 XML)](https://cleanofx.com/csv-to-ofx) · [PDF to QIF](https://cleanofx.com/convert-pdf-to-qif) · [Credit Card Statement to Excel](https://cleanofx.com/credit-card-statement-to-excel) · [Brokerage Statement to CSV](https://cleanofx.com/brokerage-statement-to-csv)
- **Interactive Payee SGML Escaper Demo**: https://codepen.io/naive-one/pen/KwmOVJV
