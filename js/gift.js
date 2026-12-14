// Make it a gift: a giver writes a note behind any of the 24 doors, and the whole calendar travels in the link's #hash.
// The hash never reaches a server, so the notes stay between the giver and whoever they send the link to.
const MAX_NOTE = 280, MAX_NAME = 40;

const b64u = {
  enc: (bytes) => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec: (str) => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, (c) => c.charCodeAt(0)); },
};
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }

const clean = (s, n) => String(s ?? '').replace(/\s+$/g, '').slice(0, n);
export function normalise(g) {
  const notes = Array.from({ length: 24 }, (_, i) => clean(g?.notes?.[i], MAX_NOTE));
  const theme = ['forest','berry'].includes(g?.theme) ? g.theme : 'gold';
  return { theme, greeting: clean(g?.greeting, MAX_NOTE), to: clean(g?.to, MAX_NAME).trim(), from: clean(g?.from, MAX_NAME).trim(), notes };
}

// v1: '1' + base64url(deflate-raw(JSON)); trailing empty notes are trimmed to keep links short
export async function encodeGift(g) {
  const { to, from, notes, greeting, theme } = normalise(g); let last = notes.length; while (last && !notes[last - 1]) last--;
  const bytes = new TextEncoder().encode(JSON.stringify({ to, from, notes: notes.slice(0, last), greeting: greeting || undefined, theme: theme === 'gold' ? undefined : theme }));
  return '1' + b64u.enc(await pipe(bytes, new CompressionStream('deflate-raw')));
}
export async function decodeGift(code) {
  if (!code || code[0] !== '1') return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(await pipe(b64u.dec(code.slice(1)), new DecompressionStream('deflate-raw'))));
    if (!Array.isArray(data?.notes)) return null;
    const g = normalise(data);
    return g.greeting || g.notes.some(Boolean) ? g : null;
  } catch { return null; }
}

