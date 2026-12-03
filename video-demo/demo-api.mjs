// Read-only local API for recording the seeded Travely demo when Django is unavailable.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.env.TRAVELY_DEMO_ROOT || path.join(here, '../../travely-remote'));
const port = Number(process.env.TRAVELY_DEMO_PORT || 8000);
const db = new DatabaseSync(path.join(root, 'demo.sqlite3'), { readOnly: true });
const rows = (table) => db.prepare(`SELECT * FROM ${table}`).all();
const users = new Map(rows('auth_user').map((u) => [u.id, u]));
const profiles = new Map(rows('locations_profile').map((p) => [p.user_id, p]));
const ratings = rows('locations_routerating');
const photos = rows('locations_locationphoto');
const name = (id) => {
  const user = users.get(id), profile = profiles.get(id);
  return profile?.nickname || (user?.username?.includes('@') ? `Мандрівник #${id}` : user?.username) || 'Мандрівник';
};
const image = (filename) => filename ? `http://127.0.0.1:${port}/media/${filename}` : null;
const iso = (value) => value ? String(value).replace(' ', 'T') + (String(value).includes('Z') ? '' : 'Z') : null;
const locations = rows('locations_location').map((x) => ({
  ...x, image: image(x.image), submitted_by: name(x.submitted_by_id),
  photos: photos.filter((p) => p.location_id === x.id).sort((a,b) => a.position-b.position).map((p) => image(p.image)),
}));
const covers = rows('locations_citycover').map((x) => ({
  id:x.id, city:x.city, image:image(x.image), uploaded_by:name(x.uploaded_by_id), uploaded_by_id:x.uploaded_by_id, updated_at:iso(x.updated_at),
}));
const posts = rows('locations_citypost').map((x) => ({
  id:x.id, city:x.city, title:x.title, body:x.body, image:image(x.image), author:name(x.author_id), author_id:x.author_id,
  author_avatar:image(profiles.get(x.author_id)?.avatar), created_at:iso(x.created_at), updated_at:iso(x.updated_at),
}));
const routes = rows('locations_travelroute').map((x) => {
  const scores=ratings.filter((r) => r.route_id===x.id).map((r)=>r.score);
  return {id:x.id,title:x.title,description:x.description,city:x.city,country:x.country,start_date:x.start_date,
    min_people:x.min_people,points:JSON.parse(x.points||'[]'),image:image(x.image),author:name(x.author_id),author_id:x.author_id,
    rating:scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length*10)/10:null,ratings_count:scores.length,my_rating:null,
    created_at:iso(x.created_at),updated_at:iso(x.updated_at)};
});
const comments = rows('locations_postcomment').map((x)=>({id:x.id,post:x.post_id,parent:x.parent_id,body:x.body,
  author:name(x.author_id),author_id:x.author_id,created_at:iso(x.created_at)}));
function mediaFile(requested) {
  for (const candidate of [process.env.TRAVELY_MEDIA_ROOT, path.resolve(root, 'backend/media'), path.resolve(root, '../Codex/travely-backend-sync/media')].filter(Boolean)) {
    const mediaRoot = path.resolve(candidate);
    const direct = path.resolve(mediaRoot, requested);
    if (direct.startsWith(mediaRoot + path.sep) && fs.existsSync(direct)) return direct;
  }
  return null;
}
const json=(res,data,status=200)=>{const body=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*','Content-Length':Buffer.byteLength(body)});res.end(body);};
http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(pathname.startsWith('/media/')){
    const file=mediaFile(decodeURIComponent(pathname.slice(7)));
    if (!file) return json(res, { detail: 'Image not found' }, 404);
    res.writeHead(200,{'Content-Type':file.endsWith('.webp')?'image/webp':file.endsWith('.jpg')||file.endsWith('.jpeg')?'image/jpeg':'image/png'});fs.createReadStream(file).pipe(res);return;
  }
  if(req.method!=='GET') return json(res,{detail:'Read-only demo API'},405);
  const api=pathname.replace(/^\/api\//,'');
  if(api==='locations/') return json(res,locations);
  if(api==='city-covers/') return json(res,covers);
  if(api==='city-posts/') return json(res,posts);
  if(api==='routes/') return json(res,routes);
  let m;
  if((m=api.match(/^locations\/(\d+)\/$/))) return json(res,locations.find((x)=>x.id===Number(m[1]))||{},locations.some((x)=>x.id===Number(m[1]))?200:404);
  if((m=api.match(/^city-posts\/(\d+)\/$/))) return json(res,posts.find((x)=>x.id===Number(m[1]))||{},posts.some((x)=>x.id===Number(m[1]))?200:404);
  if((m=api.match(/^routes\/(\d+)\/$/))) return json(res,routes.find((x)=>x.id===Number(m[1]))||{},routes.some((x)=>x.id===Number(m[1]))?200:404);
  if((m=api.match(/^city-posts\/(\d+)\/comments\/$/))) return json(res,comments.filter((x)=>x.post===Number(m[1])));
  if((m=api.match(/^profiles\/(\d+)\/$/))){const p=profiles.get(Number(m[1]));return json(res,p?{id:p.user_id,nickname:name(p.user_id),bio:p.bio,phone:p.phone,avatar:image(p.avatar)}:{},p?200:404);}
  if(api==='profile/me/') return json(res,{detail:'Authentication credentials were not provided.'},401);
  return json(res,{detail:'Not found'},404);
}).listen(port,'127.0.0.1',()=>console.log(`Travely read-only demo API: ${locations.length} locations, ${posts.length} posts, ${routes.length} routes`));
