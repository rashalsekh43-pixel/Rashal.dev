// Cloudflare Pages secret. Keep the credential out of the static site.
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams.get('q')?.trim();
  if (!q || q.length > 100) return Response.json({error: 'Invalid search'}, {status: 400});
  if (!env.YOUTUBE_API_KEY) return Response.json({configured: false});
  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.search = new URLSearchParams({
    part: 'snippet', q, type: 'video', videoCategoryId: '10', maxResults: '8',
    videoEmbeddable: 'true', videoSyndicated: 'true', fields: 'items(id/videoId,snippet(title,channelTitle))'
  });
  try {
    const res = await fetch(url, {
      headers: {'X-Goog-Api-Key': env.YOUTUBE_API_KEY},
      signal: AbortSignal.timeout(7000),
      cf: {cacheEverything: true, cacheTtlByStatus: {'200-299': 900, '400-599': 0}}
    });
    if (!res.ok) throw new Error('Search failed');
    const {items} = await res.json();
    const songs = items.map(({id, snippet}) => ({
      video: id.videoId, title: snippet.title, artist: snippet.channelTitle
    }));
    return Response.json({songs}, {headers: {'Cache-Control': 'public, max-age=300'}});
  } catch {
    return Response.json({error: 'Search unavailable'}, {status: 503});
  }
}
