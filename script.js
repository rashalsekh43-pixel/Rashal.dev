'use strict';

const projects = [
  {
    "id": "moneta",
    "title": "Moneta",
    "description": "Track spending, budgets and savings in a single dashboard. Moneta pairs transaction history with charts so you can see where your money goes.",
    "stack": "JavaScript, Chart.js, Cloudflare Pages Functions, D1",
    "live": "https://moneta-d4t.pages.dev/",
    "code": "https://github.com/rashalsekh43-pixel/Moneta"
  },
  {
    "id": "influead",
    "title": "Influead",
    "description": "A workspace for creators and brands. Campaign briefs, deliverables and payments sit together, with separate starting points for each side of a collaboration.",
    "stack": "HTML, CSS, JavaScript, Vite, Supabase",
    "live": "https://influead.pages.dev/",
    "code": "https://github.com/rashalsekh43-pixel/Influead"
  },
  {
    "id": "rashal",
    "title": "Rashal.dev",
    "description": "My personal portfolio brings selected work and music together. The original design paired bold typography with a custom player for my Seedhe Maut playlist. This edition keeps the player in the dock.",
    "stack": "HTML, CSS, JavaScript, Static Forms, Cloudflare Pages",
    "live": "https://rashal-dev.pages.dev/",
    "code": "https://github.com/rashalsekh43-pixel/Rashal.dev"
  },
  {
    "id": "mashra",
    "title": "Mashra High School",
    "description": "A school website for families and students. Visitors can explore the campus, read school notices and download exam schedules without signing in.",
    "stack": "JavaScript, Cloudflare Pages Functions, GitHub Issues",
    "live": "https://mashrahighschool.pages.dev/",
    "code": "https://github.com/rashalsekh43-pixel/MashraHighSchool"
  },
  {
    "id": "receipt",
    "title": "Receipt Studio",
    "description": "Build a receipt from a template, choose the fields you need and save the layout for next time. Offline storage keeps receipts available for printing and sharing.",
    "stack": "HTML, CSS, JavaScript, Service Worker",
    "live": "https://recipt-studio.pages.dev/",
    "code": "https://github.com/rashalsekh43-pixel/Recipt.Studio.final"
  },
  {
    "id": "cloudlet",
    "title": "Cloudlet",
    "description": "Cloudlet is an Android beta for organizing files in Telegram Saved Messages. Use the local demo to explore folders, star favorites and search by filename. Live Telegram sync is still unverified.",
    "stack": "Android 8+, Telegram API, HTML, CSS, Cloudflare Workers",
    "live": "https://cloudlet.rashalsekh43.workers.dev/",
    "liveLabel": "Download page",
    "code": "https://github.com/rashalsekh43-pixel/cloudlet-download"
  }
];

const clock = document.querySelector('time');
const ist = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', timeStyle: 'medium'
});
function tick() {
  clock.textContent = ist.format(new Date()) + ' IST';
}
tick();
setInterval(tick, 1000);

const panel = document.querySelector('#panel');
const heading = document.querySelector('#heading');
const detail = document.querySelector('#detail');
const strips = [...document.querySelectorAll('#work a')];
strips.forEach((link, index) => {
  link.addEventListener('keydown', event => {
    const offset = {ArrowUp: -1, ArrowDown: 1}[event.key];
    if (!offset) return;
    event.preventDefault();
    strips[(index + offset + strips.length) % strips.length].focus();
  });
});

