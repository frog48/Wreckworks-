# Wreckworks: game notes
Read this first, then open only the files you need. Updated at the end of Phase 5 (2026-12-27).

## How to run
- Build: `sh /home/claude/w/b.sh` (esbuild bundles `src/main.js`, `bundle.py` makes one HTML file, then the server is built into `/home/claude/online`).
- Play locally: `node /home/claude/online/server.js` (PORT, DATA, FROG_KEY as environment variables).
- Server tests: `node server/test.mjs` (tests the BUILT server, so build first).
- Map checks without a browser: `node tools/roads.mjs` (solids standing in lanes), `node tools/see.mjs 0|1` (what is seen against what is solid).
- Phase 4 pictures and tests: `w/p4_shot.py` (HI, W0, CAR, PRE variables).
- Browser tests: `sh /tmp/go.sh`, then `python3 /home/claude/w/mpq.py 280 < file.pyq`; Phase 1 tests are `w/p1_*.pyq`, helper `w/soak.js`; Phase 2 `w/p2_*.pyq` (p2_done = four vehicles on one building, p2_soak = random destruction, tw1-tw3 = two players and a late joiner). Rules alone: `node tools/ruin.test.mjs`, `node tools/domino.test.mjs`.
- Map checks added in Phase 3: `tools/connect.mjs` (roads hang together, area), `tools/rails.mjs` (lines: spans, collisions, round trip), `tools/float.mjs` (pieces and signs with nothing under them), `tools/count.mjs` (size of the map).
- Map changed? Run `node tools/table.mjs` again (building table `net/citytab.js`).
- Publish: `sh w/ship.sh NAME "message"`, redeploy on Railway (latest commit), publish the page. Only when the owner says so.

