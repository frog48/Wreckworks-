import { build } from '../node_modules/esbuild/lib/main.js';
await build({ entryPoints:['server/life.js'], bundle:true, format:'esm', platform:'node', outfile:'/tmp/lifeb.mjs', logLevel:'error' });
const { Life } = await import('/tmp/lifeb.mjs'); const m0=process.memoryUsage().heapUsed; const t=performance.now(); 
let bytes=0; const N=+process.argv[2]||1, spread=process.argv[3]||'near';
const room={ mendFor:120000, players:new Map(), world:()=>({season:'Summer',weather:'Clear',hour:14}) };
const life=new Life(room); console.log('make',(performance.now()-t).toFixed(0),'ms heap',((process.memoryUsage().heapUsed-m0)/1e6).toFixed(1),'MB');
const spots=[[60,1000],[200,1200],[-100,1200],[-400,1300],[60,1500],[300,900],[-700,1100],[300,1500],[0,1100],[-300,1000],[400,1200],[200,2300],[0,2500],[-300,2300],[60,1350],[250,1050],[500,1400],[-500,1500],[100,2200],[350,2400]];
for (let i=1;i<=N;i++){ const [x,z]=spread==='near'?[60+i*3,1100]:spots[i-1]; const p={id:i, by:{}, bin:0, js:0, ws:{bufferedAmount:0,send(b){p.bin+=b.length;}}, raw(s){p.js+=s.length;}, send(o){p.raw(JSON.stringify(o));}, st:{x,y:.5,z,q:[0,0,0,1],v:[0,0,0],w:[0,0,0],f:0,at:0}}; room.players.set(i,p); life.hear(p,{t:'life'}); }
let now=1.7e12; const run=s=>{ for(let k=0;k<s*10;k++){ now+=100; for(const p of room.players.values()) p.st.at=now; life.step(now);} };
run(5); const st=()=>({cars:life.cars.length, folk:life.list.length, red:life.stats.red, crashes:life.stats.crashes, hits:life.stats.hits, stops:life.stats.stops, jobs:life.jobs.length, units:life.units.length}); console.log(st());
for(const p of room.players.values()) p.bin=p.js=0; life.stats.ms=0; life.stats.ticks=0; run(120); console.log(st(), 'ms/tick', (life.stats.ms/life.stats.ticks).toFixed(2), 'kB/s per player', [...room.players.values()].slice(0,5).map(p=>((p.bin+p.js)/120/1024).toFixed(2)).join(' '));
const v=life.cars.map(c=>c.v); console.log('moving', v.filter(x=>x>.5).length, 'mean v', (v.reduce((a,b)=>a+b,0)/v.length).toFixed(1), 'poses', life.list.reduce((o,p)=>(o[p.pose]=(o[p.pose]||0)+1,o),{}));
const moods=life.cars.reduce((o,c)=>(o[c.mind]=(o[c.mind]||0)+1,o),{}); console.log(moods);
global.life=life; if (process.argv[4]){ life.report('fall',80,1030,1); console.log(life.jobs.length, life.jobs[0]?.heat); for(let q=0;q<9;q++){run(6); console.log(life.jobs.map(j=>JSON.stringify(j.sent)), life.units.map(u=>[u.duty.kind,u.duty.s,u.mind,u.duty.d|0,u.v.toFixed(1)].join()).join(' '));} console.log(st(), life.units.map(u=>[u.duty.kind,u.duty.s,u.mind,u.pos.x|0,u.pos.z|0].join())); }
