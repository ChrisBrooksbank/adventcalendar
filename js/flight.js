// Expert keeps the original flight model and record keys. The response scales
// the spring's natural frequency, keeping its damping ratio unchanged.
export const flights = {
  gentle: { name:'Gentle', speed:0.65, radius:1.8, drain:0.5, response:1.55, drift:0.25, assist:0.85 },
  normal: { name:'Normal', speed:0.85, radius:1.35, drain:0.85, response:1.23, drift:0.7, assist:0.4 },
  expert: { name:'Expert', speed:1, radius:1, drain:1, response:1, drift:1, assist:0 },
};

export function records(level, seed, score = 0) {
  const prefix = level === 'expert' ? 'advent-md-' : 'advent-md-' + level + '-';
  const bestKey = prefix+'best', dayKey = prefix+seed;
  let best = 0, night = 0;
  try {
    best = +localStorage.getItem(bestKey) || 0;
    night = +localStorage.getItem(dayKey) || 0;
    if (score > best) localStorage.setItem(bestKey,score);
    if (score > night) localStorage.setItem(dayKey,score);
  } catch { /* scores are optional in private browsing */ }
  return { best, night };
}

// The errors are measured at chimney height. Positive depth means the
// parcel would overshoot the chimney before falling to the opening.
export function missHint(side, depth) {
  if (Math.abs(side) > Math.abs(depth)) return side > 0 ? 'Too far left' : 'Too far right';
  return depth > 0 ? 'Too late' : 'Too early';
}

export function chooseFlight(seed, coarse, fly, back) {
  const dialog = document.getElementById('flight');
  const choice = () => dialog.querySelector('input:checked').value;
  function showBest() {
    const { best, night } = records(choice(),seed);
    document.getElementById('flight-best').textContent =
      'Tonight’s best ' + night.toLocaleString() + ' · All-time best ' + best.toLocaleString();
  }
  document.getElementById('flight-help').textContent = coarse
    ? 'Drag to steer. When the ring turns green, tap or use a second finger to drop.'
    : 'Steer with the mouse or arrow keys. When the ring turns green, click or press Space to drop.';
  const leave = () => { dialog.close(); back(); };
  dialog.oncancel = e => { e.preventDefault(); leave(); };
  document.getElementById('flight-close').onclick = leave;
  dialog.onchange = showBest;
  for (const practice of [false,true]) {
    document.getElementById(practice ? 'flight-practice' : 'flight-start').onclick = () => {
      dialog.close();
      fly(choice(),practice);
    };
  }
  showBest();
  dialog.showModal();
  dialog.querySelector('input:checked').focus({preventScroll:true});
  dialog.scrollTop = 0;
}
