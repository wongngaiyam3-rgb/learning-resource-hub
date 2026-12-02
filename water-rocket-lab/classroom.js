import {supabase} from './config.js';

const loginKey = 'rocket-classroom-login';
const prefix = 'rocket-pending:';
export const pupil = JSON.parse(sessionStorage.getItem(loginKey) || 'null');
export async function rpc(name, args) {
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), 12000);
  try {
    const response = await fetch(supabase.url + '/rest/v1/rpc/' + name, {
      method:'POST', headers:{apikey:supabase.key,'Content-Type':'application/json'},
      body:JSON.stringify(args), signal:control.signal,
    });
    if (!response.ok) throw Error('雲端未能完成要求');
    return response.json();
  } finally {clearTimeout(timer);}
}
const entry = document.getElementById('entry');
if (entry) {
  if (!pupil) {
    entry.hidden = false;
    entry.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const code = entry.querySelector('#classCode').value.trim().toUpperCase();
      if (!/^[1-6][A-Z]{1,2}$/.test(code)) return;
      sessionStorage.setItem(loginKey,JSON.stringify({code,seat:Number(entry.querySelector('#seat').value),session:crypto.randomUUID()}));
      location.reload();
    };
  } else {
    document.getElementById('learning').hidden = false;
    document.getElementById('identity').textContent = pupil.code + ' 班 · ' + pupil.seat + ' 號';
    document.getElementById('leave').onclick = () => {sessionStorage.removeItem(loginKey); location.reload();};
  }
}
export function eventArgs(id,kind,scene,answer,time) {
  return {p_id:id,p_session:pupil.session,p_class:pupil.code,p_seat:pupil.seat,p_kind:kind,p_scene:scene,p_answer:answer,p_time:time};
}
export function queueEvent(args) {
  localStorage.setItem(prefix+args.p_id,JSON.stringify(args));
}
export async function upload(args) {
  const result = await rpc('submit_rocket_event',args);
  localStorage.removeItem(prefix+args.p_id);
  return result;
}
let flushing=false;
export async function flush() {
  if(flushing) return;
  flushing=true;
  try {
    const keys=Object.keys(localStorage).filter(k=>k.startsWith(prefix));
    for(const key of keys) {
      const raw=localStorage.getItem(key);
      if(raw) await upload(JSON.parse(raw));
    }
  } catch { /* The durable queue is retried on reconnect. */ }
  finally {flushing=false;window.dispatchEvent(new Event('rocket-sync'));}
}
if (entry) {
  addEventListener('online',flush);
  setInterval(flush,30000);
  flush();
}
export function pendingForSession() {
  return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).some(k=>JSON.parse(localStorage.getItem(k) || '{}').p_session===pupil?.session);
}
