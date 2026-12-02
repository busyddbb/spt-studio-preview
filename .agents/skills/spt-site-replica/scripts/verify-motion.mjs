import fs from 'node:fs';
import assert from 'node:assert/strict';

const files = process.argv.slice(2);
assert.equal(files.length, 3, '需要合约、参考数据和候选数据');
const [contract, reference, candidate] = files.map(file => JSON.parse(fs.readFileSync(file, 'utf8')));
const at = (root, path) => path.split('.').reduce((value, key) => value?.[key], root);
assert.ok(contract.checks?.length, '合约为空');
const results = contract.checks.map(({ path, field, tolerance = 0 }) => {
  assert.ok(Number.isFinite(tolerance) && tolerance >= 0);
  function samples(root) {
    const value = at(root, path);
    return (Array.isArray(value) ? value : [value]).map(v => field ? v?.[field] : v);
  }
  const expected = samples(reference);
  const actual = samples(candidate);
  const pass = expected.length > 0 && expected.length === actual.length && expected.every((v, i) =>
    typeof v === 'number' ? Number.isFinite(v) && Number.isFinite(actual[i]) && Math.abs(v - actual[i]) <= tolerance :
    (typeof v === 'string' || typeof v === 'boolean') && v === actual[i]);
  return { path, field, tolerance, expected, actual, pass };
});
console.log(JSON.stringify(results, null, 2));
if (results.some(item => !item.pass)) process.exitCode = 1;
