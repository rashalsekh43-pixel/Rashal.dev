const origin = 'https://music.youtube.com';
export async function requestMusic(method, params) {
  const response = await fetch(origin+'/youtubei/v1/'+method+'?prettyPrint=false', {
    method:'POST',
    headers:{'content-type':'application/json',origin},
    body:JSON.stringify({context:{client:{clientName:'WEB_REMIX',clientVersion:'1.'+new Date().toISOString().slice(0,10).replaceAll('-','')+'.01.00',hl:'en',gl:'IN'}},...params}),
    signal:AbortSignal.timeout(8000)
  });
  if(!response.ok) throw Error('HTTP '+response.status);
  return response.json();
}
export function nodes(obj, field) {
  const found=[];
  function visit(x) {
    if (!x || typeof x!=='object') return;
    if (x[field]) found.push(x[field]);
    else for(const value of Object.values(x)) visit(value);
  }
  visit(obj);
  return found;
}
export function tracks(data) {
  const songs=new Map();
  for(const row of nodes(data,'musicResponsiveListItemRenderer')){
    const video=row.playlistItemData?.videoId||nodes(row,'watchEndpoint')[0]?.videoId;
    const runs=row.flexColumns?.map(c=>c.musicResponsiveListItemFlexColumnRenderer?.text?.runs?.[0]?.text);
    if(/^[\w-]{11}$/.test(video||'')&&runs?.[0]) songs.set(video,{video,title:runs[0],artist:runs[1]||'YouTube Music'});
  }
  for(const row of nodes(data,'playlistPanelVideoRenderer')){
    if(row.videoId&&row.title?.runs?.length) songs.set(row.videoId,{video:row.videoId,title:row.title.runs[0].text,artist:row.shortBylineText?.runs?.[0]?.text||'YouTube Music'});
  }
  return [...songs.values()].slice(0,12);
}

export async function catalog(query) {
  const songs=tracks(await requestMusic('search',{query,params:'EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D'}));
  if(!songs.length) throw Error('No songs');
  return {songs};
}

export async function station(videoId, mode) {
  const data=await requestMusic('next',{videoId,playlistId:'RDAMVM'+videoId});
  if(mode==='radio') return {songs:tracks(data).filter(s=>s.video!==videoId)};
  const tab=nodes(data,'tabRenderer').find(t=>t.title==='Lyrics');
  const browseId=tab?.endpoint?.browseEndpoint?.browseId;
  if(!browseId) return {lyrics:null};
  const page=await requestMusic('browse',{browseId});
  const section=nodes(page,'musicDescriptionShelfRenderer')[0];
  const plain=x=>x?.runs?.map(r=>r.text).join('')||'';
  return {lyrics:plain(section?.description)||null,credit:plain(section?.footer)};
}
