const json=(res,status,body)=>res.status(status).setHeader('Content-Type','application/json').send(body);
async function read(url){const r=await fetch(url,{headers:{'User-Agent':'WALKER-TV/1.0'}});if(!r.ok)throw new Error('El proveedor respondió HTTP '+r.status);return r.json();}
export default async function handler(req,res){
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
 if(req.method==='OPTIONS')return res.status(204).end();if(req.method!=='POST')return json(res,405,{error:'Método no permitido.'});
 try{
  const {serverUrl,username,password}=req.body||{};if(!serverUrl||!username||!password)return json(res,400,{error:'Completa servidor, usuario y contraseña.'});
  let parsed;try{parsed=new URL(serverUrl)}catch{return json(res,400,{error:'La URL del servidor no es válida.'})}
  if(!['http:','https:'].includes(parsed.protocol))return json(res,400,{error:'Usa una URL HTTP o HTTPS.'});
  const base=parsed.href.replace(/\/$/,'');const params=new URLSearchParams({username,password});const api=base+'/player_api.php?'+params.toString();
  const auth=await read(api);if(auth?.user_info?.auth===0||auth?.user_info?.status==='Disabled')return json(res,401,{error:'El proveedor rechazó el usuario o la contraseña.'});
  const section=async action=>{try{const x=await read(api+'&action='+action);return Array.isArray(x)?x:[]}catch{return []}};
  const [live,vod,series,lc,vc,sc]=await Promise.all(['get_live_streams','get_vod_streams','get_series','get_live_categories','get_vod_categories','get_series_categories'].map(section));
  if(!live.length&&!vod.length&&!series.length)return json(res,502,{error:'Conexión válida, pero el proveedor no devolvió canales, películas ni series.'});
  const cats=new Map([...lc,...vc,...sc].map(x=>[String(x.category_id),x.category_name]));const items=[];
  for(const x of live)items.push({content_type:'channel',title:x.name,category:cats.get(String(x.category_id))||'Canales',poster_url:x.stream_icon||null});
  for(const x of vod)items.push({content_type:'movie',title:x.name,category:cats.get(String(x.category_id))||'Películas',poster_url:x.stream_icon||null});
  for(const s of series)items.push({content_type:'series',title:s.name,category:cats.get(String(s.category_id))||'Series',poster_url:s.cover||null});
  for(let i=0;i<series.length;i+=5){const batch=await Promise.all(series.slice(i,i+5).map(async s=>{try{return {s,info:await read(api+'&action=get_series_info&series_id='+encodeURIComponent(s.series_id))}}catch{return {s,info:null}}}));
   for(const {s,info} of batch){const eps=info?.episodes;const list=Array.isArray(eps)?eps:Object.values(eps||{}).flatMap(v=>Array.isArray(v)?v:[]);for(const ep of list)items.push({content_type:'episode',title:ep.title||ep.name||'Episodio',parent_title:s.name,category:cats.get(String(s.category_id))||'Series',poster_url:ep.info?.movie_image||s.cover||null});}
  }
  return json(res,200,{items,counts:{channels:live.length,movies:vod.length,series:series.length,episodes:items.filter(x=>x.content_type==='episode').length}});
 }catch(e){return json(res,502,{error:e?.message||'No se pudo conectar con Xtream Codes.'})}
}