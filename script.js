"use strict";

const projects = [
  { id: "brewtake", title: "Brewtake", category: "Enquire ↗" },
  {
    id: "influead",
    title: "Influead",
    category: "Creator campaigns",
    description:
      "A workspace for creators and brands. Campaign briefs, deliverables and payments sit together, with separate starting points for each side of a collaboration.",
    stack: "HTML, CSS, JavaScript, Vite, Supabase",
    live: "https://influead.pages.dev/",
  },
  {
    id: "moneta",
    title: "Moneta",
    category: "Personal finance",
    description:
      "Track spending, budgets and savings in a single dashboard. Moneta pairs transaction history with charts so you can see where your money goes.",
    stack: "JavaScript, Chart.js, Cloudflare Pages Functions, D1",
    live: "https://moneta-d4t.pages.dev/",
  },
  {
    id: "cloudlet",
    title: "Cloudlet",
    category: "Android file manager",
    description:
      "Cloudlet is an Android beta for organizing files in Telegram Saved Messages. Use the local demo to explore folders, star favorites and search by filename. Live Telegram sync is still unverified.",
    stack: "Android 8+, Telegram API, HTML, CSS, Cloudflare Workers",
    live: "https://cloudlet.rashalsekh43.workers.dev/",
    liveLabel: "Download page",
  },
  {
    id: "receipt",
    title: "Receipt Studio",
    category: "Receipt builder",
    description:
      "Build a receipt from a template, choose the fields you need and save the layout for next time. Offline storage keeps receipts available for printing and sharing.",
    stack: "HTML, CSS, JavaScript, Service Worker",
    live: "https://recipt-studio.pages.dev/",
  },
];
// ===== RETRO MUSIC PLAYER =====
(function () {
  const player = document.getElementById("retroPlayer");
  const vibeBtn = document.getElementById("vibeBtn");
  const closeBtn = document.getElementById("playerClose");
  const minBtn = document.getElementById("playerMinimise");
  const audio = document.getElementById("retroAudio");
  const playBtn = document.getElementById("retroPlay");
  const prevBtn = document.getElementById("retroPrev");
  const nextBtn = document.getElementById("retroNext");
  const shuffleBtn = document.getElementById("retroShuffle");
  const repeatBtn = document.getElementById("retroRepeat");
  const progress = document.getElementById("retroProgress");
  const volSlider = document.getElementById("retroVolume");
  const trackTitle = document.getElementById("retroTrackTitle");
  const curTime = document.getElementById("retroCurrent");
  const durTime = document.getElementById("retroDuration");
  const tracklist = document.getElementById("retroTracklist");
  if (!player || !vibeBtn || !audio) return;

  const tracks = [
    {
      name: "Naksha",
      artist: "Seedhe Maut",
      album: "SHAKTI",
      art: "assets/covers/shakti.webp",
      file: "Sm.music/Naksha(256k).mp3",
    },
    {
      name: "Champions",
      artist: "Seedhe Maut",
      album: "Lunch Break",
      art: "assets/covers/lunch.webp",
      file: "Sm.music/Champions(256k).mp3",
    },
    {
      name: "KODAK",
      artist: "King & Seedhe Maut",
      album: "KODAK",
      art: "assets/covers/kodak.webp",
      file: "Sm.music/KODAK___King___@SeedheMaut___MM___Official_Music_Video(256k).mp3",
    },
    {
      name: "TT / Shutdown",
      artist: "Seedhe Maut",
      album: "TT + SHUTDOWN",
      art: "assets/covers/tt.webp",
      file: "Sm.music/Seedhe_Maut_-_TT___Shutdown(256k).mp3",
    },
    {
      name: "Khatta Flow",
      artist: "Seedhe Maut & KR$NA",
      album: "Lunch Break",
      art: "assets/covers/lunch.webp",
      file: "Sm.music/Khatta_Flow_-_Seedhe_Maut_ft_KR$NA(256k).mp3",
    },
    {
      name: "Hola Amigo",
      artist: "KR$NA & Seedhe Maut",
      album: "Far From Over",
      art: "assets/covers/hola.webp",
      file: "Sm.music/KR$NA_ft._Seedhe_Maut_-_Hola_Amigo___Official_Music_Video(256k).mp3",
    },
    {
      name: "Raat Ki Rani",
      artist: "Seedhe Maut",
      album: "SHAKTI",
      art: "assets/covers/shakti.webp",
      file: "Sm.music/Seedhe_Maut_-_Raat_ki_Rani____Shakti____dl91(256k).mp3",
    },
    {
      name: "Luka Chippi",
      artist: "Seedhe Maut",
      album: "Lunch Break",
      art: "assets/covers/lunch.webp",
      file: "Sm.music/Luka_Chippi(256k).mp3",
    },
    {
      name: "SHUTDOWN",
      artist: "Seedhe Maut",
      album: "SHUTDOWN",
      art: "assets/covers/shutdown.webp",
      file: "Sm.music/SHUTDOWN(256k).mp3",
    },
    {
      name: "Akatsuki",
      artist: "Seedhe Maut",
      album: "Lunch Break",
      art: "assets/covers/lunch.webp",
      file: "Sm.music/Akatsuki(256k).mp3",
    },
    {
      name: "11K",
      artist: "Seedhe Maut",
      album: "11K",
      art: "assets/covers/11k.webp",
      file: "Sm.music/Seedhe_Maut_-_11K(256k).mp3",
    },
    {
      name: "Nanchaku",
      artist: "Seedhe Maut & MC Stan",
      album: "Nanchaku",
      art: "assets/covers/nanchaku.webp",
      file: "Sm.music/Nanchaku(256k).mp3",
    },
  ];
  let current = 0;
  let shuffled = false;
  let repeated = false;

  function fmt(s) {
    if (isNaN(s) || !isFinite(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = String(Math.floor(s % 60)).padStart(2, "0");
    return m + ":" + sec;
  }

  const get = (id) => document.getElementById(id);
  const fan = player.querySelector(".fan");
  const mini = document.querySelector(".miniStack");
  const panels = [...player.querySelectorAll("[data-panel]")];
  const cards = tracks.map((track, i) => {
    const card = document.createElement("button");
    card.className = track.artist.length > 18 ? "cover longArtist" : "cover";
    card.innerHTML = `<img alt="" draggable="false" src="${track.art}"><strong>${track.name}</strong><span>${track.artist}</span>`;
    card.onclick = () => {
      if (suppressClick) return;
      if (i === current) playBtn.click();
      else loadTrack(i, true);
    };
    fan.append(card);
    return card;
  });
  function selectPanel(id) {
    for (const trigger of panels) {
      const open = trigger.dataset.panel === id;
      trigger.setAttribute("aria-expanded", String(open));
      get(trigger.dataset.panel).hidden = !open;
    }
    if (id === "listPanel") updateTracklistActive();
  }
  panels.forEach((button) => {
    button.setAttribute("aria-controls", button.dataset.panel);
    button.onclick = () =>
      selectPanel(
        button.getAttribute("aria-expanded") === "true"
          ? null
          : button.dataset.panel,
      );
  });
  player.addEventListener("click", (e) => {
    if (!e.target.closest(".flyout,[data-panel]")) selectPanel(null);
  });
  player.addEventListener("cancel", (e) => {
    const open = panels.find((b) => b.getAttribute("aria-expanded") === "true");
    if (open) {
      e.preventDefault();
      selectPanel(null);
      open.focus();
    }
  });
  player.addEventListener("close", () => selectPanel(null));
  player.addEventListener("keydown", (e) => {
    if (get("collection").hidden || e.target.matches("input,textarea")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      loadTrack(
        (current + tracks.length + (e.key === "ArrowRight" ? 1 : -1)) %
          tracks.length,
        true,
      );
      if (fan.contains(e.target)) cards[current].focus({ preventScroll: true });
    }
  });
  let startX = null,
    suppressClick = false;
  fan.onpointerdown = (e) => {
    startX = e.clientX;
    suppressClick = false;
    e.target.setPointerCapture(e.pointerId);
  };
  fan.onpointerup = (e) => {
    if (startX !== null && Math.abs(startX - e.clientX) > 36) {
      suppressClick = true;
      loadTrack(
        (current + tracks.length + Math.sign(startX - e.clientX)) %
          tracks.length,
        true,
      );
      setTimeout(() => (suppressClick = false), 300);
    }
    startX = null;
  };
  fan.onpointercancel = () => (startX = null);
  function renderTrack() {
    const track = tracks[current];
    trackTitle.textContent = track.name;
    player.classList.toggle(
      "lightCover",
      track.art.endsWith("/tt.webp") || track.art.endsWith("/shutdown.webp"),
    );
    if (player.open && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
      player
        .querySelector(".artBackdrop")
        .animate([{ opacity: 0.58 }, { opacity: 1 }], {
          duration: 440,
          easing: "ease-out",
        });
    }
    if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.name,
        artist: track.artist,
        album: track.album,
        artwork: [{ src: track.art, sizes: "800x800", type: "image/webp" }],
      });
    }
    get("nowArtist").textContent = track.artist;
    get("release").textContent = track.album;
    get("credits").textContent = track.artist;
    get("nowArt").src = track.art;
    progress.style.setProperty("--elapsed", "0%");
    progress.setAttribute("aria-valuetext", "0:00");
    get("seek").value = 0;
    for (const el of [player, get("expandPlayer")])
      el.style.setProperty("--art", 'url("' + track.art + '")');
    mini.innerHTML = [-2, -1, 0, 1, 2]
      .map(
        (n) =>
          `<img alt="" data-pos="${n}" src="${tracks[(current + n + tracks.length) % tracks.length].art}">`,
      )
      .join("");
    cards.forEach((card, i) => {
      let offset = (i - current + tracks.length) % tracks.length;
      if (offset > tracks.length / 2) offset -= tracks.length;
      card.dataset.pos = Math.max(-3, Math.min(3, offset));
      card.inert = Math.abs(offset) > 2;
      card.setAttribute("aria-current", String(i === current));
      card.setAttribute(
        "aria-label",
        (i === current ? "Play or pause " : "Play ") +
          tracks[i].name +
          " by " +
          tracks[i].artist,
      );
    });
  }
  function buildTracklist() {
    tracks.forEach((t, i) => {
      const button = document.createElement("button");
      button.className = "retro-track";
      button.dataset.index = i;
      button.dataset.audio = t.file;
      button.dataset.artist = t.artist;
      button.innerHTML = `<img src="${t.art}" width="42" height="42" alt=""><span><b class="retro-track-name">${t.name}</b><small>${t.artist}</small></span>`;
      button.onclick = () => {
        loadTrack(i, true);
        selectPanel(null);
        playBtn.focus({ preventScroll: true });
      };
      tracklist.append(button);
    });
  }
  function updateTracklistActive() {
    [...tracklist.children].forEach((el, i) => {
      el.classList.toggle("active", i === current);
      el.setAttribute("aria-current", String(i === current));
    });
    if (!get("listPanel").hidden)
      tracklist.scrollTop =
        tracklist.children[current].offsetTop - tracklist.offsetTop - 60;
  }
  function getTrackSource(filePath) {
    return new URL(filePath, window.location.href).toString();
  }

  function loadTrack(index, autoplay) {
    current = index;
    const source = getTrackSource(tracks[index].file);
    audio.src = source;
    audio.load();
    audio.volume = +volSlider.value;
    renderTrack();
    progress.value = 0;
    curTime.textContent = "0:00";
    durTime.textContent = "0:00";
    updateTracklistActive();
    if (autoplay) {
      const startPlayback = audio.play();
      if (startPlayback && typeof startPlayback.then === "function") {
        startPlayback
          .then(() => setPlaying(true))
          .catch(() => setPlaying(false));
      } else {
        setPlaying(true);
      }
    }
  }

  function setPlaying(playing) {
    vibeBtn.classList.toggle("playing", playing);
    vibeBtn.querySelector("span").textContent = playing
      ? "Now playing"
      : "Music";
    playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    playBtn.classList.toggle("isPlaying", playing);
    player.classList.toggle("paused", !playing);
  }

  function playNext() {
    const next = shuffled
      ? Math.floor(Math.random() * tracks.length)
      : (current + 1) % tracks.length;
    loadTrack(next, true);
  }

  function playPrev() {
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    loadTrack((current - 1 + tracks.length) % tracks.length, true);
  }

  if ("mediaSession" in navigator) {
    for (const [action, handler] of [
      ["previoustrack", playPrev],
      ["nexttrack", playNext],
    ]) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {}
    }
  }
  buildTracklist();
  setPlaying(false);
  loadTrack(0, false);
  audio.addEventListener("pause", () => setPlaying(false));
  audio.addEventListener("playing", () => setPlaying(true));

  playBtn.addEventListener("click", () => {
    if (audio.paused) {
      const playback = audio.play();
      if (playback && typeof playback.then === "function") {
        playback.then(() => setPlaying(true)).catch(() => setPlaying(false));
      } else {
        setPlaying(true);
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  });
  nextBtn.addEventListener("click", playNext);
  prevBtn.addEventListener("click", playPrev);
  shuffleBtn.addEventListener("click", () => {
    shuffled = !shuffled;
    try {
      localStorage.fmShuffle = String(shuffled);
    } catch {}
    shuffleBtn.setAttribute("aria-pressed", shuffled);
  });
  repeatBtn.addEventListener("click", () => {
    repeated = !repeated;
    try {
      localStorage.fmRepeat = String(repeated);
    } catch {}
    audio.loop = repeated;
    repeatBtn.setAttribute("aria-pressed", repeated);
  });

  try {
    if (localStorage.fmShuffle === "true") shuffleBtn.click();
  } catch {}
  try {
    if (localStorage.fmRepeat === "true") repeatBtn.click();
  } catch {}
  audio.addEventListener("timeupdate", () => {
    if (!audio.duration) return;
    progress.value = (audio.currentTime / audio.duration) * 100;
    curTime.textContent = fmt(audio.currentTime);
    progress.style.setProperty("--elapsed", progress.value + "%");
    progress.setAttribute(
      "aria-valuetext",
      fmt(audio.currentTime) + " of " + fmt(audio.duration),
    );
  });
  audio.addEventListener("loadedmetadata", () => {
    durTime.textContent = fmt(audio.duration);
  });
  audio.addEventListener("error", () => {
    trackTitle.textContent = "Track unavailable";
    setPlaying(false);
  });
  audio.addEventListener("ended", () => {
    if (!repeated) playNext();
  });

  progress.addEventListener("input", () => {
    if (audio.duration)
      audio.currentTime = (progress.value / 100) * audio.duration;
  });
  volSlider.addEventListener("input", () => {
    audio.volume = +volSlider.value;
  });

  function openFM() {
    if (player.classList.contains("ytMini")) return get("ytExpand").click();
    player.showModal();
    playBtn.focus({ preventScroll: true });
  }
  vibeBtn.addEventListener("click", openFM);
  document.getElementById("expandPlayer").onclick = openFM;
  minBtn.addEventListener("click", () => {
    if (!player.classList.contains("ytMini")) player.close();
  });
  closeBtn.addEventListener("click", () => {
    audio.pause();
    setPlaying(false);
    player.close();
  });
})();