## File map (game/src)
- `main.js` starts everything: physics step, impacts, input, camera, vehicle switching, `window.game` for tests.
- City: `cityplan.js` + `infra.js` + `streets.js` lay it out; `city.js` draws it, holds props and streams solids; `tidy.js` checks placement; `signals.js`, `boats.js`, `tours.js`.
- **South Side and Phase 3:** `southside.js` streets, block map (one letter per block) and curved towers; `upper.js` two-level river road; `railnet.js` Loop + South Side line (path, columns, stations, timetable, `Train`); `lakeshore.js` park, beach, pier, harbor; `drawplan.js` + `drawbridge.js` opening bridges at z 1140 and 1340; `details.js` drive-up garage, market hall, depot, church, back stairs, steam, carts; `chunks.js` near / simple-far versions and freeing graphics memory.
- World size: `wild.js` WD (land) and TOWN (city box). z grows south. South streets x -800..600, z 1990..3430.
- **Hitboxes:** `solids.js` one list of every city solid (built from what is drawn) and long-range rays; `hitbox.js` vehicle shapes measured from the remaining bricks; `movers.js` trains, boats, big wheel; `hitview.js` admin view; `layers.js` collision groups.
- Vehicles: `car.js` (bricks, bonds, damage), `vehicle.js` (driving), `traffic.js` + `npccar.js`, `race.js`, `bike/`, `tank/`, `plane/`, `hero/`; `parts.js`, `catalog.js`, `shop.js`, `garage.js`.
- Weapons: `gun.js` (`cast` is the one ray for all bullets), `tank/fight.js`, `plane/arms.js`. Pieces: `debris.js`.
- **Destruction:** `net/ruin.js` rules (materials, hits, loads, collapse in `net/stress.js`; same file on the server), `net/strength.js` one break table in kJ, `net/citytab.js` every building as bays and floors, `ruin/index.js` what players see (holes, falls, chunks, rubble, dust, fire), `ruin/shape.js` cuts the real building into pieces, `ruin/loose.js` everything that is not a building (props, trees, poles, track, trains, bridges, pumps, barriers).
- People: `people.js` (bodies, ragdoll, `limbs` hitboxes), `peds.js` (behaviour, being hit). Weather and light: `env.js`, `weatherfx.js`.
- **Phase 4:** `night.js` power map (texture `U.uPow`: red buildings, green street lamps), blackouts, room occupancy by hour, rooftop lamps, moving lights (`flash`, `glows`); room lights are in the facade shader in `city.js`; neon in `citytex.js` (`neon`) picked in `city.signage`. `rescuers.js` reports of trouble, police / fire / ambulance, crews, siren. Street vehicles `fleetspec.js` (police, ambulance, fire, garbage, moto), `hourK` in `traffic.js` sets how busy each hour is.
- **Phase 5:** `net/harm.js` is the one injury system for people, traffic drivers and players (`foot` struck on foot, `seat` in a vehicle, `tick` bleeding, `state`, `heal`, `words`, `pack` for the network). `blood.js` all marks, drops and pools (`ground`, `spray`, `gush`, `onto` a vehicle, `cabin`, `hood`, `wheel` tracks, `shoe` prints, `wash`); limits 460 marks (phone 130), oldest fade first. `wounds.js` the player: health box, screen edges, med kits (key 1), hospitals, respawn. `peds.js`: `wound`, `fling`, `struck`, `blown`, `ail` (crawl, call for help, bleed out), `onCar`; bodies max 30 (phone 9). Main.js: `refMe` / `refNpc` / `refMate` say what blood can stick to. Online message `harm` (server/room.js checks it, 9 whole numbers). Setting `gore` 0 Off, 1 Low (default), 2 Full, only changes what that player sees.
- Keep the gore stylised: limbs come away cleanly, no realistic insides; green cross, not the Red Cross emblem.
- **Phase 6:** `net/service.js` shared numbers and rules (tank sizes, burn, repair time, cooldowns, `GUNNED`); `stations.js` builds gas stations, repair shops and washes and fills `P.services` (12 / 14 / 13; the server gets them through `tools/table.mjs`); `services.js` (`game.care`) everything the player does there: gauge, pump, bay, wash, tow truck, gas can, hangar, dirt, leaks, saved gas and damage (`wreckworks.lot.1`); `riding.js` (`game.rides`) ride requests, seats, figures; `server/service.js` checks gas, repairs, cooldowns, seats and gunners. `main.js` `board` / `follow` / `alight`: a passenger's own car becomes a copy of the driver's (`state.ghost`).
- Setting `real` = Realistic Driving (single player: settings; online: owner or admin, enforced by the server). All repairs go through `repair()`, which refuses while it is on.
- Vehicle names are sent only to players within 850 m (needed to draw them), the owner and the admin; the list never shows them to regular players.
- **Guns and armor (after Phase 6):** `net/rules.js` `GUNS` (lmg, m2 = standard, hmg, mini, gl), `ARMOR` (none, light, heavy = **Medium**, max = Heavy; the id `heavy` is old saves' medium armor) and `hitPower(gun, armor, hits)`; the server puts the damage (`w`) in each `shot` message. `gunkinds.js` gun shapes, `gun.js` firing, grenades (`lob`, `pop`), `hero/armor.js` plates by level, `car.js` `tired` / `wearAt` wear per plate. `hero/shell.js` camper shell: surfaces, glass, gear, armor, lamp; the ring moves to `body.turretCap` when `bedacc` is `cap`.
- `net/build.js` is written by `bundle.py`: page and server must carry the same stamp, otherwise the page reloads itself and rejoins (`online.renew`, `comeBack`). Always publish page and server together.
- Online: `online/index.js`, `online/others.js`, `online/link.js`; shared rules in `net/`; server in `server/room.js`, `server/server.js`.

## Systems to reuse (do not write a second one)
- City solid: `{t,x,y,z,a,b,c,q,wall,soft,prop,tree}` in `city.cells` (60 m squares). Break one with `city.gone(o)`, restore with `city.gone(o,false)`.
- Props: table `KIT` in `city.js` (mass, reach, height); shapes in `SHAPE` in `solids.js`; `city.fell`, `city.raise`.
- Vehicle hit: `applyImpact` (player), `traffic.impact` (city cars), `race.hit` / `race.hurt` (racers, other players). Call `syncShell` / `outline` after bricks come off.
- Damage something: `ruin.blast(point, kind, kJ, direction)`; vehicles against walls: `ruin.ram`; against things: `ruin.loose.strike`. No custom code per object.
- Shared wreckage: buildings: client asks with `ruin`, the server checks it (`room.damage`), decides and tells all; other things: `fell` / `rose`. Late joiners get both. Repair timer = owner setting `mend` (automatic servers 10 min). `rebuild` = admin only.

- Clocked things (trains, drawbridges): read `city.now()`, never local time. `plan.railAt(x,z)` gives line and distance; `plan.el` is only the old Wabash line, the others are `plan.rails`.
- Something bad happened: `rescuers.report(kind, x, z, weight)` (shots, crash, hurt, boom, drop, fall). It scares people (`peds.scare`) and drivers (`traffic.scare`) and sends help.
- Light from something that burns or flashes: `city.night.flash(p, [r,g,b], radius, seconds)`; fires and sirens light the street by themselves (4 strongest near the viewer). No new three.js lights.
- Power: a `pole` or `xfmr` prop that falls blacks out its block, also online, because fallen props are shared.
- Way to a place for a computer driver: `traffic.net.field(x, z)`.
- `P.lean = 1` while drawing blocks uses the lighter brick details.

## Rules that must hold
- "frog" is the reserved admin, checked on the server. F-16, tank and special parts are admin only.
- Every control works without arrow keys. Planes: Shift / Ctrl or Z power, WASD fly. Ctrl+W asks before closing. 1 med kit, 2 and 3 choices in the box (pump, shop, tow), 4 / 5 accept / decline a ride, B get out, O guns.
- Yellow C5 is the master car. Players need only the link. Graphics presets (Low, Medium, High, Ultra = `LOOKS` in `settings.js`) never change hitboxes or damage.
- Admin key 0 shows hitboxes.

## Shared traffic and people (Realism Update part 1)
- `server/life.js` runs lane traffic, walkers, posts and police/ambulance/fire around the players, 10 times a second. `net/roads.js` (network + drivers) and `net/mix.js` (which cars where, seeded dice `same(seed, fn)`) are used by it and by the solo game. `server/streettab.js` is the city for it: rerun `tools/streets.mjs` whenever the plan changes (also `tools/table.mjs`).
- `net/lifeproto.js`: binary messages. Both sides guess on from the last word (`guess`, `step`); the server only sends what differs. Cars: id under 16384 traffic, from 16384 parked place number.
- `online/life.js` (`traffic.share`): shows them, leads bodies for collisions, claims hits (`nh` car, `ph` person, `pr` thrown out, `nr`/`pl` at rest). First claim wins; everybody replays the blow with its seed, so the same bricks fall. The hitter's game moves the wreck until it rests.
- Riding: `riding.js` SAY messages (Z, 1-8), lean out (Q), marker on the map goes to the driver, `wheel`: the first rider takes over when the driver leaves (`state.loan`).
- `node server/load.mjs` measures 1, 5 and 20 players: CPU 5 / 11 / 31 % of a core, memory 158 / 173 / 200 MB, 3 / 22 / 151 KB/s in all.

## Sky and flying (Realism Update part 4)
`src/clouds.js`: 3D clouds on Medium and High (`settings clouds` 1, 2), painted dome on Low. Under the clouds the dome shows the cloud picture (`env.sky3`), inside or above them post.js lays it over the scene using depth. `env.vol.at(x,y,z)` says how thick the cloud is there; `U.uCld` gives cloud shade on the ground. `src/horizon.js`: the far lake shore, suburbs, farms and hills past the map (camera above 26 m). `src/plane/sky.js`: G vision, mist, air traffic (from the clock), landing gates, parachute (J in the jet). Helicopter: `plane/heli.js` (model), `plane/hover.js` (flight), id `heli`, everybody may fly it. "Realistic Flying" setting = `hardfly`; off means `veh.easy`.

## Admins and the cat kit (Realism Update part 9)
Admins are the list `ADMINS` in `src/net/names.js`; the key of each comes from the environment name given there, and which key is typed decides which account opens (`server/accounts.js`). If a player already owns an admin's name, it stays theirs and the log and `/health` say "taken". Neither admin can kick the other. Each admin except frog keeps the garage under its own browser key.
`src/cat.js`: slots catlook, catface, catart, catwheel, catin, catfx, catsnd (all options start with "adm", so the server refuses them from players). Graphics are cut from the vehicle's own triangles and join the brick they lie on; ears, tail and toys are bricks. `src/keeli.js`: her eight builds, put in her garage the first time she signs in. Key 6 or the Meow button is the horn.

## Midtown (Realism Update part 3)
`src/midtown.js` holds everything between z 1640 and 1990: `midRoads` (streets), `midFill` (blocks), `mzone` (zones), Harbor Park, theatre row, market, school, and `underLoop` (parking, courts, murals under I-43). After any change to the city plan run `node tools/table.mjs` and `node tools/streets.mjs`.

## Repair crews, plows, sweepers
Setting `crew` (0 pops back, 1 crew; room setting too) with `mend` minutes. `net/ruin.js` crews()/hire()/callout() decide and send site, clear, raise, quit, mend; `net/site.js` (shared with the server) says who comes and where they park; `crew.js` only draws. Fleet models works/plow/sweeper are at the end of fleetspec.js: run tools/streets.mjs after any fleet change. `chooseAt()` in net/mix.js sends plows (winter 4:30-10, or while it snows) and sweepers (3:30-7:30). `sway()` in env.js moves traffic lights and street signs.

## On foot (Realism Update part 11)
`foot.on` means the car body is Fixed and `me`/camera/streaming follow `foot.p`; `down()` is silent then, use `raw()`. Online the server keeps `p.walk` and centres traffic and people there.

## Speed (Realism Update part 2)
- `cull.js`: big whole buildings (from `net/citytab.js`; damaged ones do not count) are painted into a 192 x 108 depth picture each frame; city meshes, cars and people behind them go to layer HID (not drawn, still in the shadow pass and window mirrors). Only drawing stops. `game.cull.on = false` turns it off for comparison.
- v53: `cull.car()` and `cull.block()` hide other players' cars, race cars, wrecks, building sites and broken buildings behind you or behind buildings, decided before each picture so nothing pops. City distances are only reworked when the eye moves. The physics engine's sweep over all walls after every step is off (main.js, `mapNewSoftBodies`). Glass splinters take turns casting rays. Test: fake players with `server/crowd.mjs` (PV, BD, TK env), CPU profile like /tmp/pf2.pyq.
- `chunks.js`: `thin()` gives mirrors a light city; near details and trees fade by dither (`uFadeN`, `uFadeT`). People and trees cast shadows with a simpler shape (`userData.shade`, `crowd.sh`); cars and signals only near the player (`nS`). Wheels have a third, 60-triangle version.
- The page is split: `index.html` (130 KB, loading bar, `NEED(file)`), `game.js`, `physics.json` (packed physics engine), `c5.json`, `supra.json` (fetched when that car is chosen), `thumbs.webp`. Built into /mnt/user-data/outputs/wreckworks/. All of them are published together, also to the artifact.
- Measured at High, downtown, facing a wall: 4.4 M -> 2.0 M triangles and 2600 -> 1080 draws per frame, all passes. Along the street: 4.1 M -> 2.4 M. First visit: 9 MB -> 4.3 MB sent.

## REALISM UPDATE (full text: REALISM_UPDATE.txt) - do in order, publish after every part, go on without asking
- [x] 1 Everyone sees the same world, riding with others
- [x] 2 Speed (hidden things not drawn, detail levels, smaller page)
- [x] 3 One seamless city (v35, v51): `edgeland()` in cityplan.js fills borders and bare lots; world edge is horizon.js. Could still be richer: alleys, under bridges
  - ORDER asked for by the user on Dec 28: 3 (wrap up), 9, 4, 6, then 5, 7, 8, 10, 11 and the rest of 3. Publish after each. Keep usage low: few pictures, short tests.
- [x] 4 Clouds, sky, flying, helicopter. LEFT: rain curtains seen from afar could be stronger, cockpit dials of the helicopter are the Cessna's
- [x] 5 Buildings that crumble (Tumble and `Ruins.after()` were replaced by the v54 destruction overhaul, see the end; `ruin/shatter.js` shards, `dustcloud.js`, `strike()` = pieces hit cars/people by weight and speed, `Ruins.after()` = cracks spread and bays drop later, `dusty()` = drivers creep with lights on). Rebuilds are spread out: one hit shell, one pile, 4 shards per step. LEFT: loose slabs (not the rubble piles) can lie differently for two players, falling pieces do not dent the elevated tracks by themselves
- [x] 6 Realistic driving and weight (v39): `potholes.js`, `airbag.js`, tire heat/wear/blowout (`tire()`, `warm()`), hydroplaning, dust/rubble grip, `veh.dips`, setting `aid` Easy/Normal/Realistic, spring chase camera, echoes, debris fix after switching cars. Check with tools/dr.pyq. Leaks on the road: `leaks()` in alive.js. LEFT: more detailed first person. KEELI_KEY in Railway is its own random key.
- [x] v40: jet cannon froze the game (muzzle flash was called `k`, read as the gun kind); fixed, sounds ignore bad numbers
- [x] v41: slot `axles` (6x6, everybody, `sixGap`, `longer()` in build.js, `twin()` in hero/rear.js), slot `duals` (admfour, admin), rear tracks work on both rear axles. v42: `turret2` = second gun on a 6x6 with camper shell, only a passenger works it (`gunner2`, message `b: 2`, `mineB`, `gunN`)
- [x] 7 Graphics (v46): film curve + grade (CustomToneMapping in main.js), sun up / sky light down (env.js), half the haze, less than half the motion blur, calmer glass glints, natural skin, bags, phones, coffee, umbrellas in the rain, joggers. Wheel hitboxes follow the lift (`rimsAt`, others.js rims), front and rear hulls reach out to armor bumpers
- [x] 8 Paint shades (v47): `tint.js`, one text in the build (`mix`), slot `mix` on every vehicle; shades + picker on paint, roof, stripe, rims, calipers, trim; hood, two-tone, pearl, shift, neon; flake, gloss, clear coat
- [x] 9 Keeli admin account (key only in Railway, KEELI_KEY; at least 20 characters. `/health` shows `admins.keeli`: ready, nokey, unusable or taken)
- [x] 10 Extras and modes: extras.js (replay 8, photo 9, score, controller, keys, quick messages), modes.js (race, deliveries, jumps, tower, derby, chase), rigs.js (shop slot `rig` on pickups: crane, blade, digger, dump, hose; key H)
- [x] 11 More realism: foot.js (E in and out, walk, sit, elevators, trains, take parked cars; server messages foot/take), alive.js (pigeons, gulls, dogs, cats, deer, roof flags, airliner, stand smoke, car radios, park evenings, hydrant floods, gas fires, police road closures). Rubble crews, sweepers and swaying signs came in v52
- [x] Source files saved in the repo (`source/`, by w/source.sh, which stops if it finds a key)

## Known limits
- Loose chunks and crumbs differ a little between players; cars, people, crashes, holes, falls and rubble are the same. Online the traffic and people sliders do nothing: the server decides how many there are.
- The two halves of a drawbridge do not break. People waiting on a platform stay where they are if it is knocked down.
- Bushes, moored boats, the pier, the wheel and the terminal's parked display aircraft do not break yet. Furniture inside rooms goes with its bay.
- There is no walking mode and no chat in the game. Walking was tested with a person-sized probe.
- Leaves and small twigs, pebbles and paving have no hitbox on purpose.
- Rides are for ground vehicles; planes and dirt bikes say Not available. Other players do not see your bay door or the wash brushes move. The last working gas station and repair shop cannot be broken.
- Frame rate on a real laptop or phone has not been measured here (no graphics card).

## Phases
- [x] 1 Bugs and hitboxes   - [x] 2 Destruction   - [x] 3 Bigger city   - [x] 4 Graphics, night, streets
- [x] 5 Injuries   - [x] 6 Realistic driving, shops, rides   - [x] 7 Extras and final check

## v54 Destruction overhaul
- `net/stress.js` = the structure rules, one tick = .1 s, same file on server and in solo play. Each bay has drop, height, falling speed, stress level and rubble load. Loads move to what still stands, over-stressed bays creep, crush, fall, land and hit; a part can lean (`s.le`) and grind its foot away. Broken material becomes growing heaps (`rubble()`), which also damage neighbours. Nothing is scripted and no finished "ruined" model exists.
- Messages: `go` {x crushing, f falling, l landed, d gone, q squashed flat, o torn off, k stress, s exact place [bay, drop*20, height*50], z final state of everything, a/w/e lean}. Between ticks the page moves the bays itself; `s` and the final `z` keep every screen equal to the server. Late joiners get `O` (`odd(s)`).
- `ruin/live.js` = the building's OWN pieces, moved bay by bay in the vertex shader from a small texture, plus an instanced skeleton (floors, columns, rooms, torn edges, bars) for bays that are opened. `ext` = where the walls really stand. `snap/show` = replay.
- `ruin/pool.js` = reused debris, instanced; physics bodies capped at `R.max` (210, low 46).
- Check: `node tools/stress.test.mjs [name]` prints how each case ends.


## v55 Walls bridge, corners do not
- `net/stress.js`: `arch(c)` = support on both sides of a gap (1 = right beside). It multiplies what hanging bays can hold, and hurt columns hand their excess load to the bays beside them. Corners (`edgy`) have no arch: weak beams, faster crushing, harder landings.
- `net/ruin.js`: `TAKE`/`SOFT` = the most one hit can take from one bay (corner bays x1.7); bombs and jets have no limit. Brick sf 1.55, HOLD 2.1.
- Check: `node tools/stress.test.mjs shots` = one shot every 3 s at a wall, along a wall, at a corner and high up.
