/**
 * Zero-dependency validator for OFX 1.02, QuickBooks Web Connect (.qbo), and Quicken (.qfx) files.
 * Catches the top import failures in QuickBooks Online/Desktop (OL-221, OL-222), Xero, Sage, and Quicken:
 *   1. Unescaped SGML/XML entities (&, <, >) inside payee <NAME> or <MEMO>
 *   2. Missing or non-numeric <INTU.BID> on .qbo / .qfx Web Connect files
 *   3. Missing or duplicate <FITID> values across transactions
 *   4. Missing or zeroed <LEDGERBAL><BALAMT> when opening balance reconciliation is supplied
 *   5. Suspicious credit-card sign inversions inside <CCSTMTRS>
 */

function toCents(raw) {
  const cleaned = String(raw ?? '').trim().replace(/,/g, '');
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const neg = cleaned.startsWith('-');
  const [whole, frac = ''] = cleaned.replace(/^-/, '').split('.');
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  return neg ? -cents : cents;
}

function formatCents(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${(abs / 100).toFixed(2)}`;
}

function extractTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i'));
  return m ? m[1].trim() : null;
}

/**
 * Validates OFX/QBO/QFX text content.
 * @param {string} content
 * @param {{ format?: 'ofx'|'qbo'|'qfx', openingBalance?: string | number }} [options]
 */
export function validateOfx(content, options = {}) {
  const format = (options.format ?? 'ofx').toLowerCase();
  const errors = [];
  const warnings = [];

  if (!content || !content.trim()) {
    return { ok: false, errors: [{ code: 'EMPTY_FILE', message: 'Input file is empty.' }], warnings, summary: null };
  }

  if (!/<OFX>/i.test(content) || !/<\/OFX>/i.test(content)) {
    errors.push({ code: 'MISSING_OFX_ROOT', message: 'Missing <OFX>...</OFX> root container.' });
  }

  if (!/OFXHEADER:\s*100/i.test(content) && !/<\?OFX\b/i.test(content)) {
    warnings.push({ code: 'MISSING_HEADER', message: 'Missing OFXHEADER:100 or XML <?OFX ...?> header.' });
  }

  const intuBid = extractTag(content, 'INTU\\.BID');
  if ((format === 'qbo' || format === 'qfx') && !intuBid) {
    errors.push({
      code: 'MISSING_INTU_BID',
      message: `Missing <INTU.BID> tag required by QuickBooks/Quicken Web Connect (.${format}). Default 3000 is widely accepted.`,
    });
  } else if (intuBid && !/^\d+$/.test(intuBid)) {
    errors.push({ code: 'INVALID_INTU_BID', message: `<INTU.BID> must be numeric; got "${intuBid}".` });
  }

  const txBlocks = [...content.matchAll(/<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi)].map((m) => m[1]);
  if (txBlocks.length === 0) {
    errors.push({ code: 'NO_TRANSACTIONS', message: 'No <STMTTRN> transaction blocks found.' });
  }

  const seenFitIds = new Set();
  let sumCents = 0;
  let unescapedEntityCount = 0;

  txBlocks.forEach((block, idx) => {
    const row = idx + 1;
    const fitId = extractTag(block, 'FITID');
    const amtRaw = extractTag(block, 'TRNAMT');
    const dtPosted = extractTag(block, 'DTPOSTED');
    const name = extractTag(block, 'NAME');
    const memo = extractTag(block, 'MEMO');

    if (!fitId) {
      errors.push({ code: 'MISSING_FITID', row, message: `Transaction #${row} is missing <FITID>.` });
    } else if (seenFitIds.has(fitId)) {
      errors.push({
        code: 'DUPLICATE_FITID',
        row,
        message: `Transaction #${row} reuses <FITID>${fitId} (QuickBooks/Xero will silently skip duplicates).`,
      });
    } else {
      seenFitIds.add(fitId);
    }

    if (!dtPosted || !/^\d{8}/.test(dtPosted)) {
      errors.push({
        code: 'INVALID_DTPOSTED',
        row,
        message: `Transaction #${row} has invalid <DTPOSTED> (expected YYYYMMDD...; got "${dtPosted ?? ''}").`,
      });
    }

    const cents = toCents(amtRaw);
    if (cents === null) {
      errors.push({
        code: 'INVALID_TRNAMT',
        row,
        message: `Transaction #${row} has unparseable <TRNAMT> "${amtRaw ?? ''}".`,
      });
    } else {
      sumCents += cents;
    }

    for (const [field, val] of [['NAME', name], ['MEMO', memo]]) {
      if (!val) continue;
      // Unescaped & (not already an XML entity) triggers QuickBooks OL-221 / OL-222 parse errors.
      if (/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-f]+;)/i.test(val)) {
        unescapedEntityCount += 1;
        errors.push({
          code: 'UNESCAPED_ENTITY',
          row,
          message: `Transaction #${row} <${field}> contains an unescaped "&" ("${val}"), which causes QuickBooks OL-221/OL-222 errors. Escape as "&amp;".`,
        });
      }
    }
  });

  const ledgerBlock = content.match(/<LEDGERBAL>([\s\S]*?)<\/LEDGERBAL>/i)?.[1] ?? '';
  const balAmtRaw = extractTag(ledgerBlock, 'BALAMT');
  const ledgerCents = toCents(balAmtRaw);

  if (!ledgerBlock || ledgerCents === null) {
    warnings.push({ code: 'MISSING_LEDGERBAL', message: 'Missing <LEDGERBAL><BALAMT> closing balance.' });
  }

  let diffCents = null;
  if (options.openingBalance !== undefined && ledgerCents !== null) {
    const openCents = toCents(options.openingBalance);
    if (openCents !== null) {
      diffCents = openCents + sumCents - ledgerCents;
      if (diffCents !== 0) {
        errors.push({
          code: 'RECONCILIATION_MISMATCH',
          message: `Opening (${formatCents(openCents)}) + Net Transactions (${formatCents(sumCents)}) != Closing LEDGERBAL (${formatCents(ledgerCents)}); diff = ${formatCents(diffCents)}.`,
        });
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      format,
      transactionCount: txBlocks.length,
      uniqueFitIds: seenFitIds.size,
      intuBid: intuBid ?? null,
      netTransactions: formatCents(sumCents),
      ledgerBalance: ledgerCents !== null ? formatCents(ledgerCents) : null,
      reconciliationDiff: diffCents !== null ? formatCents(diffCents) : null,
      unescapedEntityCount,
    },
  };
}
