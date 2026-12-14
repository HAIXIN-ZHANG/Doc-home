// DocHome reference v2 (Apple-style revision). Generates static HTML screens.
// Run: zsh src/render.sh  → html/*.html and png/*.png (2x)
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const out = path.join(root, 'html');
fs.mkdirSync(out, { recursive: true });

/* ---------- Icons: 16px grid, 1.6px stroke, round caps (SF Symbols-like weight) ---------- */
const s = (d, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  grip: (z = 12) => `<svg width="${z}" height="${z}" viewBox="0 0 12 12" fill="currentColor"><circle cx="4" cy="2.5" r="1"/><circle cx="8" cy="2.5" r="1"/><circle cx="4" cy="6" r="1"/><circle cx="8" cy="6" r="1"/><circle cx="4" cy="9.5" r="1"/><circle cx="8" cy="9.5" r="1"/></svg>`,
  play: (z = 16) => `<svg width="${z}" height="${z}" viewBox="0 0 16 16" fill="currentColor"><path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z"/></svg>`,
  video: (z) => s('<rect x="1.75" y="3.75" width="9" height="8.5" rx="1.75"/><path d="m10.75 7 3.5-2v6l-3.5-2"/>', z),
  doc: (z) => s('<path d="M9 1.75H4.75a1.5 1.5 0 0 0-1.5 1.5v9.5a1.5 1.5 0 0 0 1.5 1.5h6.5a1.5 1.5 0 0 0 1.5-1.5V5.5L9 1.75Z"/><path d="M9 1.75V5.5h3.75M5.75 8.75h4.5M5.75 11.25h3"/>', z),
  link: (z) => s('<path d="M6.75 9.25a3 3 0 0 0 4.24 0l2-2a3 3 0 0 0-4.24-4.24l-.75.74"/><path d="M9.25 6.75a3 3 0 0 0-4.24 0l-2 2a3 3 0 1 0 4.24 4.24l.74-.74"/>', z),
  check: (z) => s('<path d="m3.5 8.5 2.9 2.9 6.1-6.65"/>', z),
  list: (z) => s('<path d="m2.25 4 1.25 1.25L5.75 3M2.25 10.5l1.25 1.25L5.75 9.5M8.25 4.25h5.5M8.25 10.75h5.5"/>', z),
  calendar: (z) => s('<rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 6.5h12M5.25 1.75v2.5M10.75 1.75v2.5"/>', z),
  search: (z) => s('<circle cx="7" cy="7" r="4.75"/><path d="m10.5 10.5 3.25 3.25"/>', z),
  plus: (z) => s('<path d="M8 3v10M3 8h10"/>', z),
  x: (z) => s('<path d="m4.5 4.5 7 7M11.5 4.5l-7 7"/>', z),
  down: (z) => s('<path d="m4.5 6.25 3.5 3.5 3.5-3.5"/>', z),
  updown: (z) => s('<path d="m5 6 3-3 3 3M5 10l3 3 3-3"/>', z),
  right: (z) => s('<path d="m6.25 4.5 3.5 3.5-3.5 3.5"/>', z),
  more: (z = 16) => `<svg width="${z}" height="${z}" viewBox="0 0 16 16" fill="currentColor"><circle cx="3.5" cy="8" r="1.15"/><circle cx="8" cy="8" r="1.15"/><circle cx="12.5" cy="8" r="1.15"/></svg>`,
  globe: (z) => s('<circle cx="8" cy="8" r="6.25"/><path d="M1.75 8h12.5M8 1.75c1.75 1.9 2.6 4 2.6 6.25S9.75 12.35 8 14.25C6.25 12.35 5.4 10.25 5.4 8S6.25 3.65 8 1.75Z"/>', z),
  lock: (z) => s('<rect x="3" y="7" width="10" height="7" rx="1.75"/><path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2"/>', z),
  bell: (z) => s('<path d="M4 6.5a4 4 0 0 1 8 0c0 3 1.25 4.25 1.25 4.25H2.75S4 9.5 4 6.5ZM6.5 13.25a1.6 1.6 0 0 0 3 0"/>', z),
  eye: (z) => s('<path d="M1.5 8S3.75 3.5 8 3.5 14.5 8 14.5 8 12.25 12.5 8 12.5 1.5 8 1.5 8Z"/><circle cx="8" cy="8" r="2"/>', z),
  download: (z) => s('<path d="M8 2.25v8M4.75 7.25 8 10.5l3.25-3.25M2.75 13.25h10.5"/>', z),
  upload: (z) => s('<path d="M8 10.75v-8.5M4.75 5.5 8 2.25l3.25 3.25M2.75 13.25h10.5"/>', z),
  pages: (z) => s('<rect x="2.75" y="1.75" width="10.5" height="12.5" rx="2"/><path d="M5.5 5.25h5M5.5 8h5M5.5 10.75h3"/>', z),
  library: (z) => s('<rect x="1.75" y="5.25" width="12.5" height="9" rx="2"/><path d="M3.5 3.25h9M5.25 1.5h5.5"/>', z),
  brand: (z) => s('<path d="M8 14.25A6.25 6.25 0 1 1 14.25 8c0 1.4-1.1 2.1-2.25 2.1h-1.5a1.25 1.25 0 0 0-.9 2.1c.6.7.1 2.05-1.6 2.05Z"/><circle cx="5" cy="7.25" r=".9" fill="currentColor"/><circle cx="7.75" cy="4.75" r=".9" fill="currentColor"/><circle cx="10.75" cy="6" r=".9" fill="currentColor"/>', z),
  message: (z) => s('<path d="M2.25 4.25a2 2 0 0 1 2-2h7.5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7l-3.25 2.5v-2.5h0a1.5 1.5 0 0 1-1.5-1.5v-5.5Z"/>', z),
  arrow: (z) => s('<path d="M5 11 11 5M6 5h5v5"/>', z),
  clock: (z) => s('<circle cx="8" cy="8" r="6.25"/><path d="M8 4.75V8l2.25 1.5"/>', z),
  phone: (z) => s('<path d="M3.25 2.25h2.5l1.25 3-1.6 1a7.5 7.5 0 0 0 3.35 3.35l1-1.6 3 1.25v2.5a1.5 1.5 0 0 1-1.5 1.5A10.5 10.5 0 0 1 1.75 3.75a1.5 1.5 0 0 1 1.5-1.5Z"/>', z),
  sparkle: (z) => s('<path d="M8 1.75 9.4 6.6 14.25 8 9.4 9.4 8 14.25 6.6 9.4 1.75 8 6.6 6.6 8 1.75Z"/>', z),
  shield: (z) => s('<path d="M8 1.75 13 3.5v4.25c0 3-2.15 5.25-5 6.5-2.85-1.25-5-3.5-5-6.5V3.5l5-1.75Z"/><path d="m5.75 8 1.6 1.6L10.5 6.5"/>', z),
  monitor: (z) => s('<rect x="1.75" y="2.25" width="12.5" height="8.75" rx="1.75"/><path d="M5.5 13.75h5M8 11v2.75"/>', z),
  mobile: (z) => s('<rect x="4.25" y="1.5" width="7.5" height="13" rx="1.75"/><path d="M7.25 12.25h1.5"/>', z),
  drive: (z) => s('<path d="M5.75 2.25h4.5L14.5 9.5l-2.25 4H3.75L1.5 9.5l4.25-7.25Z"/><path d="M1.5 9.5h13M5.75 2.25l4.4 7.25M10.25 2.25 5.9 9.5"/>', z),
  canva: (z) => s('<circle cx="8" cy="8" r="6.25"/><path d="M10.25 6.1A2.6 2.6 0 0 0 8.1 5c-1.7 0-2.85 1.35-2.85 3s1.15 3 2.85 3a2.6 2.6 0 0 0 2.15-1.1"/>', z),
  sidebar: (z) => s('<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2"/><path d="M6 2.75v10.5"/>', z),
};