// a short, stable fingerprint of a gift, so each gift link keeps its own progress
export function giftId(code) { let h = 2166136261; for (let i = 0; i < code.length; i++) { h ^= code.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

export async function readGift(hash = location.hash) {
  const m = hash.match(/[#&]gift=([\w-]+)(?:&|$)/); if (!m) return null;
  const g = await decodeGift(m[1]); return g && { ...g, id: giftId(m[1]) };
}

// ---------- the giver's workshop ----------
export function giftMaker({ onOpen, onClose, preset } = {}) {
  const el = document.createElement('dialog'); el.id = 'gift'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'gift-h'); el.hidden = true;
  el.innerHTML = `<form class="gift-card" novalidate>
    <button type="button" class="gift-x" aria-label="Close">×</button>
    <h2 id="gift-h">Make it a gift</h2>
    <p class="gift-lede">Write a little note behind any door. Each one stays hidden until its day in December, and appears beside that door’s world when it opens. Leave a door blank and it simply keeps its usual story.</p>
    <div class="gift-names">
      <label>For <input name="to" maxlength="${MAX_NAME}" placeholder="Mia" autocomplete="off"></label>
      <label>Signed <input name="from" maxlength="${MAX_NAME}" placeholder="Love, Grandma" autocomplete="off"></label>
    </div>
    <div class="gift-names">
      <label>Decoration<select name="theme"><option value="gold">Candlelight</option><option value="forest">Winter pine</option><option value="berry">Holly berry</option></select></label>
      <label>Opening card (optional)<textarea name="greeting" maxlength="280" rows="2" placeholder="Happy Christmas!"></textarea></label>
    </div>
    <p class="gift-hint"><span class="draft-status">Drafts save on this device.</span> <button type="button" class="pill clear">Clear draft</button></p>
    <ol class="gift-notes">${Array.from({ length: 24 }, (_, i) => `<li><label><span>Door ${i + 1}</span><textarea name="n${i + 1}" rows="2" maxlength="${MAX_NOTE}" placeholder="${i === 23 ? 'Christmas Eve…' : ''}"></textarea></label><button type="button" class="pill preview" aria-label="Preview door ${i + 1}">Preview</button><div class="postcard" hidden></div></li>`).join('')}</ol>
    <div class="gift-foot">
    <div class="gift-out" hidden>
      <label>Your gift link <input name="link" readonly></label>
      <p class="gift-hint">Send this link to them. It works best on a phone or computer with a modern browser. Anyone with the link can read the notes. Keep a copy and clear your local draft on shared devices. <a class="gift-try" target="_blank" rel="noopener">Try it as Christmas Eve ↗</a></p>
      <div class="qr"></div>
    </div>
    <div class="gift-row"><button type="submit" class="pill">🎁 Create the gift link</button><button type="button" class="pill gift-copy" hidden>Copy link</button></div></div>
  </form>`;
  document.body.appendChild(el);
  const f = el.querySelector('form'), out = el.querySelector('.gift-out'), copy = el.querySelector('.gift-copy'), link = f.elements.link, tryIt = el.querySelector('.gift-try');
  const draftKey = 'advent-gift-draft', hint = f.querySelector('.draft-status');
  try { preset ??= JSON.parse(localStorage.getItem(draftKey)); } catch { /* unavailable */ }
  if (preset) {
    preset = normalise(preset);
    f.elements.greeting.value = preset.greeting;
    f.elements.theme.value = preset.theme;
    f.elements.to.value = preset.to; f.elements.from.value = preset.from; preset.notes.forEach((t, i) => { f.elements['n' + (i + 1)].value = t; }); }
  const read = () => normalise(Object.fromEntries([...new FormData(f), ['notes', Array.from({length:24}, (_, i) => f.elements['n'+(i+1)].value)]]));
  const previews = [...f.querySelectorAll('.preview')];
  function refresh() {
    const g = read();
    previews.forEach((btn,i) => {
      const card = btn.nextElementSibling;
      if (card.hidden) return;
      card.dataset.theme = g.theme;
      card.textContent = [g.notes[i] || 'No message yet', g.from && '— ' + g.from].filter(Boolean).join('\n');
    });
  }
  previews.forEach(btn => btn.onclick = () => {
    const card = btn.nextElementSibling;
    card.hidden = !card.hidden;
    btn.textContent = card.hidden ? 'Preview' : 'Hide preview';
    refresh();
  });
  let revision = 0;
  f.querySelector('.clear').onclick = () => {
    if (!confirm('Clear your draft and all its notes from this device?')) return;
    f.reset(); revision++; refresh(); out.hidden = copy.hidden = true;
    try { localStorage.removeItem(draftKey); hint.textContent = 'Draft cleared.'; } catch { hint.textContent = 'Could not clear saved draft.'; }
  };
  let last = null;
  const close = () => { if (el.hidden) return; el.close(); el.hidden = true; document.body.classList.remove('gifting'); last?.focus?.(); onClose?.(); };
  const open = () => { last = document.activeElement; el.hidden = false; el.showModal(); document.body.classList.add('gifting'); if (matchMedia('(pointer: coarse)').matches) { f.tabIndex = -1; f.focus({ preventScroll: true }); } else f.elements.to.focus(); onOpen?.(); }; // on a touch screen a focused field would throw the keyboard up over the form at once
  el.oncancel = e => { e.preventDefault(); close(); };
  f.addEventListener('input', () => {
    revision++; out.hidden = copy.hidden = true; refresh();
    try { localStorage.setItem(draftKey, JSON.stringify(read())); hint.textContent = 'Draft saved on this device.'; }
    catch { hint.textContent = 'Draft could not be saved on this device.'; }
  });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const g = read(), version = ++revision;
    if (!g.greeting && !g.notes.some((t) => t.trim())) { f.elements.n1.focus(); f.elements.n1.placeholder = 'Write at least one note…'; return; }
    const base = location.origin + location.pathname, code = await encodeGift(g);
    if (version !== revision) return;
    link.value = `${base}#gift=${code}`; tryIt.href = `${base}?date=${new Date().getFullYear()}-12-24#gift=${code}`;
    out.hidden = false; copy.hidden = !navigator.clipboard; link.select(); out.scrollIntoView({block:'start'});
    const qr = out.querySelector('.qr');
    qr.replaceChildren();
    try {
      const { default: makeQR } = await import('../vendor/qrcode.js');
      if (version !== revision) return;
      const code = makeQR(0, 'L');
      code.addData(link.value); code.make();
      const a = document.createElement('a'), img = new Image();
      a.download = 'advent-house.gif'; a.textContent = 'Download QR code for printing';
      img.alt = 'Scan to open this gift'; img.src = a.href = code.createDataURL(6,24);
      a.append(img); qr.append(a);
      out.scrollIntoView({block:'start'});
    } catch { if (version === revision) qr.textContent = 'QR code unavailable. For long messages, share the link directly.'; }
  };
  copy.onclick = async () => { try { await navigator.clipboard.writeText(link.value); copy.textContent = 'Copied ✓'; setTimeout(() => { copy.textContent = 'Copy link'; }, 1800); } catch { link.select(); } };
  el.querySelector('.gift-x').onclick = close;
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  return { open, close, get isOpen() { return !el.hidden; } };
}
