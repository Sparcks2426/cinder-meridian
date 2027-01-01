// Sundermarch's match server lives on this same Render service, as a program of its own: if it stops, Cinder Meridian's meeting place carries on.
// It needs SM_KEY in the service's settings (it signs players' progress; never change it). Without it, only Cinder Meridian runs.
import net from 'node:net'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const KEY = process.env.SM_KEY || '', AT = +(process.env.SM_PORT || 8450); let child = null, over = false, wait = 1000;
function start() {
  const t = Date.now(); child = spawn(process.execPath, ['server/index.js'], { cwd: fileURLToPath(new URL('./sundermarch', import.meta.url)), env: { ...process.env, PORT: String(AT), SM_LOCAL: '' }, stdio: ['ignore', 'inherit', 'inherit'] });
  child.on('error', (e) => console.error('sundermarch did not start', e.message)); child.on('exit', (c) => { child = null; if (over) return; wait = Date.now() - t > 60000 ? 1000 : Math.min(wait * 2, 60000); console.error('sundermarch stopped', c); setTimeout(start, wait); });
}
if (KEY.length >= 24) start(); else console.log('no SM_KEY: sundermarch is off');
export const stop = () => { over = true; child?.kill('SIGTERM'); };
// Hands a whole connection over to the other program, first line and all.
export function pass(q, sock, head) {
  if (!child) return sock.end('HTTP/1.1 503 Service Unavailable\r\nconnection: close\r\ncontent-length: 0\r\n\r\n');
  const to = net.connect(AT, '127.0.0.1', () => { let s = `${q.method} ${q.url} HTTP/1.1\r\n`; for (let i = 0; i < q.rawHeaders.length; i += 2) s += `${q.rawHeaders[i]}: ${q.rawHeaders[i + 1]}\r\n`; to.write(s + '\r\n'); if (head.length) to.write(head); to.pipe(sock); sock.pipe(to); });
  to.on('error', () => sock.destroy()); sock.on('error', () => to.destroy()); to.on('close', () => sock.destroy()); sock.on('close', () => to.destroy());
}
