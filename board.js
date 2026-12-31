// Original file, preview, description, initial x/y, print width, rotation.
const photos = [];
if (!photos.length) document.querySelector("#photos").classList.add("empty");
const board = $("#board"),
  layer = $("#canvas"),
  viewer = $("#viewer"),
  grid = $("#grid");
let x = 0,
  y = 0,
  z = 1,
  base = 1,
  active = 0,
  depth = 2,
  drag,
  pinch,
  positions = {};
try {
  positions = JSON.parse(localStorage.board || "{}") || {};
} catch {}
const clamps = (n, l, h) => Math.min(h, Math.max(l, n));
function showPhoto(i) {
  active = (i + photos.length) % photos.length;
  const [file, , alt] = photos[active];
  $("#viewer img").src = "prints/" + file + ".webp";
  $("#viewer img").alt = alt;
  $("#viewer span").textContent =
    alt + " · " + (active + 1) + " / " + photos.length;
  if (!viewer.open) viewer.showModal();
}
const [exitPhoto, prevPhoto, nextPhoto] = all("#viewer button");
exitPhoto.onclick = () => viewer.close();
prevPhoto.onclick = () => showPhoto(active - 1);
nextPhoto.onclick = () => showPhoto(active + 1);
viewer.onkeydown = (e) => {
  if (e.key === "ArrowRight") nextPhoto.click();
  if (e.key === "ArrowLeft") prevPhoto.click();
};
swipe(viewer, (d) => showPhoto(active + d));
const prints = photos.map(([file, preview, alt, l, t, w, r], i) => {
  const b = document.createElement("button");
  b.innerHTML = `<img loading="lazy" decoding="async" src="prints/${preview}.webp" alt="${alt}">`;
  const g = b.cloneNode(true);
  g.onclick = () => showPhoto(i);
  grid.append(g);
  b.style.cssText = `width:${w}px;--r:${r}deg;--pin:${["#fa1812", "#067bff", "#ffd803", "#23c246"][i % 4]}`;
  b.onclick = (e) => {
    if (!e.detail) showPhoto(i);
  };
  b.onfocus = () => {
    if (b.matches(":focus-visible")) {
      x = board.clientWidth / 2 - (b.offsetLeft + w / 2) * z;
      y = board.clientHeight / 2 - (b.offsetTop + b.offsetHeight / 2) * z;
      paint();
    }
  };
  layer.append(b);
  return b;
});
function paint() {
  const width = Math.max(
      1560,
      ...prints.map((b) => b.offsetLeft + b.offsetWidth + 40),
    ),
    height = Math.max(
      1260,
      ...prints.map((b) => b.offsetTop + b.offsetHeight + 40),
    );
  x = clamps(x, Math.min(0, board.clientWidth - width * z), 0);
  y = clamps(y, Math.min(0, board.clientHeight - height * z), 0);
  layer.style.transform = "translate(" + x + "px," + y + "px) scale(" + z + ")";
  board.style.backgroundPosition = x + "px " + y + "px";
}
function layout() {
  base = board.clientWidth / (innerWidth <= 720 ? 940 : 1180);
  z = base;
  x = y = 0;
  prints.forEach((b, i) => {
    const [l, t] = positions[photos[i][0]] || photos[i].slice(3);
    b.style.left = l + "px";
    b.style.top = t + "px";
  });
  paint();
}
layout();
new ResizeObserver(layout).observe(board);
function zoom(r, a = board.clientWidth / 2, b = board.clientHeight / 2) {
  const next = clamps(z * r, base * 0.65, base * 3.6);
  x = a - ((a - x) * next) / z;
  y = b - ((b - y) * next) / z;
  z = next;
  paint();
}
$("#reset").onclick = () => {
  positions = {};
  try {
    localStorage.removeItem("board");
  } catch {}
  layout();
};
$("#plus").onclick = () => zoom(1.25);
$("#minus").onclick = () => zoom(0.8);
$("#gallery").onclick = (e) => {
  grid.hidden = !grid.hidden;
  e.target.textContent = grid.hidden ? "open gallery ↗" : "close gallery ×";
  e.target.setAttribute("aria-expanded", !grid.hidden);
  if (!grid.hidden) grid.scrollIntoView({ block: "nearest" });
};
board.onwheel = (e) => {
  if (!e.ctrlKey && innerWidth <= 720) return;
  if (
    !e.ctrlKey &&
    ((z >= base * 3.6 && e.deltaY < 0) || (z <= base * 0.65 && e.deltaY > 0))
  )
    return;
  e.preventDefault();
  const r = board.getBoundingClientRect();
  zoom(Math.exp(-e.deltaY * 0.002), e.clientX - r.x, e.clientY - r.y);
};
const pointers = new Map();
function distance() {
  const [a, b] = pointers.values();
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}
board.onpointerdown = (e) => {
  board.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e);
  if (pointers.size > 1) {
    drag = null;
    pinch = distance();
    return;
  }
  const b = e.target.closest("button");
  if (b) b.style.zIndex = ++depth;
  drag = { b, x: b ? b.offsetLeft : x, y: b ? b.offsetTop : y, start: e };
};
board.onpointermove = (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, e);
  if (pointers.size === 2) {
    const d = distance();
    if (pinch) zoom(d / pinch);
    pinch = d;
    return;
  }
  if (!drag) return;
  const { start, b } = drag,
    dx = e.clientX - start.clientX,
    dy = e.clientY - start.clientY;
  if (Math.hypot(dx, dy) < 5 && !drag.moved) return;
  drag.moved = true;
  if (!b) {
    x = drag.x + dx;
    y = drag.y + dy;
    paint();
    return;
  }
  b.style.left = clamps(drag.x + dx / z, 20, 1540 - b.offsetWidth) + "px";
  b.style.top = clamps(drag.y + dy / z, 20, 1240 - b.offsetHeight) + "px";
};
board.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (drag?.b) {
    const b = drag.b,
      i = prints.indexOf(b);
    if (!drag.moved) showPhoto(i);
    else {
      positions[photos[i][0]] = [b.offsetLeft, b.offsetTop];
      try {
        localStorage.board = JSON.stringify(positions);
      } catch {}
    }
  }
  drag = null;
};
board.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  drag = null;
};
