// Keeps the game server running: if it ever stops, it is started again.
const { spawn } = require('node:child_process'), path = require('node:path'); let child, stop = false, quick = 0;
function go() { const t = Date.now(); child = spawn(process.execPath, [path.join(__dirname, 'server.js')], { stdio: 'inherit', env: process.env }); child.on('exit', c => { if (stop) return process.exit(0); quick = Date.now() - t < 5000 ? quick + 1 : 0; const wait = Math.min(15000, 300 * 2 ** quick); console.log('server stopped with', c, '- starting again in', wait, 'ms'); setTimeout(go, wait); }); }
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { stop = true; child.kill(s); }); go();
