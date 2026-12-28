// Where everything is on a motorcycle, worked out from the figures its maker publishes. Metres; x forward, y up, z to the right, the ground at 0,
// the middle of the wheelbase at 0, standing on its wheels with a rider on.
const D = Math.PI / 180;
export function frameOf(S) {
  const r = S.rake * D, c = Math.cos(r), s = Math.sin(r), xF = S.wb / 2, xR = -S.wb / 2, a = [-s, c], e = [c, s], x0 = xF + S.trail;      // a: up along the steering axis; e: forward, square to it
  const along = t => [x0 + a[0] * t, a[1] * t], at = (t, f = 0) => [x0 + a[0] * t + e[0] * f, a[1] * t + e[1] * f];
  const axT = (0 - x0 + xF) * a[0] + S.Rf * a[1], axF = (xF - x0) * e[0] + S.Rf * e[1];       // the front axle, measured along and square to the axis
  return { r, a, e, x0, xF, xR, along, at, axT, axF, clamp: S.offset / 1000, piv: S.piv, arm: Math.hypot(xR - S.piv[0], S.Rr - S.piv[1]), armA: Math.atan2(S.Rr - S.piv[1], xR - S.piv[0]) };
}
