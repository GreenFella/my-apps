// Miller cylindrical coordinates, in thousandths of a degree. Each atlas entry
// contains an SVG path and, for quiz countries, an inland pin and framing box.
// Small countries can also have a higher-resolution outline for the inset.
const world = 360000;
const frames = {
  // West, north, east, south in projected coordinates, then minimum focus width.
  europe: [-26, -87, 48, -36, 27],
  'north-america': [-169, -110, -51, -6, 36],
  'south-america': [-84, -14, -33, 63, 42],
  asia: [24, -68, 147, 12, 39],
  africa: [-26, -42, 59, 38, 40],
  oceania: [111, -13, 209, 52, 70],
  caribbean: [-86, -28, -58, -9, 12],
};

let atlas;
function loadAtlas() {
  atlas ??= fetch(new URL('../assets/map-shapes.json', import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error('Map unavailable');
      return response.json();
    })
    .then(data => {
      for (const item of Object.values(data)) {
        item[0] = new Path2D(item[0]);
        if (item[3]) item[3] = new Path2D(item[3]);
      }
      return data;
    })
    .catch(error => {
      atlas = null;
      throw error;
    });
  return atlas;
}

// Fit the selected country with its neighbors. Keep remote territories on the
// map, but don't zoom out to include e.g. both Paris and French Guiana.
function camera(region, item, w, h, zoom) {
  const [, pin, bounds] = item;
  const [west, north, east, south, minWidth] = frames[region];
  const offset = region === 'oceania' && pin[0] < 0 ? world : 0;
  const px = pin[0] + offset, py = pin[1];
  let [x0, y0, x1, y1] = bounds;
  x0 += offset;
  x1 += offset;
  if (zoom < 0) {
    x0 = Math.min(west * 1000, x0);
    x1 = Math.max(east * 1000, x1);
    y0 = Math.min(north * 1000, y0);
    y1 = Math.max(south * 1000, y1);
  }
  const fit = Math.min((w - 42) / (x1 - x0), (h - 78) / (y1 - y0));
  const base = Math.min(fit * .83, w / (minWidth * 1000));
  const scale = zoom < 0 ? Math.min(fit, base * 1.15) : base * 2 ** zoom;
  const cx = zoom > 0 ? px : (x0 + x1) / 2;
  const cy = zoom > 0 ? py : (y0 + y1) / 2;
  // Reserve space for the pin above the location and the controls below it.
  const x = Math.min(w - 22, Math.max(22, w / 2 + (px - cx) * scale));
  const y = Math.min(h - 49, Math.max(39, h / 2 - 5 + (py - cy) * scale));
  return { scale, left: x - px * scale, top: y - py * scale, x, y, zoom };
}

// Show the shape at a readable scale while keeping the surrounding map visible.
// For widely scattered islands the inset shows the group nearest the pin.
function inset(ctx, shape, w, h, x, y) {
  const radius = Math.min(47, w * .135, h * .18);
  const cx = x < w / 2 ? w - radius - 12 : radius + 12;
  const cy = radius + 12;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(x, y);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#86391fcc';
  ctx.setLineDash([3, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.shadowColor = '#224b6640';
  ctx.shadowBlur = 12;
  ctx.fillStyle = 'white';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.translate(cx, cy);
  const scale = radius / 610;
  ctx.scale(scale, scale);
  ctx.lineWidth = 2.6 / scale;
  ctx.fillStyle = '#ff8651';
  ctx.strokeStyle = '#b94220';
  ctx.stroke(shape);
  // Thin atolls still need a visible interior on narrow screens.
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 1.4 / scale;
  ctx.stroke(shape);
  ctx.fill(shape, 'evenodd');
  ctx.restore();
}

function grid(ctx, w, h, { left, top, scale }) {
  const step = [1, 2, 5, 10, 15, 30].find(n => n * 1000 * scale >= 36) || 30;
  ctx.beginPath();
  for (let x = left % (step * 1000 * scale); x < w; x += step * 1000 * scale) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let lat = -90 + step; lat < 90; lat += step) {
    const y = top - scale * 1000 * Math.asinh(Math.tan(lat * Math.PI / 225)) * 225 / Math.PI;
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.lineWidth = .75;
  ctx.strokeStyle = '#8ac1ce75';
  ctx.stroke();
}

function paint(ctx, data, code, w, h, view) {
  const { scale, left, top, x, y } = view;
  const water = ctx.createLinearGradient(0, 0, w, h);
  water.addColorStop(0, '#d8eff8');
  water.addColorStop(1, '#a7dbeb');
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, w, h);
  grid(ctx, w, h, view);

  // Repeat across the date line so Fiji, Kiribati and Russia remain continuous.
  const first = Math.floor(-left / (world * scale) + .5);
  const last = Math.floor((w - left) / (world * scale) + .5);
  for (let copy = first; copy <= last; copy++) {
    ctx.save();
    ctx.translate(left + copy * world * scale, top);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1 / scale;
    ctx.fillStyle = '#fffdf0';
    ctx.strokeStyle = '#94aca6';
    for (const [key, [path]] of Object.entries(data)) {
      if (key === 'lakes' || key === code) continue;
      ctx.fill(path, 'evenodd');
      ctx.stroke(path);
    }
    const [target] = data[code];
    ctx.fillStyle = '#ff8651';
    ctx.fill(target, 'evenodd');
    ctx.strokeStyle = '#b94220';
    ctx.lineWidth = 1.65 / scale;
    ctx.stroke(target);
    ctx.fillStyle = '#b4dfef';
    ctx.fill(data.lakes[0], 'evenodd');
    ctx.restore();
  }

  if (data[code][3] && view.zoom === 0) inset(ctx, data[code][3], w, h, x, y);

  // A constant-size marker keeps tiny islands and enclaves playable.
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#d44321';
  ctx.shadowColor = '#4e352c55';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  const pin = new Path2D('M0 -2C-3 -6 -12 -14 -12 -21A12 12 0 0 1 12 -21C12 -14 3 -6 0 -2Z');
  ctx.fill(pin);
  ctx.shadowColor = 'transparent';
  ctx.stroke(pin);
  ctx.fillStyle = 'white';
  ctx.beginPath();
  ctx.arc(0, -21, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function mountMap(container, region, code) {
  const canvas = container.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const [toggle, minus, plus] = container.querySelectorAll('button');
  const notice = container.querySelector('.mq-loading');
  let data, stopped = false, zoom = 0;
  function render() {
    if (!data || stopped || !canvas.clientWidth) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.scale(ratio, ratio);
    paint(ctx, data, code, w, h, camera(region, data[code], w, h, zoom));
    toggle.lastElementChild.textContent = zoom === 0 ? 'Region' : 'Focus';
    minus.disabled = zoom < 0;
    plus.disabled = zoom === 5;
  }
  toggle.onclick = () => { zoom = zoom === 0 ? -1 : 0; render(); };
  minus.onclick = () => { zoom--; render(); };
  plus.onclick = () => { zoom++; render(); };
  const observer = new ResizeObserver(render);
  observer.observe(canvas);
  loadAtlas().then(result => {
    if (stopped) return;
    data = result;
    render();
    notice.hidden = true;
  }).catch(() => {
    if (!stopped) notice.textContent = 'Map unavailable. Reopen this region when online.';
  });
  return () => { stopped = true; observer.disconnect(); };
}
