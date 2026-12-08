import { createClient } from '@supabase/supabase-js';

const json = (res, status, body) => res.status(status).setHeader('Content-Type', 'application/json').send(body);

function parseM3U(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const rows = [];
  let meta = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) { meta = line; continue; }
    if (line.startsWith('#')) continue;
    if (!meta) continue;
    const title = meta.split(',').slice(1).join(',').trim() || 'Sin título';
    const attr = (name) => meta.match(new RegExp(name + '="([^"]*)"', 'i'))?.[1] || null;
    const group = attr('group-title') || 'General';
    const lower = (group + ' ' + title + ' ' + line).toLowerCase();
    const type = /pel[ií]cula|movie|vod|cine/.test(lower) ? 'movie' : /serie|series|season|episodio/.test(lower) ? 'series' : 'channel';
    rows.push({ external_id: line, content_type: type, title: title.slice(0,180), stream_url: line, category: group.slice(0,100), poster_url: attr('tvg-logo') });
    meta = '';
  }
  return rows;
}

async function readJson(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'WALKER-TV-Catalog/1.0' } });
  if (!response.ok) throw new Error('El proveedor respondió HTTP ' + response.status);
  return response.json();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido.' });
  try {
    const url = process.env.VITE_SUPABASE_URL;
    const key = process.env.VITE_SUPABASE_ANON_KEY;
    const auth = req.headers.authorization || '';
    if (!url || !key || !auth.startsWith('Bearer ')) return json(res, 401, { error: 'Sesión no válida.' });
    const token = auth.slice(7);
    const db = createClient(url, key, { global: { headers: { Authorization: 'Bearer ' + token } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await db.auth.getUser(token);
    if (userError || !userData?.user) return json(res, 401, { error: 'Inicia sesión nuevamente.' });
    const { data: admin, error: adminError } = await db.from('admin_users').select('user_id').eq('user_id', userData.user.id).maybeSingle();
    if (adminError || !admin) return json(res, 403, { error: 'Solo un administrador puede importar listas.' });

    const { sourceId } = req.body || {};
    if (!sourceId) return json(res, 400, { error: 'Falta el identificador de la lista.' });
    const { data: source, error: sourceError } = await db.from('content_sources').select('id,name,source_type,server_url,username,password,m3u_url').eq('id', sourceId).single();
    if (sourceError || !source) return json(res, 404, { error: 'No se encontró la lista o no tienes permiso.' });

    let rows = [];
    if (source.source_type === 'm3u') {
      const response = await fetch(source.m3u_url, { headers: { 'User-Agent': 'WALKER-TV-Catalog/1.0' } });
      if (!response.ok) throw new Error('No se pudo descargar el M3U. HTTP ' + response.status);
      const body = await response.text();
      if (body.length > 20 * 1024 * 1024) throw new Error('La lista M3U supera el límite de 20 MB.');
      rows = parseM3U(body);
    } else if (source.source_type === 'xtream') {
      const base = source.server_url.replace(/\/$/, '');
      const params = new URLSearchParams({ username: source.username, password: source.password || '' });
      const api = base + '/player_api.php?' + params.toString();
      const [live, vod, series, liveCats, vodCats, seriesCats] = await Promise.all([
        readJson(api + '&action=get_live_streams'),
        readJson(api + '&action=get_vod_streams'),
        readJson(api + '&action=get_series'),
        readJson(api + '&action=get_live_categories'),
        readJson(api + '&action=get_vod_categories'),
        readJson(api + '&action=get_series_categories')
      ]);
      const categoryMap = new Map();
      for (const c of [...(liveCats || []), ...(vodCats || []), ...(seriesCats || [])]) categoryMap.set(String(c.category_id), c.category_name);
      for (const item of live || []) rows.push({ external_id: 'live:' + item.stream_id, content_type: 'channel', title: item.name, stream_url: base + '/live/' + encodeURIComponent(source.username) + '/' + encodeURIComponent(source.password || '') + '/' + item.stream_id + '.' + (item.container_extension || 'ts'), category: categoryMap.get(String(item.category_id)) || 'Canales', poster_url: item.stream_icon || null });
      for (const item of vod || []) rows.push({ external_id: 'vod:' + item.stream_id, content_type: 'movie', title: item.name, stream_url: base + '/movie/' + encodeURIComponent(source.username) + '/' + encodeURIComponent(source.password || '') + '/' + item.stream_id + '.' + (item.container_extension || 'mp4'), category: categoryMap.get(String(item.category_id)) || 'Películas', poster_url: item.stream_icon || null });
      for (const item of series || []) rows.push({ external_id: 'series:' + item.series_id, content_type: 'series', title: item.name, stream_url: base + '/series/' + encodeURIComponent(source.username) + '/' + encodeURIComponent(source.password || '') + '/' + item.series_id, category: categoryMap.get(String(item.category_id)) || 'Series', poster_url: item.cover || null });
      // Importa episodios de las primeras 200 series por sincronización para evitar saturar al proveedor.
      const seriesToExpand = (series || []).slice(0, 200);
      for (let i = 0; i < seriesToExpand.length; i += 8) {
        const batch = await Promise.all(seriesToExpand.slice(i, i + 8).map(async (serie) => {
          try { return await readJson(api + '&action=get_series_info&series_id=' + encodeURIComponent(serie.series_id)); }
          catch { return null; }
        }));
        for (let j = 0; j < batch.length; j++) {
          const info = batch[j];
          const serie = seriesToExpand[i + j];
          const seasons = info?.episodes || {};
          for (const [seasonNo, episodes] of Object.entries(seasons)) {
            for (const episode of episodes || []) {
              const ext = episode.container_extension || 'mp4';
              const episodeId = episode.id || episode.stream_id;
              if (!episodeId) continue;
              rows.push({
                external_id: 'episode:' + episodeId,
                content_type: 'episode',
                title: episode.title || ('Temporada ' + seasonNo + ' · Episodio'),
                stream_url: base + '/series/' + encodeURIComponent(source.username) + '/' + encodeURIComponent(source.password || '') + '/' + episodeId + '.' + ext,
                parent_title: serie.name,
                category: categoryMap.get(String(serie.category_id)) || 'Series',
                poster_url: episode.info?.movie_image || serie.cover || null
              });
            }
          }
        }
      }
    } else return json(res, 400, { error: 'Tipo de lista no compatible.' });

    if (!rows.length) return json(res, 200, { imported: 0, message: 'La lista se pudo leer, pero no se encontraron elementos.' });
    const chunks = [];
    for (let i = 0; i < rows.length; i += 500) chunks.push(rows.slice(i, i + 500));
    let imported = 0;
    for (const chunk of chunks) {
      const payload = chunk.map(item => ({
        source_id: source.id, content_type: item.content_type, title: String(item.title || 'Sin título').slice(0,180),
        stream_url: item.stream_url, parent_title: item.parent_title || null, category: item.category || null, poster_url: item.poster_url || null,
        external_id: String(item.external_id).slice(0,1000), is_imported: true, is_active: true, created_by: userData.user.id
      }));
      const { error } = await db.from('content_items').upsert(payload, { onConflict: 'source_id,external_id' });
      if (error) throw new Error('Error guardando catálogo: ' + error.message);
      imported += payload.length;
    }
    return json(res, 200, { imported, message: 'Catálogo importado correctamente.' });
  } catch (error) {
    return json(res, 500, { error: error?.message || 'No se pudo importar el catálogo.' });
  }
}
