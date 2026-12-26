#!/usr/bin/env node
import readline from 'node:readline';
import { validateOfx } from './src/validator.mjs';

const SERVER_INFO = { name: 'ofx-qbo-validator', version: '1.1.0' };

const TOOLS = [
  {
    name: 'validate_ofx_qbo',
    description:
      'Validate OFX 1.02, QuickBooks Web Connect (.qbo), or Quicken (.qfx) bank statement text for OL-221/OL-222 unescaped entities, missing INTU.BID, duplicate FITIDs, and exact integer-cent Opening + Net Transactions = Closing LEDGERBAL reconciliation.',
    inputSchema: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'Raw OFX, QBO, or QFX file text content' },
        format: {
          type: 'string',
          enum: ['ofx', 'qbo', 'qfx'],
          description: 'Target accounting format (default: ofx)',
        },
        openingBalance: {
          type: 'string',
          description: 'Optional printed statement opening balance (e.g. "12450.00") to verify $0.00 reconciliation',
        },
      },
      required: ['content'],
    },
  },
];

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
  } else if (method === 'notifications/initialized') {
    return;
  } else if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
  } else if (method === 'tools/call') {
    if (params?.name === 'validate_ofx_qbo') {
      try {
        const res = validateOfx(params.arguments?.content ?? '', {
          format: params.arguments?.format ?? 'ofx',
          openingBalance: params.arguments?.openingBalance,
        });
        send({
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] },
        });
      } catch (err) {
        send({
          jsonrpc: '2.0',
          id,
          result: { isError: true, content: [{ type: 'text', text: String(err?.message ?? err) }] },
        });
      }
    } else {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${params?.name}` } });
    }
  } else if (id !== undefined) {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  }
});
