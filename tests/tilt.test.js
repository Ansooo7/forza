import test from 'node:test';
import assert from 'node:assert';
import { tiltSteer } from '../src/core/tilt.js';
test('turning the phone clockwise steers right in both landscape directions', () => {
  assert(tiltSteer(20, -45, 90) < -0.5); assert(tiltSteer(-20, 45, 270) < -0.5);
  assert(tiltSteer(-20, -45, 90) > 0.5); assert.strictEqual(tiltSteer(0, -45, 90), 0);
});
