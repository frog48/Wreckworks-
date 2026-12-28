// The drag strip: a quarter of a mile, two lanes, running north from beside the raceway's car park. Numbers shared by the picture, the timing and the server.
export const DW = { x: 384, z: 186, len: 402.336, half: 9, lane: 4.4, run: 236, name: 'Lakeview Dragway' };
/** the light beams a tire has to break: metres before the line at which each comes on, and at which it goes off again */
export const BEAM = { pre: [.62, -.06], stage: [.42, -.24] };
/** one amber every half second, green half a second after the last. All times in ms from the first amber */
export const TREE = { step: 500, green: 1500 };
export const MARKS = [['60 ft', 18.288], ['330 ft', 100.584], ['660 ft', 201.168], ['1000 ft', 304.8], ['1320 ft', 402.336]], TRAP = 20.1168;
/** where a place beside or on the strip is: d metres still to go to the start line (negative past it), lane -1 left or 1 right */
export const spot = (x, z) => ({ d: z - DW.z, off: x - DW.x, lane: x < DW.x ? -1 : 1 });
export const DRAG_BOX = { x0: DW.x - 66, z0: DW.z - DW.len - DW.run - 34, x1: DW.x + 62, z1: 268 };
/** the winner: a foul loses to a clean run; otherwise whoever crossed first, counted from the same green light */
export function winner(a, b) { if (!a || !b) return a || b; const bad = q => q.foul || q.dnf || q.crossed ? 1 : 0; if (bad(a) !== bad(b)) return bad(a) ? b : a; if (bad(a)) return null; return a.rt + a.et <= b.rt + b.et ? a : b; }
