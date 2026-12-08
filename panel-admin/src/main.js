import { createClient } from '@supabase/supabase-js';
import './styles.css';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const root = document.querySelector('#app');

let supabase;
let currentUser = null;

const icon = (name) => {
  const paths = {
    grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    key:'<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8-8L21 6.4l-2 2 1.5 1.5-2 2-1.5-1.5-3.4 3.4"/>',
    tv:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m8 2 4 3 4-3M8 22h8"/>',
    devices:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M11 18h2"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z"/>',
    logout:'<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.grid}</svg>`;
};

function renderLogin(message = '', mode = 'signin', success = false) {
  const creating = mode === 'signup';
  root.innerHTML = `
    <main class="auth-layout">
      <section class="auth-art">
        <div class="auth-glow"></div>
        <div class="brand-lockup"><img class="auth-logo" src="/walker-tv-logo.svg" alt="WALKER TV — Panel Administrativo" /></div>
        <div class="auth-copy"><span class="eyebrow">CENTRO DE CONTROL</span><h1>Tu plataforma.<br><em>Tu control.</em></h1><p>Administra activaciones, dispositivos y fuentes de contenido desde un solo lugar.</p></div>
        <div class="auth-foot">PANEL ADMIN WALKER TV <span>•</span> ACCESO PRIVADO</div>
      </section>
      <section class="auth-side">
        <form class="login-card" id="login-form">
          <div class="mobile-brand"><img class="mobile-logo" src="/walker-tv-logo.svg" alt="WALKER TV" /></div>
          <span class="eyebrow">${creating ? 'ÚNETE A WALKER TV' : 'BIENVENIDO DE NUEVO'}</span>
          <h2>${creating ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
          <p class="muted">${creating ? 'Registra tu cuenta para solicitar acceso al panel.' : 'Entra con tu cuenta de administrador.'}</p>
          ${creating ? '<label for="username">Nombre de usuario</label><input id="username" name="username" type="text" autocomplete="username" placeholder="Tu nombre de usuario" minlength="3" maxlength="30" required />' : ''}
          <label for="email">Correo electrónico</label>
          <input id="email" name="email" type="email" autocomplete="email" placeholder="tu@correo.com" required />
          <label for="password">Contraseña</label>
          <div class="password-wrap"><input id="password" name="password" type="password" autocomplete="${creating ? 'new-password' : 'current-password'}" placeholder="${creating ? 'Crea una contraseña segura' : 'Escribe tu contraseña'}" minlength="6" required /><button class="password-toggle" type="button" id="toggle-password" aria-label="Mostrar contraseña" aria-pressed="false">Mostrar</button></div>
          <div class="form-message ${success ? 'success-message' : ''}" role="status">${escapeHtml(message)}</div>
          <button class="primary-button" type="submit">${creating ? 'Crear mi cuenta' : 'Entrar al panel'} <span>→</span></button>
          <p class="auth-switch">${creating ? '¿Ya tienes una cuenta?' : '¿Aún no tienes cuenta?'} <button type="button" id="switch-auth">${creating ? 'Inicia sesión' : 'Crear cuenta'}</button></p>
          <div class="secure-note">${icon('shield')} Acceso protegido por Supabase Authentication</div>
        </form>
      </section>
    </main>`;
  document.querySelector('#login-form').addEventListener('submit', creating ? signUp : signIn);
  document.querySelector('#toggle-password').addEventListener('click', () => {
    const field = document.querySelector('#password');
    const toggle = document.querySelector('#toggle-password');
    const visible = field.type === 'password';
    field.type = visible ? 'text' : 'password';
    toggle.textContent = visible ? 'Ocultar' : 'Mostrar';
    toggle.setAttribute('aria-label', visible ? 'Ocultar contraseña' : 'Mostrar contraseña');
    toggle.setAttribute('aria-pressed', String(visible));
  });
  document.querySelector('#switch-auth').addEventListener('click', () => renderLogin('', creating ? 'signin' : 'signup'));
}

function renderEmailConfirmation(email, message = '') {
  root.innerHTML = `
    <main class="auth-layout">
      <section class="auth-art">
        <div class="auth-glow"></div>
        <div class="brand-lockup"><img class="auth-logo" src="/walker-tv-logo.svg" alt="WALKER TV — Panel Administrativo" /></div>
        <div class="auth-copy"><span class="eyebrow">CONFIRMACIÓN DE CUENTA</span><h1>Revisa tu correo.<br><em>Ya casi estás.</em></h1><p>Confirma tu dirección para completar el registro y proteger tu acceso.</p></div>
        <div class="auth-foot">PANEL ADMIN WALKER TV <span>•</span> ACCESO PRIVADO</div>
      </section>
      <section class="auth-side">
        <div class="login-card">
          <div class="mobile-brand"><img class="mobile-logo" src="/walker-tv-logo.svg" alt="WALKER TV" /></div>
          <span class="eyebrow">CONFIRMA TU EMAIL</span>
          <h2>Revisa tu bandeja</h2>
          <p class="muted">Enviamos un enlace de confirmación a <b>${escapeHtml(email)}</b>. Abre ese correo y pulsa el enlace para verificar tu cuenta. Si no lo encuentras, revisa también la carpeta de spam.</p>
          <div class="form-message success-message" role="status">${escapeHtml(message)}</div>
          <button class="primary-button" type="button" id="resend-confirmation">Reenviar correo <span>→</span></button>
          <p class="auth-switch"><button type="button" id="back-login">Volver al inicio de sesión</button></p>
          <div class="secure-note">${icon('shield')} Enlace seguro de confirmación de Supabase</div>
        </div>
      </section>
    </main>`;
  document.querySelector('#resend-confirmation').addEventListener('click', async () => {
    const button = document.querySelector('#resend-confirmation');
    button.disabled = true;
    button.textContent = 'Enviando…';
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    renderEmailConfirmation(email, error ? error.message : 'Te enviamos otro correo de confirmación. Revisa tu bandeja de entrada y spam.');
  });
  document.querySelector('#back-login').addEventListener('click', () => renderLogin());
}

async function signUp(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const button = event.currentTarget.querySelector('.primary-button');
  button.disabled = true;
  button.textContent = 'Creando cuenta…';
  const { data, error } = await supabase.auth.signUp({
    email: String(form.get('email')).trim(),
    password: String(form.get('password')),
    options: { data: { username: String(form.get('username')).trim() } }
  });
  if (error) return renderLogin(error.message, 'signup');
  if (data.user && !data.user.email_confirmed_at) return renderEmailConfirmation(String(form.get('email')).trim(), 'Te enviamos un enlace de confirmación. Ábrelo para verificar tu correo.');
  if (data.session) return renderLogin('Correo verificado. Tu acceso quedará pendiente hasta que el administrador autorice esta cuenta.', 'signin', true);
  renderLogin('Cuenta creada. Inicia sesión cuando tu correo esté verificado.', 'signin', true);
}

async function signIn(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const button = event.currentTarget.querySelector('.primary-button');
  button.disabled = true;
  button.textContent = 'Verificando acceso…';
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get('email')).trim(),
    password: String(form.get('password'))
  });
  if (error) {
    const message = error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message)
      ? 'Debes verificar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada y la carpeta de spam.'
      : error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : error.message;
    renderLogin(message);
    return;
  }
  await loadSession();
}

