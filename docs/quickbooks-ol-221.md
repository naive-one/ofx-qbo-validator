# Fixing QuickBooks OL-221, Missing INTU.BID, and Duplicate FITIDs

Most QuickBooks Web Connect `.qbo` import failures come from three structural issues in the generated SGML/XML header or transaction list.

## 1. Unescaped Ampersands (`OL-221` / `OL-222`)

Raw `&` characters inside payee names such as `SMITH & SONS` break QuickBooks' OFX 1.02 parser. Encode `&` as `&amp;` and keep `<NAME>` within 32 characters for Desktop compatibility.

## 2. Missing `<INTU.BID>` Header

QuickBooks requires a numeric `<INTU.BID>` tag inside `<SIGNONMSGSRSV1><SONRS>`. `<INTU.BID>3000` is widely accepted across QuickBooks Online and QuickBooks Desktop without requiring a live bank feed.

## 3. Duplicate `<FITID>` Values

QuickBooks and Xero deduplicate imported entries by `<FITID>`. Derive each `<FITID>` deterministically from `(date, amount_in_cents, normalized_payee, daily_occurrence_index)` so same-day charges are never dropped while overlapping statement uploads remain idempotent.

To generate compliant `.qbo` files directly from CSV or PDF without hand-editing XML, see [CleanOFX](https://cleanofx.com/) or the free local [CSV to QBO Converter](https://cleanofx.com/csv-to-qbo).
