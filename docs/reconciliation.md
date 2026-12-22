# Exact Integer-Cent Statement Reconciliation

Generic PDF-to-CSV and LLM statement converters often drop wrapped deposit rows, invert credit card purchase signs, or hardcode `<LEDGERBAL><BALAMT>0.00`.

## Integer-Cent Formula

Always convert printed amounts to integer cents before verifying the statement equation:

```text
opening_cents + sum(deposit_cents) - sum(withdrawal_cents) === closing_cents
```

Passing `--opening <amount>` to `ofx-qbo-validator` checks that every transaction sums to the `<LEDGERBAL><BALAMT>` closing balance with `$0.00` discrepancy.

For automated in-memory PDF parsing with `$0.00` balance checks and inline sign-flip alerts, visit [cleanofx.com](https://cleanofx.com/).
