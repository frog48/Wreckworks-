/** let go of every brick of a car that `f` picks, and hand back what falls off, in connected lumps */
export function groupsOf(car, f) { let n = 0; for (const p of car.pieces) if (p.on && f(p)) { p.anchor = 0; n++; } return n ? car.components([]) : []; }
