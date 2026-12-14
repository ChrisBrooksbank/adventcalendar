import { audio, tuneName } from './audio.js';
import { qualityPreference } from './look.js';
import { DAYS } from './days.js';

const motifs = ['❄️','🔥','⛄','🎄','👑','🎅','🎁','🛷','🌿','🔔','🦌','🍐','🕯️','⭐','🏮','🌍','👑','👼','🌟','🌠','🌙','🎺','🐑','✨'];
const $ = id => document.getElementById(id);
function append(parent, tag, text, cls='') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  parent.append(node);
  return node;
}
export function setupPanel({ giving, doors, found, canOpen, choose, replay, hasFinale }) {
  const panel = $('panel'), content = $('panel-content');
  function show(title) {
    $('panel-title').textContent = title;
    content.replaceChildren();
    panel.showModal();
    panel.scrollTop = 0;
  }
  function action(parent, label, fn) {
    const btn = append(parent,'button',label,'pill');
    btn.onclick = () => { panel.close(); fn(); };
  }
  function greeting() {
    show(giving.to ? 'For ' + giving.to : 'A Christmas card');
    append(content, 'div', [giving.greeting,giving.from && '— ' + giving.from].filter(Boolean).join('\n\n'), 'postcard');
    action(content,'Visit the house', () => audio.unlock());
  }
  $('book').onclick = () => {
    show('December scrapbook');
    if (giving?.greeting) action(content,'Read opening card',greeting);
    if (hasFinale()) action(content,'Replay Christmas Eve',replay);
    const select = append(content,'select','');
    select.setAttribute('aria-label','Choose a door');
    select.add(new Option('Choose a door…',''));
    const go = append(content,'button','Visit','pill');
    go.disabled = true;
    go.onclick = () => { panel.close(); choose(+select.value); };
    const pages = append(content,'div','');
    pages.id = 'pages';
    for (const day of [...doors].sort((a,b) => a.n-b.n)) {
      const n = day.n, open = day.opened && canOpen(n), def = DAYS[n-1];
      select.add(new Option('Door ' + n + (open ? ' · ' + def.t : canOpen(n) ? ' · ready' : ' · locked'),n));
      if (!open) continue;
      const card = append(pages,'article','','memory');
      append(card,'span',motifs[n-1],'art');
      append(card,'small',n + ' DECEMBER' + (found.has(n) ? '  ★' : ''));
      append(card,'h3',def.t);
      append(card,'p',def.s);
      if (giving?.notes[n-1]) append(card,'blockquote',[giving.notes[n-1],giving.from && '— '+giving.from].filter(Boolean).join('\n'));
      append(card,'p','♪ '+tuneName(n));
      action(card,'Revisit door '+n,()=>choose(n));
    }
    select.onchange = () => { go.disabled = !select.value; };
    if (!pages.childElementCount) append(pages,'p','Open a door to collect its illustrated story, music and any gift note here.');
  };
  $('settings').onclick = () => {
    show('House settings');
    content.innerHTML = `<label>Music<input type="range" id="music" max="100"></label>
      <label>Effects & wind<input type="range" id="effects" max="100"></label>
      <label>Graphics<select id="quality"><option value="">Auto</option><option value="0">Low</option><option value="1">Medium</option><option value="2">High</option></select></label>
      <button class="pill" id="apply">Apply graphics & reload</button>
      <p>Use the Scrapbook to choose a door by keyboard. Pinch or use the mouse wheel to zoom, then drag to explore the house.</p>`;
    $('music').value = audio.song*100;
    $('effects').value = audio.effects*100;
    for (const id of ['music','effects']) $(id).oninput = () => audio.levels($('music').value/100,$('effects').value/100);
    $('quality').value = new URLSearchParams(location.search).get('q') ?? qualityPreference() ?? '';
    $('apply').onclick = () => {
      const q = $('quality').value, url = new URL(location.href);
      url.searchParams.delete('q');
      try { localStorage.setItem('advent-quality',q); }
      catch { if (q) url.searchParams.set('q',q); }
      if (url.href === location.href) location.reload(); else location.replace(url);
    };
  };
  if (giving?.greeting) greeting();
  else if (!giving && /[#&]gift=/.test(location.hash)) {
    show('This gift link is incomplete');
    append(content,'p','Please ask the sender for the full link, including everything after #gift=. You can still explore the ordinary house.');
  }
}