function element(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function showProject(project) {
  const {id, title, description, stack, live, code} = project;
  const index = projects.indexOf(project);
  heading.textContent = title;
  detail.append(element('p', description), element('p', stack, 'stack'));
  const links = element('div', '', 'links');
  for (const [label, url] of [[project.liveLabel || 'Live demo', live], ['GitHub', code]]) {
    if (!/^https?:\/\//i.test(url)) continue;
    const link = element('a', label);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    links.append(link);
  }
  detail.append(links);
  if (index >= strips.length) return;
  const all = element('a', 'All projects');
  all.href = '#projects';
  links.append(all);
  const next = element('a', 'Next project →');
  next.href = strips[(index + 1) % strips.length].hash;
  links.append(next);
  const preview = element('a', '');
  preview.href = 'images/' + id + '.webp';
  const shot = new Image(1360, 900);
  shot.src = preview.href;
  shot.alt = 'Enlarge ' + title + (id === 'rashal' ? ' original homepage' : ' screenshot');
  preview.append(shot);
  detail.append(preview);
}

const sections = {projects: 'Projects', about: 'rashl.fr', contact: 'Contact', support: 'Music'};
function route() {
  const skills = location.hash === '#skills';
  const id = skills ? 'about' : location.hash.slice(1);
  document.getElementById('skills').open = skills;
  document.getElementById('postViewer').close();
  const project = projects.find(item => item.id === id);
  if (!project && !Object.hasOwn(sections, id)) {
    panel.close();
    return;
  }
  detail.replaceChildren();
  for (const section of panel.querySelectorAll('section')) {
    section.hidden = section.id !== (id === 'about' ? 'bio' : id === 'projects' ? 'work' : id);
  }
  if (project) showProject(project);
  else heading.textContent = sections[id];
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  heading.focus({preventScroll: true});
  if (skills) document.querySelector('#skills summary').focus();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    heading.animate([{opacity: 0, transform: 'translateY(6px)'}, {opacity: 1}], 300);
  }
}

function dismiss() {
  history.replaceState(null, '', location.pathname + location.search);
  panel.close();
}
panel.querySelector('.close').addEventListener('click', dismiss);
panel.addEventListener('cancel', dismiss);
panel.addEventListener('keydown', event => {
  const index = strips.findIndex(link => link.hash === location.hash);
  const offset = {ArrowLeft: -1, ArrowRight: 1}[event.key];
  if (index >= 0 && offset) location.hash = strips[(index + offset + strips.length) % strips.length].hash;
});
window.addEventListener('hashchange', route);
route();

// The Express version can supplement the static selection. Pages may serve HTML here.
fetch('/api/projects').then(async response => {
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return;
  const items = await response.json();
  if (!Array.isArray(items)) return;
  const more = document.querySelector('#more');
  for (const item of items) {
    if (!item?.title || projects.some(p => p.title === item.title)) continue;
    if (!more.childElementCount) more.append(element('h3', 'More projects'));
    const id = 'work-' + projects.length;
    projects.push({id, title: item.title, description: item.description,
      stack: Array.isArray(item.tags) ? item.tags.join(', ') : '',
      live: item.live_url, code: item.code_url});
    const link = element('a', item.title);
    link.href = '#' + id;
    more.append(link);
    if (location.hash === link.hash) route();
  }
}).catch(() => { /* Static projects remain available offline. */ });

// ===== CONTACT FORM =====
(function () {
  const form   = document.getElementById('contactForm');
  const btn    = document.getElementById('contactSubmit');
  const status = document.getElementById('formStatus');
  if (!form) return;


  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    btn.disabled = true;
    btn.textContent = 'Sending...';
    status.textContent = '';
    status.className = 'form-status';

    const payload = {
      accessKey: form.elements.accessKey.value,
      name:      form.elements.name.value.trim(),
      email:     form.email.value.trim(),
      message:   form.message.value.trim(),
    };

    try {
      const res  = await fetch('https://api.staticforms.dev/submit', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        status.textContent = "Message sent! I'll get back to you soon.";
        status.classList.add('success');
        form.reset();
      } else {
        status.textContent = data.message || 'Something went wrong. Try again.';
        status.classList.add('error');
      }
    } catch {
      status.textContent = 'Network error. Please try again.';
      status.classList.add('error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Send Message \u2197';
    }
  });
})();