/* ---------- CSS document thumbnails ---------- */
const docPage = ({ w = 120, h = 150, title = 'First Home Buyer Guide', tone = 'guide' } = {}) => {
  if (tone === 'canva')
    return `<div aria-hidden="true" class="doc" style="width:${w}px;height:${h}px;background:#F2E9DC">
      <div style="height:${Math.round(h * 0.52)}px;background:linear-gradient(150deg,#C9A27E,#9C7454);position:relative">
        <div style="position:absolute;left:10%;bottom:12%;right:10%;font-family:var(--display);color:#fff;font-size:${Math.max(9, w * 0.11)}px;line-height:1.05;letter-spacing:-.01em">${title}</div></div>
      <div style="padding:8% 10%"><div class="ln" style="width:70%;background:#DCCDB9"></div><div class="ln" style="width:90%;background:#E6DACA"></div><div class="ln" style="width:55%;background:#E6DACA"></div></div></div>`;
  if (tone === 'sheet')
    return `<div aria-hidden="true" class="doc" style="width:${w}px;height:${h}px;padding:9% 10%">
      <div class="hd" style="font-size:${Math.max(8, w * 0.085)}px;line-height:1.15">${title}</div>
      ${[1, 1, 0, 1, 0, 0].map((c) => `<div style="display:flex;gap:5%;align-items:center;margin-top:7%"><span style="width:${w * 0.075}px;height:${w * 0.075}px;border-radius:50%;flex-shrink:0;${c ? 'background:#14304A' : 'box-shadow:inset 0 0 0 1px #B9B2A6'}"></span><div class="ln" style="margin:0;flex:1;width:auto"></div></div>`).join('')}</div>`;
  return `<div aria-hidden="true" class="doc" style="width:${w}px;height:${h}px">
    <div style="height:5%;background:#14304A"></div>
    <div style="padding:9% 10% 0">
      ${w < 40 ? '<div class="ln" style="width:80%;background:#14304A;opacity:.7"></div><div class="ln" style="width:55%;background:#14304A;opacity:.4"></div>' : `<div style="font-size:${Math.max(6, w * 0.05)}px;letter-spacing:.08em;color:#7A6550;font-weight:500">HARBOURLINE</div>
      <div class="hd" style="font-size:${Math.max(9, w * 0.105)}px;line-height:1.08;margin-top:6%">${title}</div>`}
      <div style="height:${h * 0.22}px;margin-top:8%;border-radius:2px;background:linear-gradient(160deg,#D9CBB6,#B99D7C)"></div>
      <div class="ln" style="width:92%;margin-top:9%"></div><div class="ln" style="width:84%"></div><div class="ln" style="width:60%"></div></div></div>`;
};

/* ---------- Video poster (stand-in for a real recorded intro) ---------- */
const poster = ({ w, h, r = 16, big = true, label = 'Hello, Sam &amp; Priya', caption = true }) => `
  <div aria-hidden="true" style="position:relative;width:${w}px;height:${h}px;border-radius:${r}px;overflow:hidden;background:
    linear-gradient(160deg,#4A6A82 0%,#1D3A54 55%,#122A3F 100%)">
    <div style="position:absolute;right:${w * 0.12}px;bottom:0;width:${w * 0.34}px;height:${h * 0.78}px;border-radius:${w * 0.17}px ${w * 0.17}px 0 0;background:linear-gradient(180deg,rgba(236,214,186,.55),rgba(160,128,98,.35))"></div>
    <div style="position:absolute;right:${w * 0.2}px;bottom:${h * 0.5}px;width:${w * 0.18}px;height:${w * 0.18}px;border-radius:50%;background:rgba(240,220,196,.55)"></div>
    ${caption && big ? `<div style="position:absolute;left:0;right:0;bottom:0;height:55%;background:linear-gradient(0deg,rgba(8,18,28,.72),transparent)"></div><div style="position:absolute;left:${big ? 20 : 12}px;bottom:${big ? 18 : 10}px;color:#fff">
      <div style="font-family:var(--display);font-style:italic;font-size:${big ? 15 : 10}px;opacity:.85">A quick welcome from Mia</div>
      <div style="font-family:var(--display);font-weight:500;font-size:${big ? 26 : 15}px;line-height:1.05;letter-spacing:-.02em;margin-top:2px">${label}</div></div>` : ''}
    <div style="position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:${big ? 58 : 30}px;height:${big ? 58 : 30}px;border-radius:50%;background:rgba(255,255,255,.72);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);display:grid;place-items:center;color:#14304A;box-shadow:0 8px 24px rgba(0,0,0,.18),inset 0 0.5px 0 rgba(255,255,255,.8)">${I.play(big ? 22 : 12)}</div>
    <div style="position:absolute;right:${big ? 14 : 8}px;top:${big ? 14 : 8}px;font-size:${big ? 12 : 11}px;font-weight:600;color:#fff;background:rgba(0,0,0,.55);backdrop-filter:blur(8px);padding:1px 8px;border-radius:999px" class="num">2:14</div>
  </div>`;

