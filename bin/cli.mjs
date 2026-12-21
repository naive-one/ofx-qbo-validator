#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { validateOfx } from '../src/validator.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const openIdx = args.indexOf('--opening');
const openingBalance = openIdx >= 0 ? args[openIdx + 1] : undefined;

if (!file) {
  console.error('Usage: ofx-qbo-validator <statement.ofx|qbo|qfx> [--opening 12450.00]');
  process.exit(2);
}

const ext = path.extname(file).replace(/^\./, '').toLowerCase() || 'ofx';
const content = fs.readFileSync(file, 'utf8');
const result = validateOfx(content, { format: ext, openingBalance });
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
