(() => {
  const byId = (id) => document.getElementById(id);
  const dialog = byId("retroPlayer");
  const audio = byId("retroAudio");
  const online = byId("online");
  const screen = byId("screen");
  const status = byId("musicStatus");
  const external = byId("openMusic");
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

  function stop() {
    generation++;
    player?.destroy();
    player = null;
    active = null;
    screen.replaceChildren();
    screen.hidden = true;
  }

  async function select(item) {
    clearResults();
    stop();
    search?.abort();
    const current = generation;
    active = item;
    renderQueue();
    external.href =
      "https://music.youtube.com/" +
      (item.video ? "watch?v=" + item.video : "playlist?list=" + item.list);
    status.textContent = "Connecting to YouTube…";
    const failed = (event) => {
      if (current !== generation) return;
      console.warn("YouTube player error", event.data);
      status.textContent = [101, 150].includes(event.data)
        ? "Embedding disabled. Open this track on YouTube Music."
        : "Can’t play here. Try YouTube Music or My collection.";
      const local = [...dialog.querySelectorAll(".retro-track")].find(
        (button) =>
          button.querySelector(".retro-track-name").textContent ===
          active.title,
      );
      if (local) {
        const fallback = document.createElement("button");
        fallback.className = "local-fallback";
        fallback.textContent = "Play " + active.title + " from My collection";
        fallback.onclick = () => {
          switchSource(true);
          local.click();
        };
        status.append(fallback);
      }
    };
    try {
      const YT = await loadApi();
      if (current !== generation || !dialog.open || online.hidden) return;
      const target = document.createElement("div");
      screen.append(target);
      screen.hidden = false;
      const upcoming = queue
        .slice(queue.indexOf(item) + 1)
        .filter((song) => song.video);
      const params = { origin: location.origin, playsinline: 1, autoplay: 0 };
      if (item.list)
        Object.assign(params, { listType: "playlist", list: item.list });
      else if (upcoming.length)
        params.playlist = upcoming.map((song) => song.video).join(",");
      player = new YT.Player(target, {
        width: "100%",
        height: "100%",
        videoId: item.video,
        playerVars: params,
        events: {
          onReady() {
            if (current === generation)
              status.textContent = "Press play in the YouTube player.";
          },
          onError: failed,
          onStateChange(event) {
            if (current !== generation || event.data !== 1) return;
            const id = new URL(event.target.getVideoUrl()).searchParams.get(
              "v",
            );
            active = queue.find((song) => song.video === id) || item;
            status.textContent = "Playing on YouTube";
            if (validVideo(id))
              external.href = "https://music.youtube.com/watch?v=" + id;
            renderQueue();
          },
        },
      });
      screen.scrollIntoView({ block: "nearest" });
    } catch {
      if (current !== generation || !dialog.open || online.hidden) return;
      // The plain embed can still work when a browser blocks the JS API.
      const frame = document.createElement("iframe");
      const url = new URL(
        "https://www.youtube.com/embed/" + (item.video || "videoseries"),
      );
      if (item.list) url.searchParams.set("list", item.list);
      url.searchParams.set("playsinline", "1");
      frame.title = "YouTube — " + item.title;
      frame.allowFullscreen = true;
      frame.allow = "encrypted-media; picture-in-picture";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = url.href;
      screen.replaceChildren(frame);
      screen.hidden = false;
      status.textContent = "If playback is blocked, open YouTube Music.";
    }
  }

  function row(item, index, isResult) {
    const wrapper = document.createElement("div");
    wrapper.className = "song";
    const choose = document.createElement("button");
    const number = document.createElement("span");
    number.textContent = String(index + 1).padStart(2, "0");
    const title = document.createElement("strong");
    title.textContent = item.title;
    const artist = document.createElement("small");
    artist.textContent = item.artist;
    title.append(artist);
    choose.append(number, title);
    if (item === active) choose.setAttribute("aria-current", "true");
    choose.onclick = () => {
      let song = queue.find((song) => key(song) === key(item));
      if (!song) {
        song = item;
        queue.push(song);
      }
      switchSource(false);
      select(song);
    };
    const action = document.createElement("button");
    action.textContent = isResult ? "+" : "×";
    action.setAttribute(
      "aria-label",
      (isResult ? "Queue " : "Remove ") + item.title,
    );
    action.onclick = () => {
      if (isResult) {
        if (!queue.some((song) => key(song) === key(item))) queue.push(item);
        status.textContent = "Queued for the next selection.";
      } else {
        queue.splice(index, 1);
        if (active === item) {
          stop();
          status.textContent = "Choose a track.";
        }
      }
      renderQueue();
    };
    wrapper.append(choose, action);
    return wrapper;
  }

  function renderQueue() {
    byId("queue").replaceChildren(
      ...queue.map((song, i) => row(song, i, false)),
    );
  }

  const input = byId("query");
  const tracks = [...dialog.querySelectorAll(".retro-track")];

  function clearResults() {
    search?.abort();
    input.value = "";
    results.replaceChildren();
    external.textContent = "YouTube Music";
    external.href = "https://music.youtube.com/";
  }

  function filterCollection() {
    search?.abort();
    results.replaceChildren();
    const text = input.value.trim().toLowerCase();
    if (!text || /^https?:/i.test(text)) {
      external.textContent = "YouTube Music";
      external.href = "https://music.youtube.com/";
      status.textContent = text
        ? "Press Search to load this link."
        : "Search by title or artist.";
      return;
    }
    external.href =
      "https://music.youtube.com/search?q=" +
      encodeURIComponent(text.slice(0, 100));
    external.textContent = "Search YouTube Music";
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
    status.textContent = results.childElementCount
      ? "My collection"
      : "No local matches. Search online.";
  }

  input.addEventListener("input", filterCollection);

  function reset() {
    search?.abort();
    stop();
    queue = initial.slice();
    clearResults();
    status.textContent = "Search by title or artist.";
    external.href = "https://music.youtube.com/";
    renderQueue();
  }

  byId("songSearch").onsubmit = async (event) => {
    event.preventDefault();
    search?.abort();
    filterCollection();
    const text = input.value.trim();
    if (!text) return;
    if (/^https?:/i.test(text)) {
      let item;
      try {
        item = parseLink(text);
      } catch {
        /* malformed URL */
      }
      if (!item) {
        status.textContent = "Paste a valid YouTube song or playlist link.";
        return;
      }
      clearResults();
      switchSource(false);
      const existing = queue.find((song) => key(song) === key(item));
      if (!existing) queue.unshift(item);
      select(existing || item);
      return;
    }
    const query = encodeURIComponent(text.slice(0, 100));
    external.href = "https://music.youtube.com/search?q=" + query;
    const local = initial.filter((song) =>
      (song.title + " " + song.artist)
        .toLowerCase()
        .includes(text.toLowerCase()),
    );
    status.textContent = "Searching YouTube…";
    search = new AbortController();
    const { signal } = search;
    let songs = local;
    let message =
      "For more songs, search YouTube Music and paste a share link.";
    try {
      const response = await fetch("/api/music?q=" + query, { signal });
      if (
        response.ok &&
        response.headers.get("content-type")?.includes("application/json")
      ) {
        const data = await response.json();
        if (Array.isArray(data.songs)) {
          songs = data.songs.filter((song) => validVideo(song.video));
          message = songs.length ? "YouTube results" : "No matching tracks.";
        }
      }
    } catch {
      /* The collection and external search still work offline. */
    }
    if (signal.aborted) return;
    status.textContent = message;
    results.append(...songs.map((song, i) => row(song, i, true)));
  };

  function switchSource(local) {
    if (local === online.hidden) return;
    clearResults();
    if (local) {
      search?.abort();
      stop();
      renderQueue();
      status.textContent = "Search by title or artist.";
    } else audio.pause();
    online.hidden = local;
    byId("collection").hidden = !local;
    byId("localBtn").setAttribute("aria-pressed", local);
    byId("onlineBtn").setAttribute("aria-pressed", !local);
  }

  byId("localBtn").onclick = () => switchSource(true);
  byId("onlineBtn").onclick = () => switchSource(false);
  byId("resetQueue").onclick = reset;
  dialog.addEventListener("close", () => {
    clearResults();
    stop();
    renderQueue();
    status.textContent = "Search by title or artist.";
  });
  renderQueue();
})();
