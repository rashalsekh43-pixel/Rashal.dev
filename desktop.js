function projectImage(p) {
  return ["brewtake", "influead"].includes(p.id)
    ? "assets/" + p.id + ".svg"
    : "images/" + p.id + ".webp";
}
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
const dock = $(".dock");
const icons = [
  [
    "Home",
    "#home",
    "#3cdfff",
    "#0078ff",
    '<path fill="#f5fbff" d="M34 0H64V64H32Q29 54 29 38H21Q24 15 34 0"/><path fill="none" stroke="#17294a" stroke-width="2.6" stroke-linecap="round" d="M13 18v6m34-6v6M11 42Q30 57 53 41"/>',
  ],
  [
    "About me",
    "#about",
    "#eff6ff",
    "#a4b5c6",
    '<circle cx="32" cy="32" r="29" fill="#fff"/><circle cx="32" cy="32" r="27" fill="#169aff"/>' +
      Array.from(
        { length: 32 },
        (_, i) =>
          '<path d="M32 7v' +
          (i % 2 ? 3 : 6) +
          '" stroke="white" transform="rotate(' +
          i * 11.25 +
          ' 32 32)"/>',
      ).join("") +
      '<path fill="white" d="M11 53L28 28L36 36Z"/><path fill="#f33" d="M53 11L28 28L36 36Z"/>',
  ],
  [
    "Projects",
    "#work",
    "#83dbff",
    "#1589eb",
    '<path fill="#e5faff" d="M5 17H23L30 22H59V49H5Z"/><rect x="4" y="25" width="56" height="28" rx="5" fill="#5fc5ff" stroke="#bdf1ff"/>',
  ],
  [
    "Photography",
    "#photos",
    "#fff",
    "#f7f7f7",
    Array.from(
      [
        "#ffac00",
        "#ff6721",
        "#fc204a",
        "#ae3bd3",
        "#394bfb",
        "#16c8eb",
        "#46d68a",
        "#c0de16",
      ],
      (c, i) =>
        '<ellipse cx="32" cy="17" rx="8" ry="14" fill="' +
        c +
        '" opacity=".81" transform="rotate(' +
        i * 45 +
        ' 32 32)"/>',
    ).join(""),
  ],
  [
    "Music",
    "#music",
    "#ff6683",
    "#ed0935",
    '<path fill="white" d="M23 16L48 11V42C48 52 32 53 33 44C33 39 39 39 44 37V23L27 27V48C27 57 11 59 12 50C12 45 18 45 23 43Z"/>',
  ],
  [
    "Instagram",
    "https://www.instagram.com/rashl.fr/",
    "#7b36d6",
    "#fe2859",
    '<circle r="62" cy="67" cx="6" fill="url(#ig)"/><g fill="none" stroke="white" stroke-width="4"><rect x="11" y="11" width="42" height="42" rx="13"/><circle cx="32" cy="32" r="10"/></g><circle fill="white" cx="45" cy="19" r="3"/>',
  ],
  [
    "Contact",
    "#contact",
    "#0974fa",
    "#51dbff",
    '<rect x="6" y="14" width="52" height="36" rx="5" fill="white"/><path d="M7 48L28 30H36L57 48M6 16L32 37L58 16" stroke="#35acff" fill="white" stroke-width="2"/>',
  ],
  [
    "Ask for résumé",
    "#resume",
    "#ffd36a",
    "#ce8341",
    '<path fill="#fff" d="M12 6H43L53 16V57H12Z"/><path fill="#ccc" d="M43 6V16H53"/><path stroke="#7d96b1" stroke-width="2" d="M18 20H37M18 27H46M18 34H46M18 41H46M18 48H35"/>',
  ],
];
dock.innerHTML = icons
  .map(
    ([title, url, a, b, art], i) =>
      `<a href="${url}" aria-label="${title}"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="grad${i}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>${i === 5 ? '<radialGradient id="ig"><stop stop-color="#ffec67"/><stop offset=".45" stop-color="#ff8e19"/><stop offset="1" stop-color="#f21c72" stop-opacity="0"/></radialGradient>' : ""}</defs><rect width="64" height="64" fill="url(#grad${i})"/>${art}<path d="M3 10Q30 -2 61 10" stroke="#fff" opacity=".25" fill="none"/></svg></a>`,
  )
  .join("");
dock.lastElementChild.onclick = (e) => {
  e.preventDefault();
  $("#resume").click();
};
const apps = all(".dock a");
$('.dock a[href="#music"]').onclick = (e) => {
  e.preventDefault();
  $("#vibeBtn").click();
};
dock.onpointermove = (e) => {
  if (e.pointerType !== "mouse" || reduced.matches) return;
  apps.forEach((a) => {
    let d =
      (e.clientX -
        dock.offsetLeft +
        dock.offsetWidth / 2 -
        a.offsetLeft -
        a.offsetWidth / 2) /
      a.offsetWidth;
    a.style.setProperty("--mag", 1 + 0.42 * Math.exp(-d * d * 0.9));
    a.style.translate = Math.sign(-d) * Math.min(1, Math.abs(d)) * 14 + "px 0";
  });
};
dock.onpointerleave = () => apps.forEach((a) => a.removeAttribute("style"));
$("#home").onpointermove = (e) => {
  if (!reduced.matches && e.pointerType === "mouse")
    $(".portrait").style.transform =
      "translateX(" + (e.clientX / innerWidth - 0.5) * 17 + "px)";
};
const audio = $("#retroAudio"),
  volume = $("#volume"),
  seek = $("#seek");
all("[data-click]").forEach(
  (b) => (b.onclick = () => $("#" + b.dataset.click).click()),
);
seek.oninput = () => {
  if (audio.duration) audio.currentTime = (audio.duration * seek.value) / 100;
};
audio.ontimeupdate = () =>
  (seek.value = (audio.currentTime / audio.duration) * 100 || 0);
