import test from 'node:test';
import assert from 'node:assert/strict';
import { isAuthorized } from './access.ts';
test('only authenticated identities in the explicit allowlist can reach note', () => {
  assert.equal(isAuthorized('Owner', 'owner, other'), true);
  for (const login of [undefined, null, '', 'outsider', {login:'owner'}]) assert.equal(isAuthorized(login, 'owner'), false);
  assert.equal(isAuthorized('owner', ''), false);
});
