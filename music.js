(() => {
  const byId = (id) => document.getElementById(id);
  const dialog = byId("retroPlayer");
  const audio = byId("retroAudio");
  const online = byId("online");
  const screen = byId("screen");
  const status = byId("musicStatus");
  const results = byId("results");
  const initial = [
    {
      video: "qVcHlaFZf6A",
      title: "Khatta Flow",
      artist: "Seedhe Maut ft. KR$NA",
    },
    {
      video: "3beb3HXqCms",
      title: "Nanchaku",
      artist: "Seedhe Maut ft. MC Stan",
    },
    {
      video: "De9VIp37CjY",
      title: "Hola Amigo",
      artist: "KR$NA ft. Seedhe Maut",
    },
    { video: "VEQ-XJWiQMM", title: "11K", artist: "Seedhe Maut" },
  ];
  const validVideo = (value) => /^[\w-]{11}$/.test(value || "");
  const validList = (value) => /^[\w-]{10,100}$/.test(value || "");
  const key = (item) => item.video || item.list;
  let queue = initial.slice();
  let active;
  let player;
  let api;
  let search;
  let generation = 0;

  function parseLink(text) {
    const url = new URL(text);
    if (
      url.protocol !== "https:" ||
      ![
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "music.youtube.com",
        "youtu.be",
      ].includes(url.hostname)
    )
      return;
    const [, path, id] = url.pathname.split("/");
    const video =
      url.hostname === "youtu.be"
        ? path
        : ["shorts", "live", "embed"].includes(path)
          ? id
          : url.searchParams.get("v");
    const list = url.searchParams.get("list");
    if (validVideo(video))
      return { video, title: "Shared song", artist: video };
    if (validList(list))
      return { list, title: "Shared playlist", artist: list };
  }

  function loadApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!api) {
      api = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        const timer = setTimeout(fail, 12000);
        function fail() {
          clearTimeout(timer);
          script.remove();
          api = null;
          reject(new Error("YouTube unavailable"));
        }
        window.onYouTubeIframeAPIReady = () => {
          clearTimeout(timer);
          resolve(window.YT);
        };
        script.onerror = fail;
        script.src = "https://www.youtube.com/iframe_api";
        document.head.append(script);
      });
    }
    return api;
  }

  const panel = byId("videoPanel"),
    input = byId("query"),
    play = byId("ytPlay"),
    seek = byId("ytSeek"),
    volume = byId("ytVolume");
  let tab = "Queue",
    recent = [],
    faves = [],
    shuffle = false,
    repeat = false,
    timer,
    ready = false,
    watchdog;
  const fresh = (item) =>
    item &&
    (validVideo(item.video) || validList(item.list)) &&
    (!item.saved || Date.now() - item.saved < 29 * 86400000);
  try {
    const data = JSON.parse(localStorage.rashalFM || "{}");
    queue = (data.queue || initial).filter(fresh);
    recent = (data.recent || []).filter(fresh);
    faves = (data.faves || []).filter(fresh);
    shuffle = !!data.shuffle;
    repeat = !!data.repeat;
    volume.value = data.volume ?? 80;
  } catch {
    volume.value = 80;
  }
  function persist() {
    try {
      localStorage.rashalFM = JSON.stringify({
        queue,
        recent,
        faves,
        shuffle,
        repeat,
        volume: volume.value,
      });
    } catch {}
  }
  function stop() {
    generation++;
    clearTimeout(watchdog);
    ready = false;
    player?.destroy?.();
    player = null;
    active = null;
    screen.replaceChildren();
    screen.hidden = true;
    setPlaying(false);
    seek.value = 0;
  }
  function setPlaying(playing) {
    play
      .querySelector("path")
      .setAttribute(
        "d",
        playing ? "M6 1h7v24H6zM19 1h7v24h-7z" : "M7 1L28 13 7 25Z",
      );
    play.ariaLabel = playing ? "Pause" : "Play";
  }
  function move(step) {
    if (!queue.length) return;
    const i = queue.indexOf(active || queue[0]),
      n = queue.length;
    const offset =
      shuffle && n > 1 ? 1 + Math.floor(Math.random() * (n - 1)) : step;
    select(queue[(i + n + offset) % n]);
  }
  function failure(message) {
    stop();
    status.textContent = message;
    renderQueue();
    if (dialog.classList.contains("ytMini")) expand();
    online.scrollTop = 0;
  }
  async function select(item) {
    clearResults();
    stop();
    audio.pause();
    active = item;
    const version = generation;
    const unavailable = () => {
      if (version === generation)
        failure(
          "YouTube couldn’t connect. Check your connection or play from My collection.",
        );
    };
    status.textContent = "Connecting to YouTube…";
    setPlaying(false);
    seek.value = 0;
    renderQueue();
    panel.hidden = screen.hidden = false;
    online.scrollTop = 0;
    try {
      const YT = await loadApi();
      if (version !== generation) return;
      const mount = document.createElement("div");
      screen.replaceChildren(mount);
      watchdog = setTimeout(unavailable, 15000);
      player = new YT.Player(mount, {
        width: "100%",
        height: "100%",
        videoId: item.video,
        playerVars: {
          origin: location.origin,
          playsinline: 1,
          controls: 1,
          ...(item.list ? { listType: "playlist", list: item.list } : {}),
        },
        events: {
          onReady(e) {
            if (version !== generation) return;
            clearTimeout(watchdog);
            ready = true;
            status.textContent = "Press play in the video if needed.";
            e.target.setVolume(+volume.value);
            e.target.playVideo();
          },
          onAutoplayBlocked() {
            if (version === generation)
              status.textContent = "Tap play inside the video to start.";
          },
          onError(e) {
            if (version !== generation) return;
            failure(
              [101, 150].includes(e.data)
                ? "The owner doesn’t allow embedded playback. Choose another version."
                : "This video can’t play here. Try a different result or My collection.",
            );
          },
          onStateChange(e) {
            if (version !== generation) return;
            setPlaying(e.data === 1);
            if (e.data === 1) {
              audio.pause();
              const meta = e.target.getVideoData?.();
              if (meta?.title && item.video && item.artist === item.video) {
                item.title = meta.title;
                item.artist = meta.author || "YouTube";
              }
              recent = [
                item,
                ...recent.filter((x) => key(x) !== key(item)),
              ].slice(0, 30);
              status.textContent = "Playing · " + item.title;
              renderQueue();
            } else if (e.data === 0) {
              if (repeat) {
                e.target.seekTo(0, true);
                e.target.playVideo();
              } else if (
                !item.list ||
                e.target.getPlaylistIndex() ===
                  e.target.getPlaylist()?.length - 1
              )
                move(1);
            }
          },
        },
      });
    } catch {
      unavailable();
    }
  }
  play.onclick = () => {
    if (!active && queue.length) return select(queue[0]);
    if (ready)
      player.getPlayerState() === 1 ? player.pauseVideo() : player.playVideo();
  };
  byId("ytPrev").onclick = () =>
    active?.list && ready ? player.previousVideo() : move(-1);
  byId("ytNext").onclick = () =>
    active?.list && ready ? player.nextVideo() : move(1);
  volume.oninput = () => {
    if (ready) player.setVolume(+volume.value);
    persist();
  };
  seek.oninput = () => {
    if (ready) player.seekTo((player.getDuration() * seek.value) / 100, true);
  };
  setInterval(() => {
    if (!ready || !player?.getDuration) return;
    const duration = player.getDuration();
    if (duration && !seek.matches(":active"))
      seek.value = (100 * player.getCurrentTime()) / duration;
  }, 600);
  byId("ytShuffle").onclick = () => {
    shuffle = !shuffle;
    renderQueue();
  };
  byId("ytRepeat").onclick = () => {
    repeat = !repeat;
    renderQueue();
  };
  function enqueue(item) {
    let existing = queue.find((x) => key(x) === key(item));
    if (!existing) queue.push(item);
    renderQueue();
    return existing || item;
  }
  function row(item, index, isResult) {
    const wrapper = document.createElement("div");
    wrapper.className = "song";
    const choose = document.createElement("button");
    const title = document.createElement("strong"),
      artist = document.createElement("small");
    title.textContent = item.title;
    artist.textContent = item.artist;
    title.append(artist);
    if (validVideo(item.video)) {
      const image = new Image();
      image.alt = "";
      image.loading = "lazy";
      image.src = coverUrl(item);
      image.onerror = () => image.replaceWith(document.createTextNode("♫"));
      choose.append(image);
    }
    choose.append(title);
    if (active && key(active) === key(item))
      choose.setAttribute("aria-current", "true");
    choose.onclick = () => select(enqueue(item));
    const fav = document.createElement("button");
    function sync() {
      const liked = faves.some((x) => key(x) === key(item));
      fav.textContent = liked ? "♥" : "♡";
      fav.ariaLabel = (liked ? "Unfavourite " : "Favourite ") + item.title;
      fav.setAttribute("aria-pressed", liked);
    }
    sync();
    fav.onclick = () => {
      faves = faves.some((x) => key(x) === key(item))
        ? faves.filter((x) => key(x) !== key(item))
        : [item, ...faves];
      sync();
      renderQueue();
    };
    const action = document.createElement("button");
    action.textContent = isResult ? "+" : "×";
    action.ariaLabel = (isResult ? "Queue " : "Remove ") + item.title;
    action.onclick = () => {
      if (isResult) {
        enqueue(item);
        status.textContent = "In queue · " + item.title;
      } else {
        queue.splice(index, 1);
        if (active === item) {
          stop();
          status.textContent = "Choose a track.";
        }
        renderQueue();
      }
    };
    wrapper.append(choose, fav, action);
    return wrapper;
  }

  const shelf = byId("ytLibrary"),
    library = byId("libraryBtn"),
    fan = byId("ytFan");
  function showLibrary(open) {
    shelf.hidden = !open;
    library.setAttribute("aria-expanded", open);
    library.textContent = open ? "Covers" : "Library";
  }
  library.onclick = () => {showLibrary(shelf.hidden);renderQueue()};
  function coverUrl(item) {
    if (!validVideo(item.video)) return "assets/favicon.svg";
    const artwork = {
      qVcHlaFZf6A: "lunch",
      "3beb3HXqCms": "nanchaku",
      De9VIp37CjY: "hola",
      "VEQ-XJWiQMM": "11k",
    }[item.video];
    return artwork
      ? "assets/covers/" + artwork + ".webp"
      : "https://i.ytimg.com/vi/" + item.video + "/mqdefault.jpg";
  }
  function renderCovers() {
    const song = active || queue[0];
    const now = byId("ytNow");
    now.querySelector("b").textContent = song?.title || "Empty queue";
    now.querySelector("small").textContent =
      song?.artist || "Search for a song";
    online.style.setProperty(
      "--album",
      song ? 'url("' + coverUrl(song) + '")' : "none",
    );
    play.disabled = !song;
    seek.disabled = !active;
    const center = queue.indexOf(song);
    fan.replaceChildren();
    for (let pos = -2; pos <= 2; pos++) {
      if (
        !song ||
        (pos === 0 && active) ||
        Math.abs(pos) > Math.floor(queue.length / 2) ||
        pos === -queue.length / 2 ||
        (queue.length === 4 && pos === 2)
      )
        continue;
      const item = queue[(center + pos + queue.length) % queue.length];
      const card = document.createElement("button"),
        img = new Image(),
        title = document.createElement("strong"),
        artist = document.createElement("span");
      card.className = "cover";
      card.dataset.pos = pos;
      img.alt = "";
      img.src = coverUrl(item);
      img.onerror = () => {
        img.onerror = null;
        img.src = "assets/favicon.svg";
      };
      title.textContent = item.title;
      artist.textContent = item.artist;
      card.append(img, title, artist);
      card.onclick = () => select(item);
      fan.append(card);
    }
  }
  let start;
  fan.onpointerdown = (e) => (start = e.clientX);
  fan.onpointercancel = () => (start = null);
  fan.onpointerup = (e) => {
    if (start != null && Math.abs(e.clientX - start) > 40)
      move(e.clientX < start ? 1 : -1);
    start = null;
  };
  const extras=new Map();
  let loading;
  async function showExtra(mode, target) {
    const seed=active||queue[0];
    if(!seed?.video) {
      target.textContent='Choose a song first.';
      return;
    }
    const id=mode+':'+seed.video;
    const cached=extras.get(id);
    let data=cached?.until>Date.now()?cached.data:null;
    if(!data){
      target.textContent='Loading '+mode+'…';
      if(loading?.id===id)return;
      loading?.controller.abort();
      const controller=new AbortController();
      loading={id,controller};
      try {
        const res=await fetch('/api/music?mode='+mode+'&q='+encodeURIComponent(seed.video),
          {signal:AbortSignal.any([controller.signal,AbortSignal.timeout(18000)])});
        if(controller.signal.aborted)return;
        if(res.status===429){target.textContent='Please wait a minute and try again.';return}
        if(!res.ok)throw Error();
        data=await res.json();
        if(controller.signal.aborted)return;
        if(extras.size>=20) extras.delete(extras.keys().next().value);
        extras.set(id,{data,until:Date.now()+900000});
      } catch {
        if(!controller.signal.aborted)target.textContent='Couldn’t load '+mode+'. Tap the tab to retry.';
        return;
      } finally {
        if(loading?.controller===controller) loading=null;
      }
    }
    if(mode==='lyrics'){
      target.textContent=data.lyrics?[seed.title,data.lyrics,data.credit].filter(Boolean).join('\n\n'):'Lyrics aren’t available for this track.';
      return;
    }
    const songs=data.songs.map(s=>({...s,saved:Date.now()}));
    if(!songs.length){target.textContent='Try another track to start radio.';return}
    const start=document.createElement('button');
    start.className='radioStart';
    start.textContent='Play radio · '+seed.title;
    start.onclick=()=>{
      queue=[seed,...songs];
      tab='Queue';shuffle=false;repeat=false;
      select(songs[0]);
    };
    target.replaceChildren(start,...songs.map((s,i)=>row(s,i,true)));
  }
  function renderQueue() {
    renderCovers();
    persist();
    byId("ytShuffle").setAttribute("aria-pressed", shuffle);
    byId("ytRepeat").setAttribute("aria-pressed", repeat);
    const lists = { Queue: queue, Recent: recent, Faves: faves };
    for (const name of [...Object.keys(lists),"Radio","Lyrics"]) {
      const btn = byId("yt" + name);
      btn.setAttribute("aria-pressed", name === tab);
      btn.onclick = () => {
        cancelSearch();
        input.value="";
        tab = name;
        renderQueue();
      };
    }
    byId("resetQueue").hidden = tab !== "Queue";
    const target=byId('queue');
    target.classList.toggle('lyricSheet',tab==='Lyrics');
    if(!lists[tab]&&!shelf.hidden) {
      showExtra(tab.toLowerCase(),target);
      return;
    }
    loading?.controller.abort();
    loading=null;
    if(!lists[tab]){target.replaceChildren();return}
    byId("queue").replaceChildren(
      ...lists[tab].map((song, i) => row(song, i, tab !== "Queue")),
    );
    if (!lists[tab].length)
      byId("queue").textContent =
        tab === "Faves" ? "Tap ♡ to save a song." : "No songs yet.";
  }
  function cancelSearch() {
    clearTimeout(timer);
    search?.abort();
    search = null;
    results.removeAttribute("aria-busy");
    results.replaceChildren();
  }
  function clearResults() {
    tab="Queue";
    loading?.controller.abort();
    loading=null;
    showLibrary(false);
    cancelSearch();
    input.value = "";
  }
  const tracks = [...dialog.querySelectorAll(".retro-track")];
  function filterCollection() {
    showLibrary(!!input.value.trim());
    cancelSearch();
    results.replaceChildren();
    const text = input.value.trim().toLowerCase();
    if (!text || /^https?:/i.test(text)) {
      status.textContent = text
        ? "Press Search to load this link."
        : "Search by title or artist.";
      return;
    }
    for (const track of tracks) {
      const title = track.querySelector(".retro-track-name").textContent;
      const name = (title + " " + track.dataset.artist).toLowerCase();
      if (!text.split(/\s+/).every((word) => name.includes(word))) continue;
      const play = document.createElement("button");
      play.className = "local-result";
      play.textContent = title;
      const label = document.createElement("small");
      label.textContent = "Play from My collection";
      play.append(label);
      play.onclick = () => {
        clearResults();
        switchSource(true);
        track.click();
        status.textContent = "Search by title or artist.";
        byId("retroPlay").focus();
      };
      results.append(play);
    }
    for (const song of queue) {
      const name = (song.title + " " + song.artist).toLowerCase();
      if (text.split(/\s+/).every((word) => name.includes(word)))
        results.append(row(song, 0, true));
    }
    status.textContent = results.childElementCount
      ? "Saved songs"
      : "No local matches. Search online.";
  }
  function decode(text) {
    return text.replace(
      /&(amp|quot|#39|lt|gt);/g,
      (_, code) =>
        ({ amp: "&", quot: '"', "#39": "'", lt: "<", gt: ">" })[code],
    );
  }
  async function runSearch() {
    const text = input.value.trim();
    if (!text || search?.query === text) return;
    filterCollection();
    if (/^https?:/i.test(text)) {
      let item;
      try {
        item = parseLink(text);
      } catch {}
      if (!item) {
        status.textContent = "Paste a valid YouTube song or playlist link.";
        return;
      }
      select(enqueue({ ...item, saved: Date.now() }));
      return;
    }
    if (text.length > 100) {
      status.textContent = "Try a shorter title or artist name.";
      return;
    }
    const controller = new AbortController();
    search = controller;
    controller.query = text;
    results.setAttribute("aria-busy", "true");
    status.textContent = "Searching YouTube…";
    try {
      const res = await fetch("/api/music?q=" + encodeURIComponent(text), {
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(18000),
        ]),
      });
      const data = await res.json();
      if (controller.signal.aborted) return;
      if (data.configured === false) {
        status.textContent =
          "Song search isn’t connected yet. Paste a YouTube link or play a saved song.";
        return;
      }
      if (!res.ok) {
        status.textContent =
          {
            slow: "Please wait a minute before searching again.",
            quota:
              "Today’s YouTube search limit has been reached. You can still paste a link.",
          }[data.error] ||
          "YouTube search is temporarily unavailable. Try a link or a saved song.";
        return;
      }
      const songs = data.songs.map((s) => ({
        ...s,
        title: decode(s.title),
        artist: decode(s.artist).replace(/ - Topic$/, ""),
        saved: Date.now(),
      }));
      status.textContent = songs.length
        ? "YouTube · " + songs.length + " results"
        : "No YouTube matches. Try another spelling.";
      results.querySelectorAll(".song").forEach((el) => el.remove());
      results.prepend(...songs.map((s, i) => row(s, i, true)));
      results.scrollTop = 0;
    } catch {
      if (!controller.signal.aborted)
        status.textContent =
          "Search couldn’t connect. Check your network and try again.";
    } finally {
      if (search === controller) {
        search = null;
        results.removeAttribute("aria-busy");
      }
    }
  }
  input.oninput = () => {
    filterCollection();
    const q = input.value.trim();
    if (q.length >= 3 && !/^https?:/i.test(q))
      timer = setTimeout(runSearch, 950);
  };
  byId("songSearch").onsubmit = (e) => {
    e.preventDefault();
    clearTimeout(timer);
    runSearch();
  };
  function switchSource(local) {
    if (local === online.hidden) return;
    clearResults();
    if (local) stop();
    else audio.pause();
    online.hidden = local;
    byId("collection").hidden = !local;
    byId("localBtn").setAttribute("aria-pressed", local);
    byId("onlineBtn").setAttribute("aria-pressed", !local);
    status.textContent = "Search by title or artist.";
    renderQueue();
  }
  byId("localBtn").onclick = () => switchSource(true);
  byId("onlineBtn").onclick = () => switchSource(false);
  byId("resetQueue").onclick = () => {
    stop();
    clearResults();
    queue = initial.slice();
    renderQueue();
    status.textContent = "Queue restored.";
  };
  function expand() {
    dialog.close();
    dialog.classList.remove("ytMini");
    byId("ytExpand").hidden = true;
    dialog.showModal();
    online.scrollTop = 0;
  }
  byId("ytExpand").onclick = expand;
  byId("playerMinimise").addEventListener(
    "click",
    () => {
      if (!active) return;
      dialog.close();
      dialog.classList.add("ytMini");
      byId("ytExpand").hidden = false;
      dialog.show();
      online.scrollTop = 0;
    },
    true,
  );
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    dialog.classList.remove("ytMini");
    byId("ytExpand").hidden = true;
    clearResults();
    stop();
    renderQueue();
    status.textContent = "Search by title or artist.";
  });
  audio.addEventListener("play", () => {
    if (dialog.classList.contains("ytMini")) dialog.close();
    if (active) switchSource(true);
  });
  const mini = byId("localMini");
  function syncMini() {
    byId("miniTitle").textContent = byId("retroTrackTitle").textContent;
    byId("miniToggle").textContent = audio.paused ? "▶" : "Ⅱ";
    byId("miniToggle").ariaLabel = audio.paused ? "Play" : "Pause";
  }
  byId("miniTitle").onclick = () => byId("vibeBtn").click();
  byId("miniToggle").onclick = () => byId("retroPlay").click();
  byId("miniClose").onclick = () => {
    audio.pause();
    mini.hidden = true;
  };
  byId("playerMinimise").addEventListener("click", () => {
    if (online.hidden && !audio.paused) {
      syncMini();
      mini.hidden = false;
    }
  });
  for (const event of ["play", "pause", "loadedmetadata"])
    audio.addEventListener(event, syncMini);
  new MutationObserver(() => {
    if (dialog.open) mini.hidden = true;
  }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  renderQueue();
})();