/* ---------- Client page (merchant-branded, Apple-like structure) ---------- */
const C = { ink: '#14304A', sand: '#F5F0E8', paper: '#FFFDF9', line: '#E6DED1', border: '#8C857A', subtle: '#EFE8DD', muted: '#5E6670', accentText: '#846246' };
const clientHeader = (opaque = false) => `
  <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 20px;background:${opaque ? C.sand : 'rgba(245,240,232,.78)'};backdrop-filter:blur(20px)">
    <div style="display:flex;align-items:baseline;gap:6px;color:${C.ink}"><span style="font-family:var(--display);font-weight:500;font-size:19px;letter-spacing:-.02em">Harbourline</span><span style="font-size:11px;letter-spacing:.1em;color:${C.accentText};font-weight:600">HOME LOANS</span></div>
    <span style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:${C.ink};background:${C.subtle}">${I.more(16)}</span>
  </div>`;
const clientIntro = () => `
  <div style="padding:10px 20px 0">
    <div style="display:flex;align-items:center;gap:10px">
      <span style="width:38px;height:38px;border-radius:50%;background:${C.ink};color:#F5F0E8;display:grid;place-items:center;font-size:13px;font-weight:600">MC</span>
      <div><div style="font-size:14px;line-height:18px;font-weight:600;color:${C.ink}">Mia Chen</div><div style="font-size:13px;line-height:17px;color:${C.muted}">Your mortgage broker</div></div>
    </div>
    <h1 style="font-family:var(--display);font-weight:500;font-size:36px;line-height:39px;letter-spacing:-.025em;color:${C.ink};margin-top:22px">Your first home, step&nbsp;by&nbsp;step</h1>
    <p style="font-size:16px;line-height:23px;letter-spacing:-.01em;color:${C.muted};margin-top:10px">For Sam &amp; Priya. Everything you need before our first meeting, in one place.</p>
    <div style="margin-top:20px">${poster({ w: 350, h: 214, r: 18 })}</div>
  </div>`;
const clientChips = (active = 0) => `
  <div style="display:flex;gap:6px;padding:18px 20px 14px;overflow:hidden">
    ${['Welcome', 'Checklist', 'Guide', 'Resources', 'Book'].map((t, i) => `<span style="height:32px;padding:0 14px;border-radius:999px;display:inline-flex;align-items:center;font-size:14px;font-weight:500;white-space:nowrap;${i === active ? `background:${C.ink};color:#fff` : `color:${C.ink};background:${C.subtle}`}">${t}</span>`).join('')}
  </div>`;
const clientBar = () => `
  <div style="position:absolute;left:0;right:0;bottom:0;padding:10px 16px 28px;background:rgba(245,240,232,.72);backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);box-shadow:0 -0.5px 0 rgba(0,0,0,.10);display:flex;gap:10px">
    <span style="flex:1;height:50px;border-radius:999px;background:${C.ink};color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:600;letter-spacing:-.01em">${I.calendar(17)} Book a call with Mia</span>
    <span style="width:50px;height:50px;border-radius:50%;background:${C.paper};box-shadow:0 0 0 0.5px rgba(0,0,0,.12);color:${C.ink};display:grid;place-items:center">${I.message(19)}</span>
  </div>`;
const status = () => `<div style="height:48px;display:flex;align-items:center;justify-content:space-between;padding:4px 30px 0 34px;font-size:16px;font-weight:600;color:${C.ink}"><span class="num">9:41</span><span style="display:flex;gap:6px;align-items:center"><span style="width:17px;height:11px;border-radius:2px;background:currentColor;opacity:.9"></span><span style="width:25px;height:12px;border-radius:4px;box-shadow:inset 0 0 0 1px currentColor;padding:2px"><span style="display:block;width:70%;height:100%;border-radius:2px;background:currentColor"></span></span></span></div>`;

const clientScreenTop = () => `
  <div class="phone" style="position:relative;width:390px;height:844px;background:${C.sand};overflow:hidden">
    ${status()}${clientHeader(true)}${clientIntro()}${clientChips(0)}
    <div style="padding:14px 20px 0"><div style="font-size:13px;font-weight:600;color:${C.accentText}">Before we meet</div><div style="font-family:var(--display);font-weight:500;font-size:28px;line-height:32px;letter-spacing:-.02em;color:${C.ink};margin-top:6px">Your preparation checklist</div></div>
    ${clientBar()}
  </div>`;

