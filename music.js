(() => {
  const byId = (id) => document.getElementById(id);
  const dialog = byId("retroPlayer");
  const audio = byId("retroAudio");
  const online = byId("online");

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
  const isStream=item=>typeof item?.audius==="string" && /^[a-zA-Z0-9]{3,24}$/.test(item.audius);
  const key = (item) => isStream(item)?"audius:"+item.audius:item.video || item.list;
  let queue = initial.slice();
  let active;
  const player = new Audio();
  const bridge = window.SurloFM;
  let nativeReady=false, nativeActive=false, nativePlaying=false, nativeQuery=0;
  const send=(op,args={})=>bridge?.postMessage(JSON.stringify({op,...args}));
  function nativeSearch(query,signal){
    return new Promise(resolve=>{
      const nonce=++nativeQuery;
      const finish=songs=>{
        clearTimeout(timer);
        window.removeEventListener('surlo-state',receive);
        signal.removeEventListener('abort',cancel);
        resolve(songs);
      };
      const cancel=()=>finish([]);
      const receive=e=>{if(e.detail?.nonce===nonce)finish(e.detail.songs.filter(s=>validVideo(s.video)))};
      const timer=setTimeout(cancel,7000);
      window.addEventListener('surlo-state',receive);
      signal.addEventListener('abort',cancel,{once:true});
      send('search',{query,nonce});
    });
  }
  const files = new Map();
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

  const input = byId("query"),
    play = byId("ytPlay"),
    seek = byId("ytSeek"),
    volume = byId("ytVolume");
  let tab = "Queue",
    recent = [],
    faves = [],
    shuffle = false,
    repeat = false,
    timer;
  const fresh = (item) =>
    item &&
    (isStream(item) || validVideo(item.video) || validList(item.list)) &&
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
    if(nativeActive)send('stop');
    nativeActive=nativePlaying=false;
    player.onerror=null;
    player.pause();
    player.removeAttribute('src');
    player.load();
    active = null;
    byId('audioChoices').hidden=true;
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
  const normalize = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  function localTrack(item) {
    const known = initial.find(x=>x.video===item.video);
    const title=normalize(known?.title || item.title);
    const artist=normalize(item.artist);
    return tracks.find(track=>{
      const name=normalize(track.querySelector('.retro-track-name').textContent);
      if(known) return name===title;
      return name===title && track.dataset.artist.split(' & ').some(a=>artist.includes(normalize(a)));
    });
  }
  function source(item) {
    return files.get(key(item)) || (isStream(item)
      ? "https://api.audius.co/v1/tracks/"+item.audius+"/stream?app_name=RashalFM"
      : localTrack(item)?.dataset.audio || (nativeReady && validVideo(item.video)?"surlo":null));
  }
  function move(step) {
    const available=queue.filter(source);
    if(!available.length){status.textContent='Select a song and add an audio file first.';return}
    const index=queue.indexOf(active||queue[0]);
    if(shuffle) {
      const choices=available.filter(s=>s!==active);
      return select(choices.length?choices[Math.floor(Math.random()*choices.length)]:available[0]);
    }
    for(let i=1;i<=queue.length;i++){
      const song=queue[(index+i*step+queue.length)%queue.length];
      if(source(song))return select(song);
    }
  }
  function startAudio(){
    const version=generation;
    player.play().catch(error=>{
      if(version!==generation||error.name==='AbortError')return;
      status.textContent=error.name==='NotAllowedError'?'Tap play to start.':'This audio couldn’t play. Choose another file.';
      byId('audioChoices').hidden=false;
    });
  }
  function select(item){
    clearResults();stop();audio.pause();active=item;
    const url=source(item);
    renderQueue();
    if(!url){
      status.textContent='No audio match. Find another recording or choose a file for this session.';
      byId('audioChoices').hidden=false;
      if(dialog.classList.contains('ytMini'))expand();
      return;
    }
    if(url==='surlo'){
      nativeActive=true;
      status.textContent='Connecting to Surlo…';
      send('volume',{value:Number(volume.value)/100});
      send('repeat',{value:repeat});
      send('play',{id:item.video,title:item.title,artist:item.artist});
      return;
    }
    status.textContent='Loading audio…';
    player.onerror=()=>{
      if(active!==item || !player.hasAttribute('src'))return;
      setPlaying(false);
      status.textContent='This recording is unavailable. Try another result or add your own file.';
      byId('audioChoices').hidden=false;
    };
    player.src=url;
    player.volume=Number(volume.value)/100;
    player.loop=repeat;
    startAudio();
  }
  byId('findStream').onclick=()=>{
    if(!active)return;
    const title=active.title.replace(/\s*[|(\[].*$/,'').trim();
    if(title.startsWith("Shared ")){
      input.value="";
      input.focus();
      status.textContent="Enter the song title to find a stream.";
      return;
    }
    input.value=title.slice(0,100);
    runSearch();
  };
  const picker=byId('audioFile');
  let pending;
  byId('attachAudio').onclick=()=>{pending=active;picker.click()};
  picker.onchange=()=>{
    const file=picker.files[0];
    picker.value='';
    if(!file || !pending || pending!==active)return;
    if(!file.type.startsWith('audio/')){status.textContent='Choose an audio file.';return}
    const id=key(active);
    if(files.has(id)) URL.revokeObjectURL(files.get(id));
    files.set(id,URL.createObjectURL(file));
    select(active);
  };
  player.onplaying=()=>{
    if(!active || nativeActive)return;
    setPlaying(true);
    status.textContent='Audio only · '+(files.has(key(active))?'On this device':isStream(active)?'Audius':'My collection');
    recent=[active,...recent.filter(x=>key(x)!==key(active))].slice(0,30);
    renderQueue();
  };
  player.onpause=()=>setPlaying(false);
  player.onended=()=>{if(active)move(1)};
  player.ontimeupdate=()=>{
    if(player.duration && !seek.matches(':active'))seek.value=100*player.currentTime/player.duration;
  };
  play.onclick=()=>{
    if(nativeActive){send(nativePlaying?'pause':'resume');return}
    if(!active && queue.length)return select(queue[0]);
    if(!active)return;
    if(!source(active))return byId('findStream').click();
    if(player.paused)startAudio();else player.pause();
  };
  byId('ytPrev').onclick=()=>move(-1);
  byId('ytNext').onclick=()=>move(1);
  volume.oninput=()=>{if(nativeActive)send("volume",{value:Number(volume.value)/100});player.volume=Number(volume.value)/100;persist()};
  seek.oninput=()=>{if(nativeActive)return send("seek",{value:Number(seek.value)/100});if(player.duration)player.currentTime=player.duration*seek.value/100};
  byId("ytShuffle").onclick = () => {
    shuffle = !shuffle;
    renderQueue();
  };
  byId("ytRepeat").onclick = () => {
    repeat = !repeat;
    player.loop=repeat;
    if(nativeActive)send("repeat",{value:repeat});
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
    artist.textContent = isStream(item)?'Audius · '+item.artist+' · '+Math.floor(item.duration/60)+':'+String(item.duration%60).padStart(2,'0'):item.artist+(source(item)==='surlo'?' · Surlo':source(item)?' · Audio':' · Add file');
    if(isStream(item))wrapper.dataset.provider="audius";
    title.append(artist);
    if (isStream(item)||validVideo(item.video)) {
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
    if(isStream(item)){
      try{
        const art=new URL(item.art);
        if(art.protocol==="https:" && art.pathname.startsWith("/content/"))return art.href;
      }catch{}
      return "assets/favicon.svg";
    }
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
    seek.disabled = !active || !source(active);
    const center = queue.indexOf(song);
    fan.replaceChildren();
    for (let pos = -2; pos <= 2; pos++) {
      if (
        !song ||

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
      card.onclick = () => active===item?play.click():select(item);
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
    if(isStream(seed)){
      target.textContent="Radio and lyrics are available for YouTube catalog songs.";
      return;
    }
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
    start.textContent='Queue radio · '+seed.title;
    start.onclick=()=>{
      queue=[seed,...songs];
      tab='Queue';shuffle=false;repeat=false;
      select(songs.find(source)||seed);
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
    status.textContent = nativeReady?"Searching Surlo…":"Searching Audius and YouTube…";
    try {
      if(nativeReady){
        const matches=await nativeSearch(text,controller.signal);
        if(controller.signal.aborted)return;
        if(matches.length){
          results.querySelectorAll('.song').forEach(el=>el.remove());
          results.append(...matches.map((song,i)=>row({...song,saved:Date.now()},i,true)));
          status.textContent='Surlo · '+matches.length+' results';
          results.scrollTop=0;
          return;
        }
      }
      const res = await fetch("/api/music?streams=1&q=" + encodeURIComponent(text), {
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
          "Music search is temporarily unavailable. Try a link or a saved song.";
        return;
      }
      const songs = data.songs.map((s) => ({
        ...s,
        title: decode(s.title),
        artist: decode(s.artist).replace(/ - Topic$/, ""),
        saved: Date.now(),
      }));
      const playable=songs.filter(source);
      const others=songs.filter(song=>!source(song));
      status.textContent = data.streamOffline?"Audius is temporarily offline. Showing catalog matches.":songs.length?playable.length+" playable · "+others.length+" catalog matches":"No matches. Try another title or artist.";
      results.querySelectorAll(".song").forEach(el=>el.remove());
      results.append(...[...playable,...others].map((song,i)=>row(song,i,true)));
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
      if (!active || !source(active)) return;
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
  if(bridge){
    let restore=true;
    window.addEventListener("surlo-state",({detail:d})=>{
      if(d?.ready){
        nativeReady=true;
        byId("onlineBtn").textContent="Surlo";
        if(!dialog.open)byId("vibeBtn").click();
        byId("onlineBtn").click();
        renderQueue();
        return;
      }
      if(!nativeReady || !validVideo(d?.id) || online.hidden || !dialog.open)return;
      if(!nativeActive && !(restore && !active))return;
      restore=false;
      if(!nativeActive || active?.video!==d.id){
        nativeActive=true;
        active=enqueue({video:d.id,title:d.title||"Surlo",artist:d.artist||"",saved:Date.now()});
        nativePlaying=false;
        renderQueue();
      }
      const started=d.playing&&!nativePlaying;
      nativePlaying=d.playing;
      setPlaying(d.playing);
      if(!seek.matches(':active'))seek.value=d.duration?100*d.position/d.duration:0;
      if(started){
        recent=[active,...recent.filter(t=>key(t)!==key(active))].slice(0,30);
        renderQueue();
      }
      if(!input.value){
        status.textContent=d.error?'Surlo couldn’t play this track. Retry or find another recording.':d.playing?'Audio only · Surlo':d.ended?'Queue ended':'Surlo · '+active.title;
      }
      byId('audioChoices').hidden=!d.error;
    });
    send('hello');
  }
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
