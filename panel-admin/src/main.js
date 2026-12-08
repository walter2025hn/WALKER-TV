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

function renderVerification(email, message = '') {
  root.innerHTML = `
    <main class="auth-layout">
      <section class="auth-art">
        <div class="auth-glow"></div>
        <div class="brand-lockup"><img class="auth-logo" src="/walker-tv-logo.svg" alt="WALKER TV — Panel Administrativo" /></div>
        <div class="auth-copy"><span class="eyebrow">VERIFICACIÓN DE CUENTA</span><h1>Un paso más.<br><em>Tu acceso seguro.</em></h1><p>Confirma que tienes acceso al correo electrónico registrado.</p></div>
        <div class="auth-foot">PANEL ADMIN WALKER TV <span>•</span> ACCESO PRIVADO</div>
      </section>
      <section class="auth-side">
        <form class="login-card" id="verify-form">
          <div class="mobile-brand"><img class="mobile-logo" src="/walker-tv-logo.svg" alt="WALKER TV" /></div>
          <span class="eyebrow">CÓDIGO DE SEGURIDAD</span>
          <h2>Verifica tu correo</h2>
          <p class="muted">Enviamos un código de 6 dígitos a <b>${escapeHtml(email)}</b>. Escríbelo aquí para activar tu cuenta.</p>
          <input type="hidden" name="email" value="${escapeHtml(email)}" />
          <label for="email-code">Código de verificación</label>
          <input id="email-code" name="token" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" minlength="6" maxlength="6" placeholder="000000" required />
          <div class="form-message" role="status">${escapeHtml(message)}</div>
          <button class="primary-button" type="submit">Verificar correo <span>→</span></button>
          <p class="auth-switch">¿No recibiste el código? <button type="button" id="resend-code">Reenviar código</button></p>
          <p class="auth-switch"><button type="button" id="back-login">Volver al inicio de sesión</button></p>
          <div class="secure-note">${icon('shield')} Código temporal de un solo uso</div>
        </form>
      </section>
    </main>`;
  document.querySelector('#verify-form').addEventListener('submit', verifyEmailCode);
  document.querySelector('#resend-code').addEventListener('click', async () => {
    const button = document.querySelector('#resend-code');
    button.disabled = true;
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    renderVerification(email, error ? error.message : 'Te enviamos un nuevo código. Revisa tu correo y spam.');
  });
  document.querySelector('#back-login').addEventListener('click', () => renderLogin());
}

async function verifyEmailCode(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const email = String(form.get('email')).trim();
  const token = String(form.get('token')).trim();
  const button = event.currentTarget.querySelector('.primary-button');
  button.disabled = true;
  button.textContent = 'Verificando código…';
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
  if (error) return renderVerification(email, 'El código no es válido o ha caducado. Comprueba los 6 dígitos o solicita otro.');
  await loadSession();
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
  if (data.user && !data.user.email_confirmed_at) return renderVerification(String(form.get('email')).trim(), 'Revisa tu correo: te enviamos un código de 6 dígitos.');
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
  if (!user.email_confirmed_at) {
    await supabase.auth.signOut();
    return renderVerification(user.email || '', 'Tu correo aún no está verificado. Introduce el código de 6 dígitos que enviamos a tu email.');
  }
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
  const copy = {
    codes:['Gestiona licencias de WALKER TV','Aquí podrás generar códigos, definir su duración, asignar dispositivos y bloquear accesos.','La gestión de códigos estará disponible cuando conectemos el servicio seguro de activación.'],
    content:['Administra tus listas y proveedores','Aquí podrás registrar listas M3U o conexiones Xtream Codes para distribuir contenido autorizado.','Las credenciales se almacenarán cifradas en el servidor; no se guardarán en el navegador.'],
    devices:['Controla los equipos autorizados','Consulta los dispositivos asociados a los códigos de activación y administra sus permisos.','La lista de dispositivos aparecerá cuando conectemos el servicio de activación.'],
    settings:['Preferencias del panel','Ajustes generales y datos de la plataforma.','Más opciones estarán disponibles en la siguiente etapa.']
  }[active];
  return `<div class="empty-state"><div class="empty-icon">${icon(active==='codes'?'key':active==='content'?'tv':active==='devices'?'devices':'settings')}</div><span class="eyebrow">MÓDULO PREPARADO</span><h2>${copy[0]}</h2><p>${copy[1]}</p><div class="coming-soon">${copy[2]}</div></div>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  root.innerHTML = `<main class="config-error"><img class="error-logo" src="/walker-tv-logo.svg" alt="WALKER TV" /><span class="eyebrow">CONFIGURACIÓN PENDIENTE</span><h1>PANEL ADMIN WALKER TV</h1><p>El proyecto está preparado. Falta configurar las variables de entorno de Supabase para habilitar el inicio de sesión.</p><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_ANON_KEY</code><p class="muted">Consulta el archivo README.md de esta carpeta para continuar.</p></main>`;
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) { currentUser = null; renderLogin(); }
  });
  loadSession();
}
