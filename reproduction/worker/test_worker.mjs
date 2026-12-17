// Node's structured clone and worker transfers exercise the same data contract as a browser.
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import './sci-worker.js';

const dir = process.argv[2];
const tests = JSON.parse(readFileSync(join(dir, 'cases.json'), 'utf8'));
const prelude = [
  'const { parentPort } = require("node:worker_threads");',
  'globalThis.postMessage = (result, transfer) => parentPort.postMessage(result, transfer);',
  'parentPort.on("message", data => globalThis.onmessage({ data }));',
].join('\n');
const worker = new Worker(prelude + '\n' + globalThis.SCI_WORKER_SOURCE, { eval: true });

async function message(request) {
  const received = once(worker, 'message');
  worker.postMessage(request, request.rgba ? [request.rgba.buffer] : []);
  const [response] = await received;
  return response;
}

try {
  for (const bad of [{ model: 'wrong' }, { width: 0, height: 1, model: 'easy' }]) {
    const reply = await message(bad);
    assert.equal(typeof reply.error, 'string');
  }
  for (const { model, width, height, name } of tests) {
    const path = join(dir, name);
    const rgba = new Uint8ClampedArray(readFileSync(path + '.input'));
    const started = performance.now();
    const actual = await message({ width, height, model, rgba });
    const elapsed = performance.now() - started;
    assert.ok(!actual.error, actual.error);
    assert.equal(actual.width, width);
    assert.equal(actual.height, height);
    const stats = [];
    for (const field of ['rgba', 'light']) {
      const expected = readFileSync(path + '.' + field);
      const values = actual[field];
      assert.ok(values instanceof Uint8ClampedArray);
      assert.equal(values.length, expected.length);
      let error = 0, max = 0, changed = 0;
      for (let i = 0; i < expected.length; i++) {
        const diff = Math.abs(values[i] - expected[i]);
        if (i % 4 === 3) assert.equal(diff, 0, 'Alpha changed');
        if (diff) changed++;
        error += diff;
        max = Math.max(max, diff);
      }
      // Numeric comparisons are over RGB only, alpha checked separately.
      const mae = error / (width * height * 3);
      stats.push(field + ': n=' + changed + ', max=' + max + ', MAE=' + mae.toFixed(7));
      assert.ok(max <= 1 && (width * height < 100 || mae < 0.001), name + ' ' + stats);
    }
    console.log(name.padEnd(26), elapsed.toFixed(1).padStart(7) + ' ms', ...stats);
  }
} finally {
  await worker.terminate();
}