// ===== RETRO MUSIC PLAYER =====
(function () {
  const player     = document.getElementById('retroPlayer');
  const vibeBtn    = document.getElementById('vibeBtn');
  const closeBtn   = document.getElementById('playerClose');
  const minBtn     = document.getElementById('playerMinimise');
  const audio      = document.getElementById('retroAudio');
  const playBtn    = document.getElementById('retroPlay');
  const prevBtn    = document.getElementById('retroPrev');
  const nextBtn    = document.getElementById('retroNext');
  const shuffleBtn = document.getElementById('retroShuffle');
  const repeatBtn  = document.getElementById('retroRepeat');
  const progress   = document.getElementById('retroProgress');
  const volSlider  = document.getElementById('retroVolume');
  const trackTitle = document.getElementById('retroTrackTitle');
  const curTime    = document.getElementById('retroCurrent');
  const durTime    = document.getElementById('retroDuration');
  const tracklist  = document.getElementById('retroTracklist');
  if (!player || !vibeBtn || !audio) return;

  const tracks = [
    { name: 'Akatsuki',      file: 'Sm.music/Akatsuki(256k).mp3' },
    { name: 'Champions',     file: 'Sm.music/Champions(256k).mp3' },
    { name: 'Khatta Flow',   file: 'Sm.music/Khatta_Flow_-_Seedhe_Maut_ft_KR$NA(256k).mp3' },
    { name: 'KODAK (King)',  file: 'Sm.music/KODAK___King___@SeedheMaut___MM___Official_Music_Video(256k).mp3' },
    { name: 'Hola Amigo',    file: 'Sm.music/KR$NA_ft._Seedhe_Maut_-_Hola_Amigo___Official_Music_Video(256k).mp3' },
    { name: 'Luka Chippi',   file: 'Sm.music/Luka_Chippi(256k).mp3' },
    { name: 'Naksha',        file: 'Sm.music/Naksha(256k).mp3' },
    { name: 'Nanchaku',      file: 'Sm.music/Nanchaku(256k).mp3' },
    { name: '11K',           file: 'Sm.music/Seedhe_Maut_-_11K(256k).mp3' },
    { name: 'Raat ki Rani',  file: 'Sm.music/Seedhe_Maut_-_Raat_ki_Rani____Shakti____dl91(256k).mp3' },
    { name: 'TT / Shutdown', file: 'Sm.music/Seedhe_Maut_-_TT___Shutdown(256k).mp3' },
    { name: 'SHUTDOWN',      file: 'Sm.music/SHUTDOWN(256k).mp3' },
  ];

  let current  = 0;
  let shuffled = false;
  let repeated = false;

  function fmt(s) {
    if (isNaN(s) || !isFinite(s)) return '0:00';
    const m   = Math.floor(s / 60);
    const sec = String(Math.floor(s % 60)).padStart(2, '0');
    return m + ':' + sec;
  }

  function buildTracklist() {
    tracklist.innerHTML = tracks.map((t, i) =>
      '<button class="retro-track' + (i === current ? ' active' : '') + '" data-index="' + i + '">' +
        '<span class="retro-track-num">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="retro-track-name">' + t.name + '</span>' +
      '</button>'
    ).join('');
    tracklist.querySelectorAll('.retro-track').forEach(el => {
      el.addEventListener('click', () => loadTrack(+el.dataset.index, true));
    });
  }

  function updateTracklistActive() {
    tracklist.querySelectorAll('.retro-track').forEach((el, i) => {
      el.classList.toggle('active', i === current);
    });
    const activeEl = tracklist.querySelector('.retro-track.active');
    if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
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
    trackTitle.textContent = tracks[index].name.toUpperCase();
    progress.value = 0;
    curTime.textContent = '0:00';
    durTime.textContent = '0:00';
    updateTracklistActive();
    if (autoplay) {
      const startPlayback = audio.play();
      if (startPlayback && typeof startPlayback.then === 'function') {
        startPlayback.then(() => setPlaying(true)).catch(() => setPlaying(false));
      } else {
        setPlaying(true);
      }
    }
  }

  function setPlaying(playing) {
    vibeBtn.classList.toggle('playing', playing);
    vibeBtn.querySelector('span').textContent = playing ? 'Now playing' : 'Music';
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    playBtn.textContent = playing ? '\u23F8' : '\u25B6';
    player.classList.toggle('paused', !playing);
  }

  function playNext() {
    const next = shuffled
      ? Math.floor(Math.random() * tracks.length)
      : (current + 1) % tracks.length;
    loadTrack(next, true);
  }

  function playPrev() {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    loadTrack((current - 1 + tracks.length) % tracks.length, true);
  }

  buildTracklist();
  loadTrack(0, false);
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('playing', () => setPlaying(true));

  playBtn.addEventListener('click', () => {
    if (audio.paused) {
      const playback = audio.play();
      if (playback && typeof playback.then === 'function') {
        playback.then(() => setPlaying(true)).catch(() => setPlaying(false));
      } else {
        setPlaying(true);
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  });
  nextBtn.addEventListener('click', playNext);
  prevBtn.addEventListener('click', playPrev);
  shuffleBtn.addEventListener('click', () => {
    shuffled = !shuffled;
    shuffleBtn.setAttribute('aria-pressed', shuffled);
  });
  repeatBtn.addEventListener('click', () => {
    repeated = !repeated;
    audio.loop = repeated;
    repeatBtn.setAttribute('aria-pressed', repeated);
  });

  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    progress.value = (audio.currentTime / audio.duration) * 100;
    curTime.textContent = fmt(audio.currentTime);
  });
  audio.addEventListener('loadedmetadata', () => {
    durTime.textContent = fmt(audio.duration);
  });
  audio.addEventListener('error', () => {
    trackTitle.textContent = 'Track unavailable';
    setPlaying(false);
  });
  audio.addEventListener('ended', () => { if (!repeated) playNext(); });

  progress.addEventListener('input', () => {
    if (audio.duration) audio.currentTime = (progress.value / 100) * audio.duration;
  });
  volSlider.addEventListener('input', () => { audio.volume = +volSlider.value; });

  vibeBtn.addEventListener('click', () => player.showModal());
  minBtn.addEventListener('click', () => player.close());
  closeBtn.addEventListener('click', () => {
    audio.pause();
    setPlaying(false);
    player.close();
  });
})();
