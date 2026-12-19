import assert from 'node:assert/strict';
import {onRequestGet} from '../functions/api/music.js';

const query = (q, env = {}) => onRequestGet({
  request: new Request('https://portfolio.example/api/music?q=' + encodeURIComponent(q)), env
});
assert.equal((await query(' ')).status,400);
assert.equal((await query('a'.repeat(101))).status,400);
assert.deepEqual(await (await query('song')).json(), {configured:false});
const env = {YOUTUBE_API_KEY:'test-only'};
globalThis.fetch = async (url, options) => {
  assert.equal(url.searchParams.get('q'), 'name & artist');
  assert.equal(url.searchParams.get('videoEmbeddable'), 'true');
  assert.equal(options.headers['X-Goog-Api-Key'],env.YOUTUBE_API_KEY);
  return Response.json({items:[{id:{videoId:'abcdefghijk'},snippet:{title:'Song',channelTitle:'Artist'}}]});
};
assert.deepEqual(await (await query('name & artist',env)).json(),
  {songs:[{video:'abcdefghijk',title:'Song',artist:'Artist'}]});
globalThis.fetch = async () => new Response(null,{status:403});
assert.equal((await query('song',env)).status,503);
console.log('Passed catalog handler checks');