async function loadSession() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return renderLogin();
  if (!user.email_confirmed_at) { await supabase.auth.signOut(); return renderLogin('Debes confirmar tu correo desde el enlace que enviamos a tu bandeja de entrada.'); }
  currentUser = user;
  const { data, error } = await supabase.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
  if (error || !data) {
    await supabase.auth.signOut();
    return renderLogin(error ? 'No se pudo verificar el permiso de administrador. Revisa la política SQL del proyecto.' : 'Esta cuenta no tiene permisos de administrador.');
  }
  renderDashboard();
}

function renderDashboard(active = 'overview') {
  const sections = [
    ['overview','grid','Resumen'],
    ['codes','key','Códigos de activación'],
    ['content','tv','Fuentes de contenido'],
    ['devices','devices','Dispositivos'],
    ['settings','settings','Configuración']
  ];
  root.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        <div class="side-brand"><img class="side-logo" src="/walker-tv-logo.svg" alt="WALKER TV — Panel Administrativo" /></div>
        <div class="workspace-label">PLATAFORMA</div>
        <nav>${sections.map(([id,ico,label]) => `<button class="nav-item ${active===id?'active':''}" data-page="${id}">${icon(ico)}<span>${label}</span>${id==='codes'?'<i class="nav-dot"></i>':''}</button>`).join('')}</nav>
        <div class="sidebar-bottom"><div class="admin-chip"><div class="avatar"><img src="/walker-tv-logo.svg" alt="WALKER TV" /></div><div class="admin-meta"><b>${escapeHtml(currentUser?.user_metadata?.username || 'Administrador')}</b><small>${escapeHtml(currentUser?.email || '')}</small></div></div><button class="logout-button" id="logout">${icon('logout')}<span>Cerrar sesión</span></button></div>
      </aside>
      <main class="main-area">
        <header class="topbar"><button class="mobile-menu" id="mobile-menu" aria-label="Abrir menú">${icon('menu')}</button><div class="crumb">WALKER TV <span>/</span> <b>${sections.find(s=>s[0]===active)?.[2]}</b></div><div class="topbar-right"><span class="status-pill"><i></i> SISTEMA CONECTADO</span><div class="top-avatar"><img src="/walker-tv-logo.svg" alt="WALKER TV" /></div></div></header>
        <section class="page-content">
          <div class="page-heading"><div><span class="eyebrow">PANEL DE CONTROL</span><h1>${active==='overview'?'Resumen general':sections.find(s=>s[0]===active)?.[2]}</h1><p>Administra tu servicio WALKER TV de forma sencilla y segura.</p></div><span class="date-chip">PANEL ADMIN WALKER TV</span></div>
          ${pageContent(active)}
        </section>
        <footer class="footer">PANEL ADMIN WALKER TV <span>•</span> CONSOLA PRIVADA</footer>
      </main>
    </div>`;
  root.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', () => renderDashboard(btn.dataset.page)));
  if (active === 'content') renderContentSources();
  if (active === 'codes' || active === 'devices') renderActivationCodes(active);
  document.querySelector('#logout').addEventListener('click', async () => { await supabase.auth.signOut(); currentUser = null; renderLogin(); });
  document.querySelector('#mobile-menu').addEventListener('click', () => document.querySelector('#sidebar').classList.toggle('open'));
}

function pageContent(active) {
  if (active === 'overview') return `
    <div class="welcome-banner"><div><span class="eyebrow">BIENVENIDO AL CENTRO DE CONTROL</span><h2>Todo WALKER TV,<br><em>bajo control.</em></h2><p>Desde aquí podrás gestionar las licencias, los equipos y el contenido de tu plataforma.</p></div><div class="banner-orbit"><div class="orbit-ring"></div><div class="orbit-core"><img src="/walker-tv-logo.svg" alt="WALKER TV" /></div><span class="orbit-dot"></span></div></div>
    <div class="section-title"><div><h3>Administración</h3><p>Accesos directos a las herramientas principales</p></div></div>
    <div class="feature-grid">
      <button class="feature-card" data-page="codes"><div class="feature-icon purple">${icon('key')}</div><h3>Códigos de activación</h3><p>Crea y administra códigos, duración y estados.</p><span>Administrar <b>↗</b></span></button>
      <button class="feature-card" data-page="content"><div class="feature-icon blue">${icon('tv')}</div><h3>Fuentes de contenido</h3><p>Prepara conexiones M3U y Xtream Codes.</p><span>Configurar <b>↗</b></span></button>
      <button class="feature-card" data-page="devices"><div class="feature-icon green">${icon('devices')}</div><h3>Dispositivos</h3><p>Consulta los equipos vinculados a cada licencia.</p><span>Ver dispositivos <b>↗</b></span></button>
    </div>
    <div class="notice-card"><div class="notice-symbol">i</div><div><b>Configuración inicial</b><p>El acceso de administrador ya está preparado. Las operaciones de licencias y contenido se habilitarán al conectar las funciones seguras del servidor.</p></div></div>`;
  if (active === 'codes' || active === 'devices') return `<div id="activation-codes-root"><div class="empty-state"><div class="empty-icon">${icon('key')}</div><h2>Cargando códigos…</h2></div></div>`;
  if (active === 'content') return `<div id="content-sources-root"><div class="empty-state"><div class="empty-icon">${icon('tv')}</div><h2>Cargando fuentes…</h2></div></div>`;
  const copy = {
    codes:['Gestiona licencias de WALKER TV','Aquí podrás generar códigos, definir su duración, asignar dispositivos y bloquear accesos.','La gestión de códigos estará disponible cuando conectemos el servicio seguro de activación.'],
    content:['Administra tus listas y proveedores','Aquí podrás registrar listas M3U o conexiones Xtream Codes para distribuir contenido autorizado.','Las credenciales se almacenarán cifradas en el servidor; no se guardarán en el navegador.'],
    devices:['Controla los equipos autorizados','Consulta los dispositivos asociados a los códigos de activación y administra sus permisos.','La lista de dispositivos aparecerá cuando conectemos el servicio de activación.'],
    settings:['Preferencias del panel','Ajustes generales y datos de la plataforma.','Más opciones estarán disponibles en la siguiente etapa.']
  }[active];
  return `<div class="empty-state"><div class="empty-icon">${icon(active==='codes'?'key':active==='content'?'tv':active==='devices'?'devices':'settings')}</div><span class="eyebrow">MÓDULO PREPARADO</span><h2>${copy[0]}</h2><p>${copy[1]}</p><div class="coming-soon">${copy[2]}</div></div>`;
}


async function renderActivationCodes(active = 'codes') {
  const host = document.querySelector('#activation-codes-root');
  if (!host) return;
  const [{ data: requests, error }, { data: sources, error: sourcesError }] = await Promise.all([
    supabase.from('activation_requests')
      .select('id,device_id,device_name,activation_code,status,content_source_id,created_at,last_seen_at,activated_at,expires_at')
      .order('created_at', { ascending: false }).limit(200),
    supabase.from('content_sources').select('id,name,is_active').order('created_at', { ascending: false })
  ]);
  if (error || sourcesError) {
    host.innerHTML = '<div class="source-alert error">No se pudieron cargar los códigos o las listas. Verifica que ejecutaste los SQL de activación, fuentes y asignación de listas.</div>';
    return;
  }
  const activeOnly = active === 'devices';
  const visible = activeOnly ? requests.filter(item => item.status === 'active') : requests;
  const sourceNames = Object.fromEntries(sources.map(source => [source.id, source.name]));
  const counts = {
    pending: requests.filter(item => item.status === 'pending').length,
    active: requests.filter(item => item.status === 'active').length,
    blocked: requests.filter(item => item.status === 'blocked').length
  };
  const date = value => value ? new Date(value).toLocaleString('es-HN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  host.innerHTML = `
    <div class="sources-intro"><div><span class="eyebrow">CONTROL DE ACCESO</span><h2>${activeOnly ? 'Dispositivos activados' : 'Activar dispositivo y asignar lista'}</h2><p>${activeOnly ? 'Equipos autorizados y la lista que tiene asignada cada uno.' : 'Escribe el código que aparece en la aplicación y selecciona la lista que recibirá ese dispositivo.'}</p></div><button class="source-list-heading-button" id="refresh-activation">Actualizar</button></div>
    <div class="activation-stats"><div><small>Pendientes</small><b>${counts.pending}</b></div><div><small>Activados</small><b>${counts.active}</b></div><div><small>Bloqueados</small><b>${counts.blocked}</b></div></div>
    ${activeOnly ? '' : `
    <form class="source-form activation-assign-form" id="activation-assign-form">
      <div class="source-form-heading"><div><h3>Activación manual</h3><p>El cliente solo debe compartirte el código que ve en su pantalla.</p></div></div>
      <label>Código de activación<input id="manual-activation-code" name="activation_code" maxlength="10" minlength="10" placeholder="Ej. A1B2C3D4E5" autocomplete="off" required></label>
      <label>Lista que recibirá este dispositivo<select id="activation-source-id" name="source_id" required><option value="">Selecciona una lista…</option>${sources.filter(source => source.is_active).map(source => `<option value="${source.id}">${escapeHtml(source.name)}</option>`).join('')}</select></label>
      <div class="source-form-actions"><button class="primary-button" type="submit" ${sources.some(source => source.is_active) ? '' : 'disabled'}>Activar y asignar lista <span>→</span></button></div>
      <p class="source-feedback" id="activation-assign-feedback" role="status"></p>
    </form>`}
    <section class="activation-panel">
      <div class="activation-panel-head"><div><h3>${activeOnly ? 'Equipos autorizados' : 'Códigos recibidos de la aplicación'}</h3><p>${visible.length} registro(s) · Se muestran los últimos 200</p></div></div>
      <div class="activation-table-wrap">
        ${visible.length ? `<table class="activation-table"><thead><tr><th>Dispositivo</th><th>Código</th><th>Lista asignada</th><th>Estado</th><th>Última conexión</th><th>Acción</th></tr></thead><tbody>${visible.map(item => `
          <tr><td><b>${escapeHtml(item.device_name || 'Dispositivo WALKER TV')}</b><small>${escapeHtml(item.device_id.slice(0, 12))}… · Solicitado ${date(item.created_at)}</small></td>
          <td><code class="activation-code">${escapeHtml(item.activation_code)}</code></td>
          <td>${escapeHtml(sourceNames[item.content_source_id] || 'Sin asignar')}</td>
          <td><span class="activation-status ${item.status}">${item.status === 'active' ? 'ACTIVADO' : item.status === 'blocked' ? 'BLOQUEADO' : 'PENDIENTE'}</span></td>
          <td>${date(item.last_seen_at)}${item.expires_at ? '<small>Vence: '+date(item.expires_at)+'</small>' : ''}</td>
          <td class="activation-actions">${item.status === 'active' ? '<button class="muted-action" data-block-device="'+item.id+'">Bloquear</button>' : '<button data-use-code="'+escapeHtml(item.activation_code)+'">Asignar lista</button>'}</td></tr>`).join('')}</tbody></table>` : '<div class="source-empty">Todavía no hay dispositivos solicitando activación. Cuando alguien abra WALKER TV, su código aparecerá aquí.</div>'}
      </div>
    </section>
    <div class="source-security-note"><b>Funcionamiento:</b> introduce el código manualmente, elige una lista activa y confirma. La app consultará esa lista y mostrará su catálogo; no se reproducen transmisiones.</div>`;
  document.querySelector('#refresh-activation')?.addEventListener('click', () => renderActivationCodes(active));
  document.querySelectorAll('[data-use-code]').forEach(button => button.addEventListener('click', () => {
    const field = document.querySelector('#manual-activation-code');
    if (!field) return;
    field.value = button.dataset.useCode;
    field.focus();
    document.querySelector('#activation-source-id')?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));
  document.querySelector('#activation-assign-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const feedback = document.querySelector('#activation-assign-feedback');
    const code = String(new FormData(form).get('activation_code') || '').trim().toUpperCase();
    const sourceId = String(new FormData(form).get('source_id') || '');
    if (!code || !sourceId) { feedback.textContent = 'Escribe el código y selecciona una lista.'; return; }
    button.disabled = true;
    button.textContent = 'Activando…';
    const { data, error: updateError } = await supabase.from('activation_requests')
      .update({ status: 'active', content_source_id: sourceId, activated_at: new Date().toISOString() })
      .eq('activation_code', code)
      .select('id')
      .maybeSingle();
    if (updateError || !data) {
      feedback.textContent = updateError ? 'No se pudo activar: ' + updateError.message : 'No encontramos ese código. Verifica que esté escrito correctamente.';
      button.disabled = false;
      button.innerHTML = 'Activar y asignar lista <span>→</span>';
      return;
    }
    feedback.textContent = 'Dispositivo activado y lista asignada correctamente.';
    renderActivationCodes(active);
  });
  document.querySelectorAll('[data-block-device]').forEach(button => button.addEventListener('click', async () => {
    if (!confirm('¿Bloquear este dispositivo? Dejará de tener acceso a WALKER TV.')) return;
    button.disabled = true;
    const { error: updateError } = await supabase.from('activation_requests')
      .update({ status: 'blocked' }).eq('id', button.dataset.blockDevice);
    if (updateError) { alert('No se pudo bloquear: ' + updateError.message); button.disabled = false; return; }
    renderActivationCodes(active);
  }));
}

async function renderContentSources(editing = null) {
  const host = document.querySelector('#content-sources-root');
  if (!host) return;
  const { data: sources, error } = await supabase.from('content_sources')
    .select('id,name,source_type,server_url,m3u_url,username,is_active,created_at')
    .order('created_at', { ascending: false });
  if (error) {
    host.innerHTML = '<div class="source-alert error">No se pudieron cargar las listas. Ejecuta primero el SQL de configuración que está en el repositorio.</div>';
    return;
  }
  const selected = editing ? sources.find(x => x.id === editing) : null;
  host.innerHTML = `
    <div class="sources-intro"><div><span class="eyebrow">BIBLIOTECA DE CONTENIDO</span><h2>Conecta tus listas</h2><p>Agrega proveedores Xtream Codes o enlaces M3U para administrar las fuentes de WALKER TV.</p></div><span class="source-count">${sources.length} fuente(s)</span></div>
    <div class="source-layout">
      <form class="source-form" id="source-form" novalidate>
        <div class="source-form-heading"><div><h3>${selected ? 'Editar fuente' : 'Añadir nueva lista'}</h3><p>Los datos de acceso quedan protegidos por las políticas de administrador.</p></div></div>
        <label>Nombre para identificarla<input name="name" maxlength="80" placeholder="Ej. Mi proveedor principal" value="${escapeHtml(selected?.name || '')}" required></label>
        <label>Tipo de lista<select name="source_type" id="source-type"><option value="xtream" ${(!selected || selected.source_type==='xtream')?'selected':''}>Xtream Codes</option><option value="m3u" ${selected?.source_type==='m3u'?'selected':''}>Lista M3U</option></select></label>
        <div id="xtream-fields" ${selected?.source_type==='m3u'?'hidden':''}>
          <label>URL del servidor<input name="server_url" type="url" placeholder="https://servidor.com:8080" value="${escapeHtml(selected?.server_url || '')}"></label>
          <label>Usuario<input name="username" autocomplete="off" placeholder="Usuario Xtream" value="${escapeHtml(selected?.username || '')}"></label>
          <label>Contraseña ${selected ? '<small>(déjala vacía para conservar la actual)</small>' : ''}<input name="password" type="password" autocomplete="new-password" placeholder="${selected?'Nueva contraseña (opcional)':'Contraseña Xtream'}" ${selected?'':'required'}></label>
        </div>
        <div id="m3u-fields" ${selected?.source_type==='m3u'?'':'hidden'}>
          <label>URL de la lista M3U<input name="m3u_url" type="url" placeholder="https://ejemplo.com/lista.m3u" value="${escapeHtml(selected?.m3u_url || '')}"></label>
        </div>
        <label class="source-check"><input name="is_active" type="checkbox" ${selected?.is_active===false?'':'checked'}> Activar esta fuente</label>
        <div class="source-form-actions"><button class="primary-button" type="submit">${selected?'Guardar cambios':'Guardar lista'} <span>→</span></button>${selected?'<button class="source-cancel" type="button" id="cancel-edit">Cancelar</button>':''}</div>
        <p class="source-feedback" id="source-feedback" role="status"></p>
      </form>
      <section class="source-list"><div class="source-list-heading"><h3>Fuentes guardadas</h3><button type="button" id="reload-sources">Actualizar</button></div>
      ${sources.length ? sources.map(source => `
        <article class="source-item">
          <div class="source-item-top"><span class="source-type-badge">${source.source_type==='xtream'?'XTREAM CODES':'M3U'}</span><span class="source-state ${source.is_active?'on':'off'}">${source.is_active?'Activa':'Pausada'}</span></div>
          <h4>${escapeHtml(source.name)}</h4><p>${source.source_type==='xtream'?escapeHtml(source.server_url || ''):escapeHtml(source.m3u_url || '')}</p>
          ${source.source_type==='xtream'?'<small>Usuario: '+escapeHtml(source.username || '')+' · Contraseña protegida</small>':''}
          <div class="source-actions"><button data-manage-source="${source.id}">Ver contenido</button><button data-edit-source="${source.id}">Editar</button><button data-toggle-source="${source.id}" data-active="${source.is_active}">${source.is_active?'Pausar':'Activar'}</button><button class="danger" data-delete-source="${source.id}">Eliminar</button></div>
        </article>`).join('') : '<div class="source-empty">Todavía no has añadido listas. Usa el formulario para conectar tu primera fuente.</div>'}
      </section>
    </div>
    <div class="source-security-note"><b>Importante:</b> guarda únicamente listas y credenciales que tengas autorización para utilizar. Esta pantalla registra las fuentes en la base de datos; la reproducción en la app requiere conectar el servicio de catálogo y el reproductor.</div>`;
  const form = document.querySelector('#source-form');
  const type = document.querySelector('#source-type');
  const updateType = () => {
    document.querySelector('#xtream-fields').hidden = type.value !== 'xtream';
    document.querySelector('#m3u-fields').hidden = type.value !== 'm3u';
  };
  type.addEventListener('change', updateType);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const feedback = document.querySelector('#source-feedback');
    const values = new FormData(form);
    const sourceType = String(values.get('source_type') || '');
    const payload = {
      name: String(values.get('name') || '').trim(),
      source_type: sourceType,
      server_url: sourceType === 'xtream' ? String(values.get('server_url') || '').trim().replace(/\/$/, '') : null,
      username: sourceType === 'xtream' ? String(values.get('username') || '').trim() : null,
      m3u_url: sourceType === 'm3u' ? String(values.get('m3u_url') || '').trim() : null,
      is_active: values.get('is_active') === 'on'
    };
    const password = String(values.get('password') || '');
    const validUrl = value => { try { const url = new URL(value); return ['http:','https:'].includes(url.protocol); } catch { return false; } };
    if (!payload.name) {
      feedback.textContent = 'Escribe un nombre para identificar la lista.';
      return;
    }
    if (sourceType === 'xtream' && (!validUrl(payload.server_url) || !payload.username || (!selected && !password))) {
      feedback.textContent = 'Completa la URL del servidor, el usuario y la contraseña de Xtream Codes.';
      return;
    }
    if (sourceType === 'm3u' && !validUrl(payload.m3u_url)) {
      feedback.textContent = 'Introduce una URL M3U válida que comience con http:// o https://.';
      return;
    }
    if (sourceType === 'xtream' && password) payload.password = password;
    else if (sourceType === 'm3u' || selected?.source_type !== 'xtream') payload.password = null;

    button.disabled = true;
    button.textContent = 'Guardando…';
    feedback.textContent = 'Conectando con la base de datos…';
    try {
      let result;
      if (selected) result = await supabase.from('content_sources').update(payload).eq('id', selected.id);
      else result = await supabase.from('content_sources').insert(payload);
      if (result.error) {
        feedback.textContent = 'No se pudo guardar: ' + result.error.message;
        return;
      }
      await renderContentSources();
    } catch (error) {
      feedback.textContent = 'Error al guardar: ' + (error?.message || 'No se pudo completar la solicitud.');
    } finally {
      button.disabled = false;
      button.textContent = selected ? 'Guardar cambios' : 'Guardar lista';
    }
  });
  document.querySelector('#reload-sources').onclick = () => renderContentSources();
  document.querySelector('#cancel-edit')?.addEventListener('click', () => renderContentSources());
  document.querySelectorAll('[data-edit-source]').forEach(button => button.onclick = () => renderContentSources(button.dataset.editSource));
  document.querySelectorAll('[data-toggle-source]').forEach(button => button.onclick = async () => {
    const { error: updateError } = await supabase.from('content_sources').update({ is_active: button.dataset.active !== 'true' }).eq('id', button.dataset.toggleSource);
    if (updateError) alert('No se pudo cambiar el estado: ' + updateError.message);
    else renderContentSources();
  });
  document.querySelectorAll('[data-delete-source]').forEach(button => button.onclick = async () => {
    if (!confirm('¿Eliminar esta fuente de contenido?')) return;
    const { error: deleteError } = await supabase.from('content_sources').delete().eq('id', button.dataset.deleteSource);
    if (deleteError) alert('No se pudo eliminar: ' + deleteError.message);
    else renderContentSources();
  });
  document.querySelectorAll('[data-manage-source]').forEach(button => button.onclick = () => {
    const source = sources.find(item => item.id === button.dataset.manageSource);
    if (source) renderSourceItems(source);
  });
}

async function renderSourceItems(source, editingItem = null) {
  const host = document.querySelector('#content-sources-root');
  if (!host) return;
  // Supabase/PostgREST limita por defecto cada respuesta a 1,000 filas.
  // Paginar para mostrar el catálogo completo de listas grandes.
  let items = [];
  let offset = 0;
  let error = null;
  while (true) {
    const page = await supabase.from('content_items')
      .select('*').eq('source_id', source.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + 999);
    if (page.error) { error = page.error; break; }
    const batch = page.data || [];
    items.push(...batch);
    if (batch.length < 1000) break;
    offset += 1000;
  }
  if (error) {
    host.innerHTML = '<div class="source-alert error">No se pudo cargar el contenido. Ejecuta el SQL de contenido adicional que está en el repositorio.</div><button class="source-cancel" id="back-sources">Volver a las listas</button>';
    const searchInput = document.querySelector('#catalog-search');
  const filterSelect = document.querySelector('#catalog-filter');
  const applyCatalogFilters = () => {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const kind = filterSelect?.value || 'all';
    document.querySelectorAll('#catalog-items .catalog-item').forEach(card => {
      const matchesText = (card.dataset.search || '').includes(query);
      const matchesKind = kind === 'all' || card.dataset.kind === kind;
      card.hidden = !(matchesText && matchesKind);
    });
    document.querySelectorAll('#catalog-items .series-group').forEach(group => {
      const visible = [...group.querySelectorAll('.catalog-item')].some(card => !card.hidden);
      group.hidden = !visible;
      if (query && visible) group.open = true;
    });
  };
  searchInput?.addEventListener('input', applyCatalogFilters);
  filterSelect?.addEventListener('change', applyCatalogFilters);
  document.querySelector('#back-sources').onclick = () => renderContentSources();
    return;
  }
  const editing = editingItem ? items.find(item => item.id === editingItem) : null;
  const typeNames = {channel:'Canal',movie:'Película',series:'Serie',episode:'Episodio'};
  const renderItemCard = item => `
    <article class="source-item catalog-item" data-kind="${item.content_type}" data-search="${escapeHtml((item.title+' '+(item.category||'')+' '+(item.parent_title||'')).toLowerCase())}">
      <div class="source-item-top"><span class="source-type-badge">${typeNames[item.content_type] || 'Contenido'}${item.is_imported?' · IMPORTADO':' · MANUAL'}</span><span class="source-state ${item.is_active?'on':'off'}">${item.is_active?'Visible':'Oculto'}</span></div>
      <h4>${escapeHtml(item.title)}</h4><p>${escapeHtml(item.category || item.parent_title || 'Sin categoría')}</p>
      <div class="source-actions"><button data-edit-item="${item.id}">Editar</button><button data-toggle-item="${item.id}" data-active="${item.is_active}">${item.is_active?'Ocultar':'Mostrar'}</button><button class="danger" data-delete-item="${item.id}">Eliminar</button></div>
    </article>`;
  const episodes = items.filter(item => item.content_type === 'episode');
  const groupedEpisodes = new Map();
  for (const episode of episodes) {
    const key = (episode.parent_title || 'Sin serie asignada').toLowerCase();
    if (!groupedEpisodes.has(key)) groupedEpisodes.set(key, []);
    groupedEpisodes.get(key).push(episode);
  }
  const catalogueHtml = items.filter(item => item.content_type !== 'episode').map(item => {
    if (item.content_type !== 'series') return renderItemCard(item);
    const children = groupedEpisodes.get(item.title.toLowerCase()) || [];
    return `<details class="series-group"><summary><span>${escapeHtml(item.title)}</span><small>${children.length} episodio(s)</small></summary>${renderItemCard(item)}<div class="episode-list">${children.length ? children.map(renderItemCard).join('') : '<p class="source-empty">Esta serie todavía no tiene episodios importados.</p>'}</div></details>`;
  }).join('') + [...groupedEpisodes.entries()].filter(([key]) => !items.some(item => item.content_type==='series' && item.title.toLowerCase()===key)).map(([key, children]) => `<details class="series-group"><summary><span>${escapeHtml(children[0]?.parent_title || 'Episodios sin serie')}</span><small>${children.length} episodio(s)</small></summary><div class="episode-list">${children.map(renderItemCard).join('')}</div></details>`).join('');
  host.innerHTML = `
    <div class="sources-intro"><div><span class="eyebrow">ADMINISTRACIÓN POR LISTA</span><h2>${escapeHtml(source.name)}</h2><p>Catálogo importado de la lista y contenido que agregues manualmente.</p></div><div class="source-actions"><span class="source-count">${items.length} elemento(s)</span><button type="button" id="import-source-catalog">Importar / actualizar catálogo</button></div></div>
    <div class="source-layout">
      <form class="source-form" id="item-form" novalidate>
        <div class="source-form-heading"><div><h3>${editing ? 'Editar contenido' : 'Añadir contenido'}</h3><p>Agrega canales, películas, series o episodios adicionales.</p></div></div>
        <label>Tipo de contenido<select name="content_type"><option value="channel" ${editing?.content_type==='channel'?'selected':''}>Canal</option><option value="movie" ${editing?.content_type==='movie'?'selected':''}>Película</option><option value="series" ${editing?.content_type==='series'?'selected':''}>Serie</option><option value="episode" ${editing?.content_type==='episode'?'selected':''}>Episodio</option></select></label>
        <label>Nombre<input name="title" maxlength="180" required placeholder="Nombre del contenido" value="${escapeHtml(editing?.title || '')}"></label>
        <label>URL de reproducción<input name="stream_url" type="url" required placeholder="https://..." value="${escapeHtml(editing?.stream_url || '')}"></label>
        <label>Nombre de serie (si es episodio)<input name="parent_title" maxlength="180" placeholder="Serie a la que pertenece" value="${escapeHtml(editing?.parent_title || '')}"></label>
        <label>Categoría<input name="category" maxlength="100" placeholder="Ej. Deportes, Acción, Infantil" value="${escapeHtml(editing?.category || '')}"></label>
        <label>URL de imagen o póster<input name="poster_url" type="url" placeholder="https://..." value="${escapeHtml(editing?.poster_url || '')}"></label>
        <label>Descripción<textarea name="description" rows="3" placeholder="Descripción opcional">${escapeHtml(editing?.description || '')}</textarea></label>
        <label class="source-check"><input name="is_active" type="checkbox" ${editing?.is_active===false?'':'checked'}> Mostrar en la lista</label>
        <div class="source-form-actions"><button class="primary-button" type="submit">${editing?'Guardar cambios':'Añadir contenido'} <span>→</span></button>${editing?'<button class="source-cancel" type="button" id="cancel-item-edit">Cancelar</button>':''}<button class="source-cancel" type="button" id="back-sources">Volver a las listas</button></div>
        <p class="source-feedback" id="item-feedback" role="status"></p>
      </form>
      <section class="source-list"><div class="source-list-heading"><h3>Catálogo de esta lista</h3><span>${items.length} registros</span></div>
      <div class="catalog-stats"><span>TV en vivo <b>${items.filter(x=>x.content_type==='channel').length}</b></span><span>Películas <b>${items.filter(x=>x.content_type==='movie').length}</b></span><span>Series <b>${items.filter(x=>x.content_type==='series').length}</b></span><span>Episodios <b>${episodes.length}</b></span></div>
      <input id="catalog-search" class="catalog-search" type="search" placeholder="Buscar por nombre o categoría…">
      <select id="catalog-filter" class="catalog-filter"><option value="all">Todo el contenido</option><option value="channel">TV en vivo</option><option value="movie">Películas</option><option value="series">Series</option><option value="episode">Episodios</option></select>
      <div id="catalog-items">${items.length ? catalogueHtml : '<div class="source-empty">Todavía no hay contenido. Pulsa “Importar / actualizar catálogo” para cargar lo que contiene la lista.</div>'}</div>
      </section>
    </div>
    <div class="source-security-note"><b>Modo catálogo:</b> WALKER TV organiza y administra los datos de tus listas. No incluye reproductor ni inicia transmisiones desde este panel.</div>`;
  document.querySelector('#back-sources').onclick = () => renderContentSources();
  document.querySelector('#import-source-catalog').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = 'Importando catálogo…';
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Tu sesión expiró. Inicia sesión nuevamente.');
      const response = await fetch('/api/import-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({ sourceId: source.id })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo importar la lista.');
      alert(result.message + ' Elementos: ' + result.imported);
      await renderSourceItems(source);
    } catch (error) {
      alert('No se pudo importar: ' + (error?.message || 'Error desconocido'));
      button.disabled = false;
      button.textContent = 'Importar / actualizar catálogo';
    }
  });
  document.querySelector('#cancel-item-edit')?.addEventListener('click', () => renderSourceItems(source));
  document.querySelector('#item-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget, feedback = document.querySelector('#item-feedback');
    const button = form.querySelector('button[type="submit"]');
    const values = new FormData(form);
    const payload = {
      source_id: source.id,
      content_type: String(values.get('content_type') || 'channel'),
      title: String(values.get('title') || '').trim(),
      stream_url: String(values.get('stream_url') || '').trim(),
      parent_title: String(values.get('parent_title') || '').trim() || null,
      category: String(values.get('category') || '').trim() || null,
      poster_url: String(values.get('poster_url') || '').trim() || null,
      description: String(values.get('description') || '').trim() || null,
      is_active: values.get('is_active') === 'on'
    };
    const validUrl = value => { try { const u = new URL(value); return ['http:','https:'].includes(u.protocol); } catch { return false; } };
    if (!payload.title || !validUrl(payload.stream_url)) { feedback.textContent = 'Escribe un nombre y una URL de reproducción válida (http o https).'; return; }
    if (payload.poster_url && !validUrl(payload.poster_url)) { feedback.textContent = 'La URL del póster debe comenzar con http:// o https://.'; return; }
    button.disabled = true; button.textContent = 'Guardando…';
    const result = editing
      ? await supabase.from('content_items').update(payload).eq('id', editing.id).eq('source_id', source.id)
      : await supabase.from('content_items').insert(payload);
    if (result.error) { feedback.textContent = 'No se pudo guardar: ' + result.error.message; button.disabled=false; button.textContent=editing?'Guardar cambios':'Añadir contenido'; return; }
    await renderSourceItems(source);
  });
  document.querySelectorAll('[data-edit-item]').forEach(button => button.onclick = () => renderSourceItems(source, button.dataset.editItem));
  document.querySelectorAll('[data-toggle-item]').forEach(button => button.onclick = async () => {
    const {error} = await supabase.from('content_items').update({is_active:button.dataset.active!=='true'}).eq('id',button.dataset.toggleItem).eq('source_id',source.id);
    if (error) alert('No se pudo cambiar el estado: '+error.message); else renderSourceItems(source);
  });
  document.querySelectorAll('[data-delete-item]').forEach(button => button.onclick = async () => {
    if (!confirm('¿Eliminar este elemento de contenido?')) return;
    const {error} = await supabase.from('content_items').delete().eq('id',button.dataset.deleteItem).eq('source_id',source.id);
    if (error) alert('No se pudo eliminar: '+error.message); else renderSourceItems(source);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  root.innerHTML = `<main class="config-error"><img class="error-logo" src="/walker-tv-logo.svg" alt="WALKER TV" /><span class="eyebrow">CONFIGURACIÓN PENDIENTE</span><h1>PANEL ADMIN WALKER TV</h1><p>El proyecto está preparado. Falta configurar las variables de entorno de Supabase para habilitar el inicio de sesión.</p><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_ANON_KEY</code><p class="muted">Consulta el archivo README.md de esta carpeta para continuar.</p></main>`;
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      // Conserva la sesión en este navegador incluso al cerrar y volver a abrir la página.
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage
    }
  });
  // La sesión se restaura automáticamente desde localStorage al cargar el panel.
  // No consultamos Supabase dentro del callback para evitar bloquear el ciclo de autenticación.
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      currentUser = null;
      renderLogin();
    }
  });
  loadSession();
}