try {
  volume.value = localStorage.volume ?? 0.8;
} catch {}
volume.oninput = () => {
  audio.volume = volume.value;
};
audio.onvolumechange = () => {
  volume.value = $("#retroVolume").value = audio.volume;
  try {
    localStorage.volume = audio.volume;
  } catch {}
};
volume.oninput();
function sync() {
  $("#toggle").textContent = audio.paused ? "▶" : "Ⅱ";
  $("#toggle").ariaLabel = audio.paused ? "Play track" : "Pause track";
  $("#vibeBtn b").textContent =
    $("#retroTrackTitle").textContent + " · " + $("#nowArtist").textContent;
}
audio.onpause = audio.onplay = audio.onloadstart = sync;
new MutationObserver(sync).observe($("#retroTrackTitle"), { childList: true });
function clock() {
  const now = new Date();
  $("#year").textContent = now.getFullYear();
  $("time").textContent =
    now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";
}
clock();
setInterval(clock, 1000);
const finder = $("#finder"),
  restore = $("#restore"),
  bar = $(".titlebar");
let currentProject = 0;
function openProject(i) {
  currentProject = (i + projects.length) % projects.length;
  const p = projects[currentProject];
  $(".titlebar strong").textContent = p.title;
  const details = p.live
    ? `<p>${p.description}</p><p class="project-stack">${p.stack}</p><p><a href="${p.live}" target="_blank" rel="noopener">${p.liveLabel ? "APK download page" : "Visit site"} ↗</a></p>`
    : '<p><a id="askBrew" href="#contact">Ask about Brewtake ↗</a></p>';
  $("#detail").innerHTML =
    `<a class="preview" href="${projectImage(p)}" target="_blank" rel="noopener"><img src="${projectImage(p)}" alt="${p.title} preview"></a>${details}`;
  if (!p.live)
    $("#askBrew").onclick = () => {
      finder.close();
      const message = $("#letter textarea");
      if (!message.value)
        message.value = "I’d like to know more about Brewtake.";
      message.dispatchEvent(new Event("input", { bubbles: true }));
    };
  restore.hidden = true;
  if (!finder.open) finder.showModal();
  finder.scrollTop = 0;
}
projects.forEach((p, i) => {
  const b = document.createElement("button");
  b.className = "folder";
  b.dataset.category = p.category;
  b.setAttribute("aria-label", p.title + " · " + p.category);
  b.setAttribute("aria-haspopup", "dialog");
  b.innerHTML = `<div><img src="${projectImage(p)}" alt="" loading="lazy"></div><span>${p.title}</span>`;
  b.onclick = () => openProject(i);
  $("#projects").append(b);
});
const [closeFinder, minimise, maximise] = all(".titlebar button");
closeFinder.onclick = () => finder.close();
minimise.onclick = () => {
  finder.close();
  restore.textContent = "▣ " + projects[currentProject].title;
  restore.hidden = false;
};
restore.onclick = () => openProject(currentProject);
maximise.onclick = () => finder.classList.toggle("full");
bar.onpointerdown = (e) => {
  if (e.target !== bar || innerWidth < 721 || finder.classList.contains("full"))
    return;
  bar.setPointerCapture(e.pointerId);
  const rect = finder.getBoundingClientRect(),
    dx = rect.x - e.clientX,
    dy = rect.y - e.clientY;
  bar.onpointermove = (m) =>
    (finder.style.translate =
      Math.min(innerWidth - rect.width, Math.max(0, m.clientX + dx)) -
      (innerWidth - rect.width) / 2 +
      "px " +
      (Math.min(innerHeight - rect.height, Math.max(0, m.clientY + dy)) -
        (innerHeight - rect.height) / 2) +
      "px");
  bar.onlostpointercapture = () => (bar.onpointermove = null);
};
function swipe(el, fn) {
  let x, y;
  el.ontouchstart = (e) => {
    x = e.touches[0].clientX;
    y = e.touches[0].clientY;
  };
  el.ontouchend = (e) => {
    const t = e.changedTouches[0];
    if (Math.abs(x - t.clientX) > 55 && Math.abs(y - t.clientY) < 45)
      fn(Math.sign(x - t.clientX));
  };
}
swipe($("#detail"), (d) => openProject(currentProject + d));
function route() {
  const id = { projects: "work", support: "music", more: "photos" }[
    location.hash.slice(1)
  ];
  if (id) document.getElementById(id).scrollIntoView();
}
route();
addEventListener("hashchange", route);
finder.addEventListener("keydown", (e) => {
  if (["ArrowLeft", "ArrowRight"].includes(e.key))
    openProject(currentProject + (e.key === "ArrowLeft" ? -1 : 1));
});
finder.addEventListener("close", () => {
  if (projects.some((p) => p.id === location.hash.slice(1)))
    history.replaceState(null, "", "#work");
  finder.style.translate = "";
});
function deepLink() {
  const key = location.hash.slice(1),
    i = projects.findIndex((p) => p.id === key);
  if (i >= 0) openProject(i);
  else if (finder.open) finder.close();
  if (key === "skills") $("#skills").open = true;
}
deepLink();
addEventListener("hashchange", deepLink);
const reveal = new IntersectionObserver((entries) => {
  for (const entry of entries)
    if (entry.isIntersecting) {
      if (!reduced.matches)
        entry.target.animate(
          [
            { opacity: 0.7, translate: "0 10px" },
            { opacity: 1, translate: "none" },
          ],
          { duration: 420, easing: "ease-out" },
        );
      reveal.unobserve(entry.target);
    }
});
all("section h2").forEach((el) => reveal.observe(el));
