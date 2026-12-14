// Keep the house's touch gestures off the games' canvas handlers when a game is active.
export function explore(canvas, camera, active, button, centre) {
  const points = new Map();
  let x = 0, y = 0, moved = false;
  function setZoom(value) {
    centre();
    camera.zoom = value;
    camera.updateProjectionMatrix();
    button.hidden = value === 1;
  }
  function reset() { points.clear(); x = y = 0; setZoom(1); }
  button.onclick = reset;
  function constrain() {
    const limit = (v,r) => Math.max(-r,Math.min(r,v)), k = 1-1/camera.zoom;
    x = limit(x,28*k); y = limit(y,20*k);
  }
  // Anchor the zoom to the foreground characters and keep browser Ctrl+wheel available.
  canvas.addEventListener('wheel', e => {
    if (!active() || e.ctrlKey || !e.deltaY) return;
    e.preventDefault();
    const old = camera.zoom, delta = e.deltaY * (e.deltaMode ? 24 : 1);
    const next = Math.max(1,Math.min(5,old*Math.exp(-delta*0.0018)));
    const span = 2*(camera.position.z-7)*Math.tan(camera.fov*Math.PI/360);
    // Leave room below lawn-level subjects for the controls.
    const scale = span*(1/old-1/next)/innerHeight;
    x += (e.clientX-innerWidth/2)*scale;
    y -= (e.clientY-innerHeight/2)*scale*1.18;
    setZoom(next);
    constrain();
  },{passive:false});
  canvas.addEventListener('pointerdown', e => {
    if (!active() || e.button !== 0) return;
    if (!points.size) moved = false;
    points.set(e.pointerId,e);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    const prev = points.get(e.pointerId);
    if (!prev || !active()) return;
    const other = [...points.values()].find(p => p !== prev);
    if (other) {
      const dist = p => Math.max(1,Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY));
      setZoom(Math.min(5,Math.max(1,camera.zoom*dist(e)/dist(prev))));
      moved = true;
    } else if (camera.zoom > 1) {
      const scale = 2*camera.position.z*Math.tan(camera.fov*Math.PI/360)/(innerHeight*camera.zoom);
      x -= scale*(e.clientX-prev.clientX);
      y += scale*(e.clientY-prev.clientY);
      moved = true;
    }
    points.set(e.pointerId,e);
    constrain();
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(type,e => points.delete(e.pointerId));
  canvas.addEventListener('click', e => {
    if (moved && active()) { e.stopImmediatePropagation(); moved = false; }
  },true);
  return { reset, get x(){return x;}, get y(){return y;} };
}
