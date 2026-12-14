// Keep the house's touch gestures off the games' canvas handlers when a game is active.
export function explore(canvas, camera, active, button) {
  const points = new Map();
  let x = 0, y = 0, moved = false;
  function setZoom(value) {
    camera.zoom = value;
    camera.updateProjectionMatrix();
    button.hidden = value === 1;
  }
  function reset() { points.clear(); x = y = 0; setZoom(1); }
  button.onclick = reset;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !active()) return;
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
      setZoom(Math.min(3,Math.max(1,camera.zoom*dist(e)/dist(prev))));
      moved = true;
    } else if (camera.zoom > 1) {
      const scale = 2*camera.position.z*Math.tan(camera.fov*Math.PI/360)/(innerHeight*camera.zoom);
      x -= scale*(e.clientX-prev.clientX);
      y += scale*(e.clientY-prev.clientY);
      moved = true;
    }
    points.set(e.pointerId,e);
    const limit = (v,r) => Math.max(-r,Math.min(r,v)), k = 1-1/camera.zoom;
    x = limit(x,18*k); y = limit(y,16*k);
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(type,e => points.delete(e.pointerId));
  canvas.addEventListener('click', e => {
    if (moved && active() && e.pointerType !== 'mouse') { e.stopImmediatePropagation(); moved = false; }
  },true);
  return { reset, get x(){return x;}, get y(){return y;} };
}
