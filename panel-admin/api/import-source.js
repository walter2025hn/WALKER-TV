import { createClient } from '@supabase/supabase-js';

const json = (res, status, body) => res.status(status).setHeader('Content-Type', 'application/json').send(body);

function parseM3U(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const entries = [];
  let meta = '';
  let groupOverride = '';
  const attr = (line, name) => line.match(new RegExp('(?:^|\\s)' + name + '="([^"]*)"', 'i'))?.[1] || null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) { meta = line; continue; }
    if (line.startsWith('#EXTGRP:')) { groupOverride = line.slice(8).trim(); continue; }
    if (line.startsWith('#')) continue;
    if (!meta) continue;
    const title = meta.split(',').slice(1).join(',').trim() || attr(meta, 'tvg-name') || 'Sin título';
    const group = groupOverride || attr(meta, 'group-title') || 'General';
    const logo = attr(meta, 'tvg-logo');
    const lower = (group + ' ' + title + ' ' + line).toLowerCase();
    const seriesGroup = /serie|series|tv show|temporada|season/.test(group.toLowerCase());
    const episodeMatch = title.match(/^(.*?)(?:\s+|[._-])(?:s(\d{1,2})e(\d{1,3})|temporada[ ._-]?(\d+)[ ._-]?(?:episodio|capitulo)[ ._-]?(\d+))/i);
    const looksMovie = /pel[ií]cula|movie|vod|cine|film/.test(lower);
    const looksSeries = seriesGroup || /serie|series|season|episodio|cap[ií]tulo|s\d{1,2}e\d{1,3}/i.test(lower);
    if (looksSeries && episodeMatch) {
      const parent = episodeMatch[1].replace(/[._-]+/g, ' ').trim() || title;
      const seriesId = 'm3u-series:' + parent.toLowerCase().replace(/\s+/g, '-');
      entries.push({ external_id: seriesId, content_type: 'series', title: parent.slice(0,180), stream_url: line, category: group.slice(0,100), poster_url: logo });
      entries.push({ external_id: 'm3u-episode:' + line, content_type: 'episode', title: title.slice(0,180), parent_title: parent.slice(0,180), stream_url: line, category: group.slice(0,100), poster_url: logo });
    } else {
      entries.push({ external_id: 'm3u:' + line, content_type: looksMovie ? 'movie' : looksSeries ? 'series' : 'channel', title: title.slice(0,180), stream_url: line, category: group.slice(0,100), poster_url: logo });
    }
    meta = '';
    groupOverride = '';
  }
  const unique = new Map();
  for (const item of entries) if (!unique.has(item.external_id)) unique.set(item.external_id, item);
  return [...unique.values()];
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
    } else if (String(source.source_type || '').trim().toLowerCase().replace(/[ _-]+/g, '') === 'xtream' || String(source.source_type || '').trim().toLowerCase().includes('xtream')) {
      if (!source.server_url || !source.username || !source.password) {
        throw new Error('La fuente Xtream está incompleta en la base de datos. Abre Editar en WALKER TV y vuelve a guardar la URL, el usuario y la contraseña.');
      }
      let parsedBase;
      try { parsedBase = new URL(source.server_url); } catch { throw new Error('La URL del servidor Xtream no es válida.'); }
      if (!['http:', 'https:'].includes(parsedBase.protocol)) throw new Error('El servidor Xtream debe usar http:// o https://.');
      const base = parsedBase.href.replace(/\/$/, '');
      const params = new URLSearchParams({ username: source.username, password: source.password });
      const api = base + '/player_api.php?' + params.toString();
      // Consulta cada sección por separado: algunos proveedores no habilitan
      // endpoints de categorías o una de las secciones, pero sí el resto.
      const fetchSection = async (action) => {
        try {
          const value = await readJson(api + '&action=' + action);
          return Array.isArray(value) ? value : null;
        } catch {
          return null;
        }
      };
      const [liveResult, vodResult, seriesResult] = await Promise.all([
        fetchSection('get_live_streams'),
        fetchSection('get_vod_streams'),
        fetchSection('get_series')
      ]);
      if (liveResult === null && vodResult === null && seriesResult === null) {
        // Si ninguna sección Xtream está disponible, intenta la lista M3U.
        const fallbackUrl = base + '/get.php?' + params.toString() + '&type=m3u_plus&output=ts';
        const fallbackResponse = await fetch(fallbackUrl, { headers: { 'User-Agent': 'WALKER-TV-Catalog/1.0' } });
        if (!fallbackResponse.ok) throw new Error('Xtream API: no respondió ningún endpoint de catálogo. Respaldo M3U: HTTP ' + fallbackResponse.status + '. La URL del servidor puede necesitar una ruta adicional o el proveedor puede restringir el acceso.');
        const fallbackText = await fallbackResponse.text();
        if (!fallbackText.trim().startsWith('#EXTM3U')) throw new Error('El respaldo M3U no devolvió una lista válida. Verifica la URL completa del servidor y los datos de acceso.');
        if (fallbackText.length > 20 * 1024 * 1024) throw new Error('La lista Xtream supera el límite de 20 MB.');
        rows = parseM3U(fallbackText);
      } else {
        const live = liveResult || [];
        const vod = vodResult || [];
        const series = seriesResult || [];
        const [liveCats, vodCats, seriesCats] = await Promise.all([
          fetchSection('get_live_categories'),
          fetchSection('get_vod_categories'),
          fetchSection('get_series_categories')
        ]);
      const asArray = (value, label) => {
        if (Array.isArray(value)) return value;
        if (value && typeof value === 'object' && value.error) throw new Error('Xtream Codes: ' + value.error);
        throw new Error('El proveedor no devolvió un catálogo válido para ' + label + '. Verifica usuario, contraseña y URL.');
      };
      const liveRows = asArray(live, 'canales');
      const vodRows = asArray(vod, 'películas');
      const seriesRows = asArray(series, 'series');
      const categoryRows = [...(Array.isArray(liveCats)?liveCats:[]), ...(Array.isArray(vodCats)?vodCats:[]), ...(Array.isArray(seriesCats)?seriesCats:[])];
      const categoryMap = new Map();
      for (const c of categoryRows) categoryMap.set(String(c.category_id), c.category_name);
      for (const item of liveRows) rows.push({ external_id: 'live:' + item.stream_id, content_type: 'channel', title: item.name, stream_url: base + '/live/' + encodeURIComponent(source.username) + '/' + encodeURIComponent(source.password || '') + '/' + item.stream_id + '.' + (item.container_extension || 'ts'), category: categoryMap.get(String(item.category_id)) || 'Canales', poster_url: item.stream_icon || null });
      for (const item of vodRows) rows.push({ external_id: 'vod:' + item.stream_id, content_type: 'movie', title: item.name, stream_url: base + '/movie/' + encodeURIComponent(source.username) + '/' + encodeURIComponent(source.password || '') + '/' + item.stream_id + '.' + (item.container_extension || 'mp4'), category: categoryMap.get(String(item.category_id)) || 'Películas', poster_url: item.stream_icon || null });
      for (const item of seriesRows) rows.push({ external_id: 'series:' + item.series_id, content_type: 'series', title: item.name, stream_url: base + '/series/' + encodeURIComponent(source.username) + '/' + encodeURIComponent(source.password || '') + '/' + item.series_id, category: categoryMap.get(String(item.category_id)) || 'Series', poster_url: item.cover || null });
      // Expande el catálogo completo de series en lotes pequeños.
      // Xtream puede devolver episodios como objeto por temporada o como arreglo.
      let episodeCount = 0;
      let seriesExpanded = 0;
      let seriesWithoutEpisodes = 0;
      const seriesToExpand = seriesRows;
      const normalizeEpisodes = (value) => {
        if (Array.isArray(value)) return value;
        if (value && typeof value === 'object') return Object.values(value).flatMap(group => Array.isArray(group) ? group : []);
        return [];
      };
      for (let i = 0; i < seriesToExpand.length; i += 4) {
        const batch = await Promise.all(seriesToExpand.slice(i, i + 4).map(async (serie) => {
          try {
            const info = await readJson(api + '&action=get_series_info&series_id=' + encodeURIComponent(serie.series_id));
            return { serie, info };
          } catch (error) {
            return { serie, info: null, error };
          }
        }));
        for (const result of batch) {
          const { serie, info } = result;
          if (!info || info.error) { seriesWithoutEpisodes++; continue; }
          const episodeList = normalizeEpisodes(info.episodes);
          if (!episodeList.length) { seriesWithoutEpisodes++; continue; }
          seriesExpanded++;
          for (const episode of episodeList) {
            const episodeId = episode.id ?? episode.stream_id ?? episode.episode_id;
            if (episodeId === undefined || episodeId === null) continue;
            const seasonNo = episode.season ?? episode.season_number ?? '';
            const episodeNo = episode.episode_num ?? episode.episode_number ?? '';
            const title = episode.title || episode.name || [
              seasonNo !== '' ? 'T' + seasonNo : '',
              episodeNo !== '' ? 'E' + episodeNo : 'Episodio'
            ].filter(Boolean).join(' ');
            const ext = String(episode.container_extension || episode.extension || 'mp4').replace(/^\\./, '');
            rows.push({
              external_id: 'episode:' + serie.series_id + ':' + episodeId,
              content_type: 'episode',
              title: String(title).slice(0, 180),
              stream_url: base + '/series/' + encodeURIComponent(source.username) + '/' + encodeURIComponent(source.password) + '/' + episodeId + '.' + ext,
              parent_title: serie.name,
              category: categoryMap.get(String(serie.category_id)) || 'Series',
              poster_url: episode.info?.movie_image || episode.info?.cover_big || serie.cover || null
            });
            episodeCount++;
          }
        }
      }
      if (seriesRows.length && episodeCount === 0) {
        // Guardamos las series y comunicamos que el proveedor no entregó episodios.
        rows._episodeImportWarning = 'El proveedor devolvió ' + seriesRows.length + ' series, pero no entregó episodios en get_series_info.';
      } else if (episodeCount > 0) {
        rows._episodeImportSummary = episodeCount + ' episodios de ' + seriesExpanded + ' series. ' + seriesWithoutEpisodes + ' series sin episodios devueltos.';
      }
      }
    } else return json(res, 400, { error: 'Tipo de lista no compatible.' });

    if (!rows.length) return json(res, 200, { imported: 0, message: 'La lista se pudo leer, pero no se encontraron elementos. Comprueba que la URL entregue un archivo M3U o que el proveedor Xtream tenga catálogo.' });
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
    const detail = rows._episodeImportSummary || rows._episodeImportWarning || '';
    return json(res, 200, { imported, message: 'Catálogo importado correctamente.' + (detail ? ' ' + detail : '') });
  } catch (error) {
    return json(res, 500, { error: error?.message || 'No se pudo importar el catálogo.' });
  }
}
