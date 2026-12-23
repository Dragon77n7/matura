// Wspólna obsługa ukrytej przeglądarki dla testów ui.mjs i ui-dzialy.mjs.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'tests', 'zrzuty');
const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Uruchamia serwer i przeglądarkę. Różne testy podają różne porty, więc mogą działać jednocześnie. */
export async function startBrowser({ port, debug }) {
  const base = process.env.ADRES || `http://localhost:${port}/`;
  const exe = BROWSERS.find((p) => fs.existsSync(p));
  if (!exe) { console.log('Nie znaleziono Chrome ani Edge.'); process.exit(1); }
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = process.env.ADRES ? null : spawn(process.execPath, [path.join(ROOT, 'server.mjs')], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'maturapro-ui-'));
  const browser = spawn(exe, ['--headless=new', `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
  const errors = []; // błędy z konsoli wszystkich kart

  /** Nowa karta z funkcjami do sterowania. */
  async function openTab() {
    let target;
    for (let i = 0; i < 80 && !target; i++) {
      try { target = await (await fetch(`http://127.0.0.1:${debug}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await wait(250); }
    }
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r));
    let seq = 0; const pending = new Map();
    ws.addEventListener('message', (m) => {
      const d = JSON.parse(m.data);
      if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
      if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
      if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
    });
    const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (expr) => {
      const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
      if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
      return r.result?.result?.value;
    };
    const shot = async (name) => {
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64'));
    };
    /** Powtarzaj sprawdzenie, aż będzie prawdziwe (strony ładują się z różną szybkością). */
    const waitFor = async (expr, ms = 8000) => {
      for (const end = Date.now() + ms; Date.now() < end; await wait(100)) {
        try { if (await ev(`return ${expr}`)) return true; } catch { /* strona jeszcze się ładuje */ }
      }
      return false;
    };
    const go = async (hash) => { await ev(`location.hash = ${JSON.stringify(hash)}`); await wait(300); };
    const phone = () => send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    const desktop = () => send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await send('Runtime.enable'); await send('Page.enable');
    await send('Emulation.setFocusEmulationEnabled', { enabled: true }); // karta w tle działa jak aktywna
    return { send, ev, shot, waitFor, go, phone, desktop };
  }

  const stop = async () => {
    browser.kill(); server?.kill();
    await wait(800);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* pomiń */ }
  };
  return { base, errors, openTab, stop };
}
