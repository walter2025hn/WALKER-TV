import { createClient } from '@supabase/supabase-js';

const send = (res, status, body) => res.status(status).setHeader('Content-Type', 'application/json').send(body);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido.' });

  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return send(res, 500, { error: 'El servicio de activación no está configurado.' });

  try {
    const { action, deviceId, deviceName } = req.body || {};
    if (typeof deviceId !== 'string' || deviceId.length < 20 || deviceId.length > 120) {
      return send(res, 400, { error: 'Identificador de dispositivo no válido.' });
    }

    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    if (action === 'request') {
      const { data, error } = await db.rpc('request_device_activation', {
        p_device_id: deviceId,
        p_device_name: String(deviceName || 'Dispositivo WALKER TV').slice(0, 100)
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (!row?.activation_code) throw new Error('No se pudo generar el código de activación.');
      return send(res, 200, { code: row.activation_code, status: row.status });
    }

    if (action === 'status') {
      const { data, error } = await db.rpc('get_device_activation_status', {
        p_device_id: deviceId
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      return send(res, 200, {
        status: row?.status || 'pending',
        expiresAt: row?.expires_at || null,
        contentSourceId: row?.content_source_id || null
      });
    }

    if (action === 'catalog') {
      // La API de Supabase limita cada respuesta a 1,000 filas.
      // Consultar por rangos hasta recuperar todo el catálogo asignado.
      const items = [];
      let offset = 0;
      while (true) {
        const { data, error } = await db.rpc('get_device_catalog', {
          p_device_id: deviceId
        }).range(offset, offset + 999);
        if (error) throw error;
        const batch = Array.isArray(data) ? data : [];
        items.push(...batch);
        if (batch.length < 1000) break;
        offset += 1000;
      }
      return send(res, 200, { items });
    }

    return send(res, 400, { error: 'Acción no reconocida.' });
  } catch (error) {
    return send(res, 500, { error: error?.message || 'Error al consultar la activación.' });
  }
}