const checkRow = (done, title, sub, last) => `
  <div style="display:flex;gap:12px;padding:12px 16px 12px 14px;position:relative">
    <span style="width:24px;height:24px;border-radius:50%;flex-shrink:0;display:grid;place-items:center;${done ? `background:${C.ink};color:#fff` : `box-shadow:inset 0 0 0 1.5px ${C.border}`}">${done ? I.check(14) : ''}</span>
    <div style="flex:1"><div style="font-size:16px;line-height:22px;letter-spacing:-.01em;color:${done ? C.muted : C.ink};font-weight:500">${title}</div><div style="font-size:13px;line-height:18px;color:${C.muted};margin-top:1px">${sub}</div></div>
    ${last ? '' : `<span style="position:absolute;left:50px;right:0;bottom:0;height:0.5px;background:${C.line}"></span>`}
  </div>`;

const clientScreenMiddle = () => `
  <div class="phone" style="position:relative;width:390px;height:844px;background:${C.sand};overflow:hidden">
    ${status()}
    <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 20px 12px;background:rgba(245,240,232,.78);backdrop-filter:blur(20px);box-shadow:0 0.5px 0 rgba(0,0,0,.08)">
      <div style="font-size:15px;font-weight:600;color:${C.ink};letter-spacing:-.01em">Your first home</div>
      <span style="font-size:13px;color:${C.muted}" class="num">2 of 5</span>
    </div>
    <div style="padding:22px 20px 0">
      <div style="font-size:13px;font-weight:600;color:${C.accentText}">Before we meet</div>
      <h2 style="font-family:var(--display);font-weight:500;font-size:28px;line-height:32px;letter-spacing:-.02em;color:${C.ink};margin-top:6px">Your preparation checklist</h2>
      <div style="display:flex;align-items:center;gap:10px;margin-top:14px">
        <div style="flex:1;height:6px;border-radius:3px;background:${C.subtle}"><div style="width:33%;height:100%;border-radius:3px;background:${C.ink}"></div></div>
        <span style="font-size:13px;color:${C.muted}" class="num">2 of 6 ready</span>
      </div>
      <div style="margin-top:14px;background:${C.paper};border-radius:16px;box-shadow:0 0 0 0.5px rgba(0,0,0,.08)">
        ${checkRow(true, 'Photo ID for both of you', 'Passport or driver’s licence')}
        ${checkRow(true, 'Last two payslips', 'From each employer')}
        ${checkRow(false, 'Three months of bank statements', 'Savings and everyday accounts')}
        ${checkRow(false, 'A rough idea of your budget', 'We’ll refine it together', true)}
      </div>
      <div style="font-size:13px;line-height:18px;color:${C.muted};margin-top:10px;display:flex;gap:6px;align-items:center;padding-left:2px">${I.lock(13)} Ticks stay on this device. No uploads needed.</div>

      <div style="font-size:13px;font-weight:600;color:${C.accentText};margin-top:30px">Read when you’re ready</div>
      <div style="margin-top:10px;display:flex;gap:14px;align-items:center;background:${C.paper};border-radius:16px;padding:14px;box-shadow:0 0 0 0.5px rgba(0,0,0,.08)">
        ${docPage({ w: 72, h: 94 })}
        <div style="flex:1;min-width:0">
          <div style="font-size:16px;line-height:21px;font-weight:600;letter-spacing:-.01em;color:${C.ink}">First Home Buyer Guide</div>
          <div style="font-size:13px;line-height:18px;color:${C.muted};margin-top:2px">18 pages · 8 min read</div>
          <span style="display:inline-flex;align-items:center;gap:6px;margin-top:10px;height:32px;padding:0 14px;border-radius:999px;font-size:14px;font-weight:500;color:${C.ink};background:${C.subtle}">Read guide</span>
        </div>
      </div>
    </div>
    ${clientBar()}
  </div>`;

const slot = (t, on) => `<span style="height:46px;border-radius:12px;display:grid;place-items:center;font-size:15px;font-weight:500;${on ? `background:${C.ink};color:#fff` : `color:${C.ink};background:${C.subtle}`}" class="num">${t}</span>`;
const clientScreenBooking = () => `
  <div class="phone" style="position:relative;width:390px;height:844px;background:#000;overflow:hidden">
    <div style="color:#fff">${status().replace('color:' + C.ink, 'color:#fff')}</div>
    <div style="margin:4px 12px 0;border-radius:14px 14px 0 0;overflow:hidden;background:${C.sand};filter:brightness(.8)">
      ${clientHeader(true)}
      <div style="padding:0 20px 300px"><h2 style="font-family:var(--display);font-weight:500;font-size:28px;line-height:32px;letter-spacing:-.02em;color:${C.ink};margin-top:14px">Useful resources</h2></div>
    </div>
    <div style="position:absolute;inset:0;background:rgba(0,0,0,.18)"></div>
    <div style="position:absolute;left:0;right:0;bottom:0;background:${C.paper};border-radius:28px 28px 0 0;padding:8px 20px 34px;box-shadow:0 -10px 40px rgba(0,0,0,.16)">
      <div style="width:36px;height:5px;border-radius:3px;background:#D9D1C4;margin:0 auto"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px">
        <div style="display:flex;align-items:center;gap:10px">
          <span style="width:40px;height:40px;border-radius:50%;background:${C.ink};color:#F5F0E8;display:grid;place-items:center;font-size:14px;font-weight:600">MC</span>
          <div><div style="font-size:18px;line-height:23px;font-weight:600;letter-spacing:-.015em;color:${C.ink}">Book a call with Mia</div><div style="font-size:13px;color:${C.muted}">30 minutes · free, no obligation</div></div>
        </div>
        <span style="width:30px;height:30px;border-radius:50%;background:${C.subtle};color:${C.muted};display:grid;place-items:center">${I.x(14)}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:22px">
        ${[['Mon', 8], ['Tue', 9], ['Wed', 10], ['Thu', 11], ['Fri', 12]].map(([d, n], i) => `<span style="height:64px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;${i === 1 ? `background:${C.ink};color:#fff` : `color:${C.ink};background:${C.subtle}`}"><span style="font-size:12px;font-weight:500;opacity:.75">${d}</span><span style="font-size:19px;font-weight:600" class="num">${n}</span></span>`).join('')}
      </div>
      <div style="font-size:13px;font-weight:500;color:${C.muted};margin-top:22px">Tuesday 9 December · Perth time</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px">
        ${slot('9:00')}${slot('10:30', true)}${slot('11:15')}${slot('1:00')}${slot('2:30')}${slot('4:00')}
      </div>
      <div style="display:flex;gap:2px;margin-top:20px;padding:2px;border-radius:10px;background:${C.subtle}">
        <span style="flex:1;height:32px;border-radius:8px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.10),0 0 0 0.5px rgba(0,0,0,.04);display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:600;color:${C.ink}">${I.video(14)} Video call</span>
        <span style="flex:1;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:500;color:${C.muted}">${I.phone(14)} Phone</span>
      </div>
      <span style="margin-top:20px;height:52px;border-radius:999px;background:${C.ink};color:#fff;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;letter-spacing:-.01em">Confirm Tue 9 Dec, 10:30 am</span>
      <div style="text-align:center;font-size:12px;color:${C.muted};margin-top:14px">Shared with DocHome</div>
    </div>
  </div>`;

/* ---------- Merchant workspace (macOS-style window) ---------- */
const navRow = (ic, t, on, tint = true) => `<div style="display:flex;align-items:center;gap:9px;height:30px;padding:0 9px;border-radius:8px;${on ? 'background:var(--fill-2)' : ''}"><span style="color:${tint ? 'var(--evergreen)' : 'var(--ink-4)'}">${I[ic](16)}</span><span class="t-sm" style="font-weight:500;color:var(--ink)">${t}</span></div>`;
const sidebar = () => `
  <aside style="width:236px;flex-shrink:0;padding:10px 10px;display:flex;flex-direction:column;gap:1px;background:rgba(236,236,240,.92);box-shadow:inset -0.5px 0 0 rgba(0,0,0,.12)">
    <div style="display:flex;align-items:center;gap:8px;height:30px;padding:0 6px;margin-bottom:6px">
      <span style="display:flex;gap:7px;margin-right:10px">${['#FF5F57', '#FEBC2E', '#28C840'].map((c) => `<span style="width:12px;height:12px;border-radius:50%;background:${c};box-shadow:inset 0 0 0 0.5px rgba(0,0,0,.12)"></span>`).join('')}</span>
      <span style="margin-left:auto" class="icon-faint">${I.sidebar(16)}</span>
    </div>
    <div style="display:flex;align-items:center;gap:9px;height:36px;padding:0 8px;border-radius:8px">
      <span style="width:22px;height:22px;border-radius:6px;background:#14304A;color:#F5F0E8;display:grid;place-items:center;font-family:var(--display);font-size:13px;font-weight:500">H</span>
      <span class="t-sm" style="font-weight:600;flex:1">Harbourline</span><span class="icon-faint">${I.updown(13)}</span>
    </div>
    <div style="display:flex;align-items:center;gap:7px;height:28px;padding:0 8px;border-radius:8px;margin:6px 0 10px;background:var(--fill-2)" class="muted">${I.search(13)}<span class="t-sm" style="flex:1">Search</span><span class="t-xs muted">⌘K</span></div>
    ${navRow('pages', 'Pages', 1)}${navRow('library', 'Library')}${navRow('brand', 'Brand')}
    <div class="t-xs muted" style="padding:18px 9px 6px;font-weight:600">Recent</div>
    ${[['First Home Buyer Guide', 1, 'Draft'], ['Refinance review · Tran', 0, 'Shared'], ['Investor starter pack', 0, 'Shared'], ['Pre-approval next steps', 0, 'Off']].map(([t, on, st]) => `<div style="display:flex;align-items:center;gap:9px;height:30px;padding:0 9px;border-radius:8px;${on ? 'background:var(--fill-2)' : ''}"><span style="color:var(--ink-4)">${I.pages(15)}</span><span class="t-sm" style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${on ? 'font-weight:500' : 'color:var(--ink-2)'}">${t}</span>${st === 'Shared' ? '<span style="width:6px;height:6px;border-radius:50%;background:#3F8A68"></span>' : ''}</div>`).join('')}
    <div style="display:flex;align-items:center;gap:9px;height:30px;padding:0 9px;color:var(--ink-2)">${I.plus(15)}<span class="t-sm">New page</span></div>
    <div style="margin-top:auto;display:flex;align-items:center;gap:9px;height:40px;padding:0 8px">
      <span style="width:28px;height:28px;border-radius:50%;background:#D7CBB9;color:#14304A;display:grid;place-items:center;font-size:11px;font-weight:600">MC</span>
      <span class="t-sm" style="font-weight:500;flex:1">Mia Chen</span>
      <span class="icon-faint">${I.more(15)}</span>
    </div>
  </aside>`;

const sourceTag = (ic, t) => `<span class="t-xs faint" style="display:inline-flex;align-items:center;gap:5px"><span class="icon-faint">${I[ic](12)}</span>${t}</span>`;
const sep = (left = 66) => `<span style="position:absolute;left:${left}px;right:0;bottom:0;height:0.5px;background:var(--separator)"></span>`;
const row = ({ icon, tint = '#EDEDF0', iconColor = 'var(--ink-2)', title, meta, source, state = '', thumb = '', last = false }) => `
  <div style="position:relative;display:flex;align-items:center;gap:12px;min-height:62px;padding:12px 14px 12px 8px;
    ${state === 'selected' ? 'background:var(--selected-subtle);border-radius:14px 14px 0 0' : state === 'hover' ? 'background:#FAFAFB' : ''}">
    <span style="color:${state ? 'var(--ink-4)' : 'transparent'}">${I.grip()}</span>
    ${thumb || `<span style="width:38px;height:38px;border-radius:10px;background:${tint};color:${iconColor};display:grid;place-items:center;flex-shrink:0">${I[icon](17)}</span>`}
    <div style="flex:1;min-width:0"><div class="t-body" style="font-weight:500;letter-spacing:-.01em">${title}</div><div class="t-xs faint" style="margin-top:2px">${meta}</div></div>
    ${source ? `<span style="padding-right:4px">${source}</span>` : ''}
    <span class="icon-faint" style="opacity:${state ? 1 : 0}">${I.more(16)}</span>
    ${last ? '' : sep()}
  </div>`;

const welcomeThumb = `<span style="flex-shrink:0">${poster({ w: 60, h: 38, r: 8, big: false, caption: false }).replace(/<div[^>]*class="num">2:14<\/div>/, '')}</span>`;
const guideThumb = `<span style="width:38px;height:38px;border-radius:10px;background:#EDEDF0;display:grid;place-items:center;flex-shrink:0">${docPage({ w: 24, h: 31 })}</span>`;
const R = {
  welcome: (st) => row({ icon: 'video', title: 'Welcome video', meta: 'A quick welcome from Mia · 2:14', source: sourceTag('drive', 'Google Drive'), state: st, thumb: welcomeThumb }),
  checklist: (st, last) => row({ icon: 'list', tint: '#ECEAF5', iconColor: '#4B3F7A', title: 'Preparation checklist', meta: '6 items · your client can tick them off', source: sourceTag('drive', 'Google Docs'), state: st, last }),
  guide: (st) => row({ icon: 'doc', title: 'First Home Buyer Guide', meta: 'PDF · 18 pages', source: sourceTag('canva', 'Canva'), thumb: guideThumb, state: st }),
  resources: (st) => row({ icon: 'link', title: 'Useful resources', meta: '3 links · grants, stamp duty, borrowing power', state: st }),
  book: (st) => row({ icon: 'calendar', tint: 'var(--sage)', iconColor: 'var(--sage-ink)', title: 'Book a consultation', meta: '30-minute call', source: sourceTag('link', 'cal.harbourline.au'), state: st, last: true }),
};

const editorMain = ({ dragging = true, live = false } = {}) => `
  <main style="flex:1;background:var(--canvas);display:flex;flex-direction:column;overflow:hidden;min-width:0">
    <header style="height:52px;flex-shrink:0;display:flex;align-items:center;gap:10px;padding:0 14px 0 20px;background:rgba(255,255,255,.82);backdrop-filter:blur(20px);box-shadow:0 0.5px 0 rgba(0,0,0,.12)">
      <span class="t-h">First Home Buyer Guide</span>
      ${live ? '<span class="pill pill-sage"><span class="dot"></span>Shared</span>' : '<span class="pill pill-neutral">Draft</span>'}
      <span class="t-xs faint">Saved</span>
      <div style="margin-left:auto;display:flex;align-items:center;gap:6px">
        <div style="display:flex;margin-right:8px">${['MC', 'JT'].map((n, i) => `<span style="width:28px;height:28px;border-radius:50%;background:${i ? '#C9D6CF' : '#D7CBB9'};color:#14304A;font-size:11px;font-weight:600;display:grid;place-items:center;box-shadow:0 0 0 2px #fff;margin-left:${i ? -5 : 0}px">${n}</span>`).join('')}</div>
        <span class="btn btn-tinted">${I.eye(15)} Preview</span>
        <span class="btn btn-primary" style="padding:0 16px">Share</span>
      </div>
    </header>
    <div style="flex:1;display:flex;min-height:0">
      <section style="flex:1;overflow:hidden;padding:40px 48px 0 56px;min-width:0">
        <div style="max-width:620px;margin:0 auto">
          <div class="t-xs faint" style="display:flex;align-items:center;gap:6px;font-weight:500">${I.sparkle(12)} First home buyers template</div>
          <h1 style="font-size:30px;line-height:36px;font-weight:700;letter-spacing:-.028em;margin-top:10px">First Home Buyer Guide</h1>
          <div style="display:flex;align-items:center;gap:8px;margin-top:10px">
            <span class="pill" style="background:var(--surface);box-shadow:var(--shadow-hairline);color:var(--ink);height:24px">For Sam &amp; Priya Kumar</span>
            <span class="t-xs faint">5 sections · about 6 minutes for your client</span>
          </div>
          <div class="t-xs faint" style="margin:30px 0 8px 14px;font-weight:600">Sections</div>
          <div class="group" style="overflow:visible">
            ${R.welcome('selected')}
            ${R.guide('')}
            ${dragging
              ? `<div style="position:relative;height:62px;background:repeating-linear-gradient(135deg,transparent 0 6px,rgba(0,0,0,.025) 6px 12px);box-shadow:inset 0 0.5px 0 var(--separator),inset 0 -0.5px 0 var(--separator)">
                   <div style="position:absolute;left:-6px;right:-10px;top:-6px;border-radius:14px;background:#fff;box-shadow:var(--shadow-lift);transform:rotate(-.5deg) scale(1.015)">${R.checklist('lifted', true)}</div></div>`
              : R.checklist('', false)}
            ${R.resources(dragging ? '' : 'hover')}
            ${R.book('')}
          </div>
          <div style="display:flex;align-items:center;gap:10px;margin-top:12px;height:44px;padding:0 14px;border-radius:14px;color:var(--evergreen);background:rgba(31,74,61,.06)">
            ${I.plus(15)}<span class="t-sm" style="flex:1;font-weight:500">Add from Drive, Canva, a link or your computer</span><span class="kbd">/</span>
          </div>
        </div>
      </section>
      <aside style="width:452px;flex-shrink:0;background:#EEEEF1;box-shadow:inset 0.5px 0 0 rgba(0,0,0,.10);display:flex;flex-direction:column;align-items:center;padding:14px 0 0">
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:0 16px">
          <span class="t-xs muted" style="font-weight:600">Client view</span>
          <div style="display:flex;padding:2px;border-radius:9px;background:var(--fill-2)">
            <span style="height:24px;width:34px;border-radius:7px;display:grid;place-items:center;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.10),0 0 0 0.5px rgba(0,0,0,.04)">${I.mobile(14)}</span>
            <span style="height:24px;width:34px;border-radius:7px;display:grid;place-items:center;color:var(--ink-3)">${I.monitor(14)}</span>
          </div>
        </div>
        <div style="margin-top:16px;width:312px;height:676px;border-radius:40px;overflow:hidden;box-shadow:0 0 0 7px #1D1D1F,0 0 0 8px #48484A,0 30px 60px -20px rgba(0,0,0,.35)">
          <div style="transform:scale(.8);transform-origin:0 0">${clientScreenTop()}</div>
        </div>
      </aside>
    </div>
  </main>`;

const app = (inner, overlay = '') => `
  <div style="width:1440px;height:900px;display:flex;background:var(--canvas);position:relative;overflow:hidden">${inner}${overlay}</div>`;

/* ---------- Asset picker (sheet) ---------- */
const tile = ({ name, meta, kind = 'guide', sel = false, warn = false, title }) => `
  <div style="min-width:0;padding:6px">
    <div style="position:relative;height:118px;border-radius:10px;background:${kind === 'video' ? '#1D3A54' : kind === 'photo' ? 'linear-gradient(160deg,#C8B79F,#8E7A63)' : '#F0F0F2'};display:grid;place-items:center;overflow:hidden;${sel ? 'box-shadow:0 0 0 2.5px var(--evergreen)' : 'box-shadow:inset 0 0 0 0.5px rgba(0,0,0,.08)'}">
      ${kind === 'video' ? poster({ w: 172, h: 118, r: 10, big: false, label: title || '' }) : kind === 'photo' ? `<div style="position:absolute;inset:0;background:radial-gradient(70% 60% at 30% 30%,rgba(255,245,225,.55),transparent),linear-gradient(0deg,rgba(60,48,36,.45),transparent 50%)"></div><div style="position:absolute;left:18%;right:18%;bottom:0;height:52%;background:#EDE3D3;clip-path:polygon(0 35%,50% 0,100% 35%,100% 100%,0 100%)"></div>` : docPage({ w: 72, h: 92, title: title || name, tone: kind })}
      ${sel ? `<span style="position:absolute;right:8px;bottom:8px;width:22px;height:22px;border-radius:50%;background:var(--evergreen);color:#fff;display:grid;place-items:center;box-shadow:0 0 0 2px #fff">${I.check(13)}</span>` : ''}
      ${warn ? `<span class="pill pill-amber" style="position:absolute;left:8px;bottom:8px;height:20px;font-size:11px">${I.lock(11)} Only you</span>` : ''}
    </div>
    <div class="t-sm" style="font-weight:500;margin-top:8px;padding:0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${name}</div>
    <div class="t-xs faint" style="padding:0 2px;margin-top:1px">${meta}</div>
  </div>`;

const picker = () => `
  <div style="position:absolute;inset:0;background:var(--scrim)"></div>
  <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:960px;height:652px;background:var(--surface);border-radius:20px;box-shadow:var(--shadow-pop);display:flex;overflow:hidden">
    <nav style="width:212px;flex-shrink:0;padding:14px 10px;background:#F2F2F5;box-shadow:inset -0.5px 0 0 rgba(0,0,0,.10);display:flex;flex-direction:column;gap:1px">
      <div class="t-h" style="padding:2px 8px 12px">Add content</div>
      ${[['clock', 'Recent'], ['drive', 'Google Drive', 1], ['canva', 'Canva'], ['library', 'DocHome library'], ['upload', 'From computer'], ['link', 'Paste a link']].map(([ic, t, on]) => navRow(ic, t, on)).join('')}
      <div style="margin-top:auto;padding:12px;border-radius:12px;background:#fff;box-shadow:var(--shadow-hairline)">
        <div class="t-xs" style="font-weight:600">Files stay where they are</div>
        <div class="t-xs muted" style="margin-top:3px">DocHome shows a live preview. Edit in Drive or Canva and your page updates.</div>
      </div>
    </nav>
    <section style="flex:1;display:flex;flex-direction:column;min-width:0">
      <div style="display:flex;align-items:center;gap:10px;padding:14px 16px 0 18px">
        <div style="flex:1;display:flex;align-items:center;gap:8px;height:32px;padding:0 10px;border-radius:10px;background:var(--fill-1)" class="muted">${I.search(14)}<span class="t-sm">Search Drive, Canva and your library</span></div>
        <span style="width:28px;height:28px;border-radius:50%;background:var(--fill-1);display:grid;place-items:center;color:var(--ink-2)">${I.x(13)}</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;padding:14px 18px 6px">
        <span class="t-sm faint">Google Drive</span><span class="icon-faint">${I.right(12)}</span><span class="t-sm faint">Client resources</span><span class="icon-faint">${I.right(12)}</span><span class="t-sm" style="font-weight:600">First home buyers</span>
        <div style="margin-left:auto;display:flex;padding:2px;border-radius:9px;background:var(--fill-2)">${['All', 'Documents', 'Videos', 'Images'].map((t, i) => `<span style="height:24px;padding:0 10px;border-radius:7px;display:flex;align-items:center;font-size:12px;font-weight:${i === 0 ? 600 : 500};${i === 0 ? 'background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.10),0 0 0 0.5px rgba(0,0,0,.04)' : 'color:var(--ink-2)'}">${t}</span>`).join('')}</div>
      </div>
      <div style="flex:1;padding:4px 12px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;align-content:start">
        ${tile({ name: 'Welcome — Sam & Priya.mp4', meta: 'Video · 2:14 · Edited today', kind: 'video', sel: true, title: 'Hello, Sam' })}
        ${tile({ name: 'Preparation checklist', meta: 'Google Doc · Edited 2d ago', kind: 'sheet', sel: true, title: 'Before we meet' })}
        ${tile({ name: 'First Home Buyer Guide 2026', meta: 'PDF · 18 pages' })}
        ${tile({ name: 'Rate comparison — internal', meta: 'Google Sheet · Only you', kind: 'sheet', warn: true, title: 'Rates Q4' })}
        ${tile({ name: 'Grant summary flyer', meta: 'Canva design · 2 pages', kind: 'canva', title: 'Grants for first buyers' })}
        ${tile({ name: 'Suburb snapshot — Bayswater', meta: 'Image · 2400 × 1600', kind: 'photo' })}
        ${tile({ name: 'Settlement timeline', meta: 'PDF · 4 pages', title: 'From offer to keys' })}
        ${tile({ name: 'Lender policy notes', meta: 'Google Doc · Only you', kind: 'sheet', warn: true, title: 'Policy notes' })}
      </div>
      <div style="height:62px;flex-shrink:0;display:flex;align-items:center;gap:10px;padding:0 16px 0 18px;box-shadow:0 -0.5px 0 rgba(0,0,0,.10)">
        <span class="t-sm"><b style="font-weight:600">2 selected</b> <span class="muted">· Welcome video, Preparation checklist</span></span>
        <div style="margin-left:auto;display:flex;gap:8px"><span class="btn btn-tinted">Cancel</span><span class="btn btn-primary">Add 2 items</span></div>
      </div>
    </section>
  </div>`;

/* ---------- Quick share (popover with grouped rows) ---------- */
const sw = (on) => `<span style="width:38px;height:23px;border-radius:999px;padding:2px;background:${on ? 'var(--evergreen)' : 'var(--fill-2)'};box-shadow:${on ? 'none' : 'inset 0 0 0 1px var(--control-border)'};display:flex;justify-content:${on ? 'flex-end' : 'flex-start'}"><span style="width:19px;height:19px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.18),0 0 0 0.5px rgba(0,0,0,.04)"></span></span>`;
const setRow = (ic, t, right, last) => `<div style="position:relative;display:flex;align-items:center;gap:10px;height:44px;padding:0 12px"><span style="width:26px;height:26px;border-radius:7px;background:var(--fill-1);color:var(--ink-2);display:grid;place-items:center">${I[ic](14)}</span><span class="t-sm" style="flex:1;font-weight:500">${t}</span>${right}${last ? '' : sep(48)}</div>`;
const share = () => `
  <div style="position:absolute;right:14px;top:58px;width:400px;background:rgba(246,246,248,.96);backdrop-filter:blur(30px) saturate(180%);border-radius:16px;box-shadow:var(--shadow-pop);padding:16px">
    <div style="display:flex;align-items:center;justify-content:space-between">
      <div class="t-h">Share with Sam &amp; Priya</div>
      <span style="width:24px;height:24px;border-radius:50%;background:var(--fill-2);display:grid;place-items:center;color:var(--ink-2)">${I.x(12)}</span>
    </div>
    <div class="group" style="margin-top:14px;padding:4px;display:flex;align-items:center;gap:8px">
      <span style="padding-left:8px" class="icon-faint">${I.globe(14)}</span>
      <span class="t-sm" style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><span class="faint">harbourline.dochome.page/</span>sam-priya</span>
      <span class="btn" style="height:30px;background:var(--sage);color:var(--sage-ink);border-radius:8px;width:88px;font-weight:600">${I.check(13)} Copied</span>
    </div>
    <div style="display:flex;gap:8px;margin-top:8px">
      <span class="btn btn-secondary" style="flex:1">${I.message(14)} Copy with a message</span>
      <span class="btn btn-secondary" style="flex:1">${I.eye(14)} Open as client</span>
    </div>
    <div class="group" style="margin-top:14px">
      ${setRow('globe', 'Who can open', `<span class="t-sm muted" style="display:flex;align-items:center;gap:4px">Anyone with the link <span class="icon-faint">${I.updown(12)}</span></span>`)}
      ${setRow('clock', 'Link expires', `<span class="t-sm muted" style="display:flex;align-items:center;gap:4px">6 Jan 2027 <span class="icon-faint">${I.updown(12)}</span></span>`)}
      ${setRow('bell', 'Tell me when it’s opened', sw(true))}
      ${setRow('download', 'Allow downloads', sw(false), true)}
    </div>
    <div style="margin-top:12px;padding:12px;border-radius:14px;background:var(--selected-subtle);display:flex;gap:10px;align-items:flex-start;box-shadow:inset 0 0 0 0.5px rgba(31,74,61,.12)">
      <span style="color:var(--sage-ink);margin-top:1px">${I.shield(16)}</span>
      <div style="flex:1">
        <div class="t-sm" style="font-weight:600;color:var(--sage-ink)">Ready to share</div>
        <div class="t-xs muted" style="margin-top:2px">All 5 sections open without a sign-in. We fixed sharing on “Welcome video” in Google Drive.</div>
      </div>
    </div>
    <div style="margin-top:12px;display:flex;align-items:center;gap:8px;padding:0 4px">
      <span style="width:6px;height:6px;border-radius:50%;background:#3F8A68"></span>
      <span class="t-xs muted" style="flex:1">Opened 3 times · Sam, 2 hours ago on iPhone</span>
      <span class="t-xs" style="color:var(--danger);font-weight:600">Turn off link</span>
    </div>
  </div>
  <div style="position:absolute;left:50%;bottom:28px;transform:translateX(-50%);height:42px;padding:0 18px 0 12px;border-radius:999px;background:rgba(29,29,31,.88);backdrop-filter:blur(20px);color:#fff;display:flex;align-items:center;gap:10px;box-shadow:0 14px 30px -10px rgba(0,0,0,.45)">
    <span style="width:22px;height:22px;border-radius:50%;background:#3F8A68;display:grid;place-items:center">${I.check(12)}</span>
    <span class="t-sm" style="font-weight:600">Link copied</span><span class="t-sm" style="color:var(--on-inverse-muted)">Paste it in a text or email</span>
  </div>`;

/* ---------- Mobile composite ---------- */
const phoneFrame = (inner, label, sub) => `
  <figure style="display:flex;flex-direction:column;align-items:center;gap:18px">
    <div style="width:351px;height:760px;border-radius:50px;overflow:hidden;box-shadow:0 0 0 8px #1D1D1F,0 0 0 9px #48484A,0 40px 80px -30px rgba(0,0,0,.45)"><div style="transform:scale(.9);transform-origin:0 0">${inner}</div></div>
    <figcaption style="text-align:center"><div class="t-sm" style="font-weight:600">${label}</div><div class="t-xs muted" style="margin-top:2px">${sub}</div></figcaption>
  </figure>`;

/* ---------- Write files ---------- */
const page = (title, body, w = 1440, h = 900) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><link rel="stylesheet" href="../src/tokens.css"><style>html,body{width:${w}px;height:${h}px;overflow:hidden}</style></head><body>${body}</body></html>`;

const files = {
  '01-merchant-editor': page('DocHome · Merchant Editor', app(sidebar() + editorMain())),
  '02-asset-picker': page('DocHome · Unified Asset Picker', app(sidebar() + editorMain({ dragging: false }), picker())),
  '03-quick-share': page('DocHome · Quick Share', app(sidebar() + editorMain({ dragging: false, live: true }), share())),
  '04-mobile-client': page('DocHome · Mobile Client Presentation', `<div style="width:1440px;height:900px;background:#E8E8EC;display:flex;align-items:center;justify-content:center;gap:72px">${phoneFrame(clientScreenTop(), 'Arrive', 'Who sent it, why, and a welcome video')}${phoneFrame(clientScreenMiddle(), 'Review', 'Checklist and guide, readable on a phone')}${phoneFrame(clientScreenBooking(), 'Act', 'Book a call without leaving the page')}</div>`),
  '04a-mobile-arrive': page('Mobile · Arrive', clientScreenTop(), 390, 844),
  '04b-mobile-review': page('Mobile · Review', clientScreenMiddle(), 390, 844),
  '04c-mobile-book': page('Mobile · Book', clientScreenBooking(), 390, 844),
};
for (const [name, html] of Object.entries(files)) fs.writeFileSync(path.join(out, `${name}.html`), html.replace(/[ \t]+$/gm, ''));
console.log('wrote', Object.keys(files).length, 'files to', out);
