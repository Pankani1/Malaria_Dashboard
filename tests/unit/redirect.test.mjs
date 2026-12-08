import test from 'node:test';
import assert from 'node:assert/strict';
import { safeNext } from '../../lib/auth/redirect.mjs';

test('keeps same-site paths', () => {
  assert.equal(safeNext('/cases'), '/cases');
});

test('rejects anything that could leave the site', () => {
  for (const bad of ['https://evil.test', '//evil.test', '/\\evil.test', '/\t/evil.test', 'cases', '', null, undefined]) {
    assert.equal(safeNext(bad), '/admin', String(bad));
  }
});
