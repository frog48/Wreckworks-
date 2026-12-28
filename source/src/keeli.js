// Ready-made builds for the second administrator. They are ordinary saved builds: she can change, delete or save over them.
const FX = { catfx: 'admall', catsnd: 'admpurr' }, CABIN = { catin: 'admplush', trim: 'pink', wheelin: 'dishwhite', harness: 'white', gaugecol: 'pink' };
export const KEELI = {
  regera: ['Pink Panthera', { paint: 'petal', finish: 'pearl', roof: 'body', rimfin: 'rosegold', wheel: 'tri', calcol: 'pink', tint: 'dark', catface: 'admeyes', catart: 'admpaw', ...CABIN, ...FX }],
  c5: ['Strawberry Kitty', { paint: 'blush', finish: 'gloss', stripe: 'white', roof: 'body', rimfin: 'white', calcol: 'pink', catlook: 'admears', catface: 'admwhisk', catwheel: 'admpaw', skirts: 'sport', splitter: 'thin', spoiler: 'duck', ...CABIN, ...FX }],
  tahoe: ['Mama Cat', { paint: 'rose', finish: 'satin', roof: 'body', rimfin: 'black', armor: 'max', turret: 'mini', armfin: 'pink', lbar: 'roof', susp: 'lift4', wall: 't35', tire: 'mt', tint: 'limo', engine: 'admv8', catlook: 'admears', catart: 'admclaw', catface: 'admwhisk', ...CABIN, ...FX }],
  silverado: ['Big Meow', { paint: 'hotpink', finish: 'gloss', roof: 'body', rimfin: 'black', bedacc: 'cap', susp: 'lift10', wall: 's44', fcut: 'cut2', tire: 'deep', width: 'm18', rimw: 'hd12', wheel: 'bead32', wsize: '17', flaps: 'mud', lbar: 'roof', catlook: 'admboth', catart: 'admpaw', catface: 'admface', ...CABIN, ...FX }],
  m1abrams: ['Cat Tank', { paint: 'pink', finish: 'satin', camo: 'pink', firefx: 'pink', mgfx: 'pink', catlook: 'admears', catface: 'admwhisk', catart: 'admpaw', ...FX }],
  f16: ['Sky Kitty', { paint: 'petal', camo: 'pink', finish: 'gloss', marks: 'none', radome: 'white', flame: 'pink', gunfx: 'pink', secfx: 'pink', vapor: 'pink', tips: 'smoke', belly: 'smoke', lampx: 'strips', lampc: 'pink', catface: 'admwhisk', catart: 'admnose', ...FX }],
  cessna: ['Cloud Cat', { paint: 'pastel', paint2: 'white', paint3: 'petal', scheme: 'stripe', finish: 'gloss', vapor: 'pink', lampx: 'glow', lampc: 'pink', catart: 'admnap', catface: 'admwhisk', ...FX }],
  crf450r: ['Alley Cat', { paint: 'hotpink', finish: 'gloss', graphics: 'black', rimfin: 'pink', catlook: 'admears', catart: 'admclaw', ...FX }],
};
/** put each build in her garage once, and on the vehicle if that one is still stock */
export function stock(store, CARS, same) { for (const [id, [name, set]] of Object.entries(KEELI)) { const C = CARS[id], q = store.cars[id]; if (!C || !q) continue; const cfg = C.settle(C.clean({ ...C.STOCK, ...set, off: [] })); if (!q.builds.some(b => b.name === name)) q.builds = [{ name, cfg }, ...q.builds]; if (C.same(q.cfg, C.STOCK)) q.cfg = C.clean(cfg); } store.car = 'regera'; store.gift = 1; void same; }
