import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { validateOfx } from '../src/validator.mjs';

const fixturesDir = path.resolve(import.meta.dirname, '../fixtures');

test('passes reconciled QBO fixture with escaped &amp;, INTU.BID=3000, and $0.00 diff', () => {
  const content = fs.readFileSync(path.join(fixturesDir, 'valid-reconciled.qbo'), 'utf8');
  const res = validateOfx(content, { format: 'qbo', openingBalance: '12450.00' });
  assert.equal(res.ok, true);
  assert.equal(res.errors.length, 0);
  assert.equal(res.summary.reconciliationDiff, '0.00');
  assert.equal(res.summary.intuBid, '3000');
});

test('catches missing INTU.BID, unescaped &, duplicate FITID, and LEDGERBAL=0 mismatch', () => {
  const content = fs.readFileSync(path.join(fixturesDir, 'broken-ol221.qbo'), 'utf8');
  const res = validateOfx(content, { format: 'qbo', openingBalance: '12450.00' });
  assert.equal(res.ok, false);
  const codes = new Set(res.errors.map((e) => e.code));
  assert.ok(codes.has('MISSING_INTU_BID'));
  assert.ok(codes.has('UNESCAPED_ENTITY'));
  assert.ok(codes.has('DUPLICATE_FITID'));
  assert.ok(codes.has('RECONCILIATION_MISMATCH'));
});
