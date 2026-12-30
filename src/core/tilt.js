// Steering from how far the phone is turned like a wheel. +1 = full left.
export function tiltSteer(beta, gamma, angle) {
  const r = Math.PI / 180, gx = Math.cos(beta * r) * Math.sin(gamma * r), gy = -Math.sin(beta * r);
  const right = { 0: gx, 90: -gy, 180: -gx, 270: gy }[(angle + 360) % 360] ?? -gy;
  const v = -right / Math.sin(25 * r);
  return Math.abs(v) < 0.08 ? 0 : Math.max(-1, Math.min(1, v));
}
