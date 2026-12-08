let catalog=[];
const isSportsChannel=x=>x.type==='Canal'&&(x.sports||/deport|sports|f[uú]tbol|football|soccer|espn|nba|nfl|tenis/i.test([x.title,x.group,x.genre].join(' ')));
let saved=JSON.parse(localStorage.getItem('walker-saved')||'[]'),current='home',activeFilters={genre:'',year:'',country:'',language:''};
const image=id=>id&&/^https?:\\/\\//i.test(id)?id:'https://images.unsplash.com/'+(id||'photo-1489599849927-2ee91cede3ba')+'?auto=format&fit=crop&w=600&q=80';
const card=x=>'<article class="media-card" data-title="'+x.title+'"><div class="poster"><img src="'+image(x.img||'photo-1489599849927-2ee91cede3ba')+'" alt="'+x.title+'" loading="lazy"></div><div class="media-title">'+x.title+'</div><div class="media-sub">'+x.type+' · '+x.year+' · '+(x.genre||'')+'</div></article>';
function featuredCard(x,i){return '<article class="media-card featured-card" data-title="'+x.title+'"><div class="poster"><img src="'+image(x.img||'photo-1489599849927-2ee91cede3ba')+'" alt="'+x.title+'" loading="lazy"><div class="featured-overlay"><span class="featured-tag">✦ DESTACADO</span><strong>'+x.title+'</strong><small>'+x.type+' · '+x.year+' · '+(x.genre||'')+'</small></div><span class="featured-rank">'+(i+1)+'</span></div></article>';}
function section(title,data,channelsOnly=false){const safe=data.filter(x=>channelsOnly?x.type==='Canal':x.type!=='Canal');return '<section class="section"><h2>'+title+'</h2><p>'+safe.length+' títulos disponibles</p>'+(safe.length?'<h3 class="subheading">✦ Destacados para ti</h3><div class="featured-row">'+safe.slice(0,5).map(featuredCard).join('')+'</div><h3 class="subheading">Explorar catálogo</h3><div class="cards">'+safe.map(card).join('')+'</div>':'<div class="empty">Todavía no hay contenido disponible.</div>')+'</section>';}
let heroTimer=null,heroIndex=0;
let heroSlides=catalog.filter(x=>x.type==='Película'||x.type==='Serie');
function showHeroSlide(index){
 const hero=document.getElementById('hero');if(!hero||!heroSlides.length)return;
 heroIndex=(index+heroSlides.length)%heroSlides.length;const x=heroSlides[heroIndex];
 hero.style.backgroundImage='linear-gradient(90deg,#080910 0%,#080910ed 35%,#08091080 67%,#08091035 100%),linear-gradient(0deg,#080910a8,transparent 55%),url("'+image(x.img)+'")';
 hero.innerHTML='<div class="hero-copy hero-slide-copy"><span class="hero-kicker"><i></i> DESTACADO · '+(heroIndex+1)+' DE '+heroSlides.length+'</span><h1>'+x.title+'<br><em>'+x.type+' destacada</em></h1><p>'+x.year+' · '+x.genre+' · '+x.country+'. Descubre este título en WALKER TV.</p><button id="explore"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg> Explorar catálogo</button><div class="hero-progress" aria-label="Destacado '+(heroIndex+1)+' de '+heroSlides.length+'">'+heroSlides.map((_,i)=>'<span class="'+(i===heroIndex?'active':'')+'"></span>').join('')+'</div></div>';
}
function startHeroRotation(){if(heroTimer)clearInterval(heroTimer);showHeroSlide(heroIndex);heroTimer=setInterval(()=>{if(current==='home')showHeroSlide(heroIndex+1);},20000);}
function home(){startHeroRotation();document.getElementById('content').innerHTML=section('Películas destacadas',catalog.filter(x=>x.type==='Película'))+section('Series para ti',catalog.filter(x=>x.type==='Serie'))+section('TV en vivo',catalog.filter(x=>x.type==='Canal'&&!isSportsChannel(x)),true);}
function sports(){document.getElementById('content').innerHTML=section('Deportes',catalog.filter(isSportsChannel),true);}
function filterPanel(){return '<div class="filter-panel">'+[['genre','Género'],['year','Año'],['country','País'],['language','Idioma']].map(([k,l])=>'<label>'+l+'<select id="filter-'+k+'"><option value="">Todos</option>'+[...new Set(catalog.filter(x=>x.type!=='Canal').map(x=>x[k]).filter(Boolean))].sort().map(v=>'<option>'+v+'</option>').join('')+'</select></label>').join('')+'<button id="clear-filters" class="filter-clear">Limpiar filtros</button></div>';}
function renderSearch(q=''){const query=q.trim().toLowerCase(),data=catalog.filter(x=>x.type!=='Canal'&&[x.title,x.genre,x.country,x.language,x.year].join(' ').toLowerCase().includes(query)&&Object.entries(activeFilters).every(([k,v])=>!v||String(x[k]||'')===v));document.getElementById('hero').style.display='none';document.getElementById('content').innerHTML='<section class="section"><h2>Buscar y filtrar</h2><p>Busca películas y series por título, género, año, país e idioma. Los canales permanecen fuera de este catálogo.</p>'+filterPanel()+'<div class="results-count">'+data.length+' resultados</div><div class="cards">'+(data.length?data.map(card).join(''):'<div class="empty">No encontramos títulos con esos filtros.</div>')+'</div></section>';Object.keys(activeFilters).forEach(k=>{const el=document.getElementById('filter-'+k);el.value=activeFilters[k];el.onchange=()=>{activeFilters[k]=el.value;renderSearch(document.getElementById('search').value);};});document.getElementById('clear-filters').onclick=()=>{activeFilters={genre:'',year:'',country:'',language:''};renderSearch('');};}

const defaults={theme:'Oscuro',palette:'ocean',accent:'#087cff',cardSize:'Normal',trailers:false,autoRefresh:false,player:'Predeterminado',quality:'Automática',audio:'Español',subtitles:'Automáticos',resume:true,device:'PC',animations:true,parental:false,hideAdult:true,pin:'',profile:'Principal',version:'1.0.0'};
let prefs={...defaults,...JSON.parse(localStorage.getItem('walker-settings')||'{}')};
const persist=()=>localStorage.setItem('walker-settings',JSON.stringify(prefs));
function settingsPage(){
 const toggle=(key,label,desc)=>'<label class="setting-toggle"><span><b>'+label+'</b><small>'+desc+'</small></span><input type="checkbox" data-setting="'+key+'" '+(prefs[key]?'checked':'')+'><i class="switch-ui"></i></label>';
 const select=(key,label,opts)=>'<label class="setting-field"><span>'+label+'</span><select data-setting="'+key+'">'+opts.map(v=>'<option value="'+v+'" '+(prefs[key]===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
 const section=(id,icon,title,desc,body)=>'<section class="settings-card" id="setting-'+id+'" data-settings-card data-search="'+(title+' '+desc).toLowerCase()+'"><div class="settings-heading"><span class="settings-icon">'+icon+'</span><div><h3>'+title+'</h3><p>'+desc+'</p></div><span class="settings-chevron">⌄</span></div><div class="settings-body">'+body+'</div></section>';
 document.getElementById('content').innerHTML='<section class="section settings-page"><div class="settings-hero"><div><span class="settings-kicker">PERSONALIZA TU EXPERIENCIA</span><h2>Configuración</h2><p>Todo a tu manera. Ajusta WALKER TV para que se sienta como tu espacio.</p></div><div class="settings-hero-orb">⚙</div></div><div class="settings-toolbar"><label class="settings-search"><span>⌕</span><input id="settings-search" placeholder="Buscar una configuración..."></label><button class="settings-reset" id="reset-settings">Restablecer</button></div><nav class="settings-jumps"><button data-jump="appearance" class="selected">Apariencia</button><button data-jump="catalog">Catálogo</button><button data-jump="playback">Reproducción</button><button data-jump="device">Rendimiento</button><button data-jump="privacy">Privacidad</button><button data-jump="profiles">Perfiles</button><button data-jump="about">Acerca de</button></nav><div class="settings-grid">'+
 section('appearance','◐','Apariencia','Dale a WALKER TV tu propio estilo.',select('theme','Modo de color',['Oscuro','Claro'])+'<div class="palette-picker"><div class="palette-label"><b>Colores de toda la aplicación</b><small>Cambia fondos, paneles, textos y botones en todas las pantallas.</small></div><div class="accent-swatches">'+[['ocean','#087cff'],['violet','#8b5cf6'],['emerald','#10a783'],['rose','#e05b87'],['amber','#d99a32'],['crimson','#d94c5c']].map(([id,color])=>'<button type="button" class="accent-swatch '+((prefs.palette||'ocean')===id?'chosen':'')+'" data-palette="'+id+'" style="--swatch:'+color+'" aria-label="Tema '+id+'" title="Tema '+id+'"></button>').join('')+'</div></div>'+select('cardSize','Tamaño de tarjetas',['Compacto','Normal','Grande'])+toggle('trailers','Avances automáticos','Reproducir avances al explorar'))+
 section('catalog','▤','Listas y catálogo','Conecta temporalmente una lista Xtream directamente desde esta aplicación.', '<label class="setting-field"><span>URL del servidor</span><input id="xtream-server" type="url" placeholder="http://servidor:puerto" autocomplete="url"></label><label class="setting-field"><span>Usuario</span><input id="xtream-user" autocomplete="username" placeholder="Usuario Xtream"></label><label class="setting-field"><span>Contraseña</span><input id="xtream-pass" type="password" autocomplete="current-password" placeholder="Contraseña Xtream"></label><button class="settings-action" id="connect-xtream">Conectar y cargar catálogo</button><button class="settings-action secondary" id="refresh-catalog">↻ Actualizar catálogo</button><p class="settings-note" id="catalog-status">Aún no hay una lista conectada. Las credenciales solo se envían al servidor para consultar el catálogo.</p>'+toggle('autoRefresh','Actualización automática','Preferencia para futuras fuentes conectadas'))+
 section('playback','▶','Reproducción','Configura cómo prefieres ver tus contenidos.',select('player','Reproductor',['Predeterminado','Reproductor integrado','Externo'])+select('quality','Calidad preferida',['Automática','Baja','Media','Alta','Full HD'])+select('audio','Idioma de audio',['Español','Inglés','Original'])+select('subtitles','Subtítulos',['Automáticos','Español','Inglés','Desactivados'])+toggle('resume','Continuar reproducción','Recordar dónde te quedaste'))+
 section('device','▣','Dispositivo y rendimiento','Adapta la navegación a tu pantalla.',select('device','Modo de dispositivo',['PC','TV','TV Box','Control remoto'])+toggle('animations','Animaciones de interfaz','Activar transiciones y efectos')+'<button class="settings-action secondary" id="clear-cache">⌫ Limpiar caché local</button><p class="settings-note" id="cache-status">Almacenamiento local: '+(new Blob([JSON.stringify(localStorage)]).size/1024).toFixed(1)+' KB</p><button class="settings-action secondary" id="performance">Ver información del equipo</button><p class="settings-note" id="performance-status"></p>')+
 section('privacy','♢','Seguridad y privacidad','Mantén el contenido y el acceso bajo control.',toggle('parental','Control parental','Activar la preferencia de control parental')+toggle('hideAdult','Ocultar contenido para adultos','Mantener ocultas categorías para adultos')+'<label class="setting-field"><span>PIN parental (4 dígitos)</span><input data-setting="pin" type="password" inputmode="numeric" maxlength="4" placeholder="Crear o cambiar PIN" value="'+prefs.pin+'"></label><p class="settings-note">El PIN se almacena localmente. La protección completa de secciones requiere integración adicional.</p>')+
 section('profiles','♙','Perfiles de usuario','Elige el perfil de visualización.',select('profile','Perfil activo',['Principal','Infantil','Invitado'])+'<p class="settings-note">La selección de perfil se guarda en este dispositivo. La separación de historiales y favoritos está pendiente de implementar.</p>')+
 section('about','ⓘ','Acerca de WALKER TV','Detalles de la aplicación y soporte.', '<div class="about-line"><span>Versión instalada</span><b>1.0.0</b></div><button class="settings-action secondary" id="check-updates">Buscar actualizaciones</button><p class="settings-note" id="update-status">La búsqueda requiere conectar el servicio de distribución.</p><div class="about-line"><span>Aplicación</span><b>WALKER TV</b></div>')+
 '</div></section>';
 document.querySelectorAll('[data-setting]').forEach(el=>{const key=el.dataset.setting;el.addEventListener('change',()=>{prefs[key]=el.type==='checkbox'?el.checked:el.value;persist();applyAppearance();});});
 document.querySelectorAll('[data-palette]').forEach(el=>el.onclick=()=>{prefs.palette=el.dataset.palette;persist();applyAppearance();document.querySelectorAll('[data-palette]').forEach(x=>x.classList.toggle('chosen',x===el));});
 document.querySelectorAll('[data-jump]').forEach(el=>el.onclick=()=>{document.querySelectorAll('[data-jump]').forEach(x=>x.classList.toggle('selected',x===el));document.getElementById('setting-'+el.dataset.jump).scrollIntoView({behavior:prefs.animations?'smooth':'auto',block:'start'});});
 document.getElementById('settings-search').oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll('[data-settings-card]').forEach(card=>card.hidden=!card.dataset.search.includes(q)||(!q&&!card.id));};
 document.getElementById('reset-settings').onclick=()=>{prefs={...defaults};persist();applyAppearance();settingsPage();};
 const connectXtream=async()=>{const status=document.getElementById('catalog-status'),button=document.getElementById('connect-xtream');const serverUrl=document.getElementById('xtream-server').value.trim(),username=document.getElementById('xtream-user').value.trim(),password=document.getElementById('xtream-pass').value;if(!serverUrl||!username||!password){status.textContent='Completa los tres campos para conectar.';return;}button.disabled=true;button.textContent='Conectando y leyendo catálogo…';status.textContent='Consultando el proveedor Xtream Codes…';try{const response=await fetch('https://walker-tv.vercel.app/api/xtream-catalog',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({serverUrl,username,password})});const result=await response.json();if(!response.ok)throw new Error(result.error||'No se pudo conectar.');const names={channel:'Canal',movie:'Película',series:'Serie',episode:'Episodio'};catalog=(result.items||[]).map(x=>({title:x.title,type:names[x.content_type]||x.content_type,year:'',genre:x.category||'',group:x.category||'',country:'',language:'',img:x.poster_url||'',description:'',parentTitle:x.parent_title||''}));heroSlides=catalog.filter(x=>x.type==='Película'||x.type==='Serie');status.textContent='Catálogo cargado: '+result.counts.channels+' canales · '+result.counts.movies+' películas · '+result.counts.series+' series · '+result.counts.episodes+' episodios. No se reproduce contenido.';home();}catch(error){status.textContent='Error: '+error.message;}finally{button.disabled=false;button.textContent='Conectar y cargar catálogo';}};
 document.getElementById('connect-xtream').onclick=connectXtream;document.getElementById('refresh-catalog').onclick=connectXtream;
 document.getElementById('clear-cache').onclick=()=>{['walker-cache','walker-images-cache'].forEach(k=>localStorage.removeItem(k));document.getElementById('cache-status').textContent='Caché local compatible limpiada. Tus preferencias y favoritos se conservaron.';};
 document.getElementById('performance').onclick=()=>document.getElementById('performance-status').textContent='Datos locales: '+(new Blob([JSON.stringify(localStorage)]).size/1024).toFixed(1)+' KB · Núcleos lógicos: '+(navigator.hardwareConcurrency||'No disponible')+'.';
 document.getElementById('check-updates').onclick=()=>document.getElementById('update-status').textContent='El servicio de actualizaciones todavía no está conectado.';
}
function applyAppearance(){
 const palettes={
  ocean:{bg:'#080910',panel:'#111522',panel2:'#171c2b',surface:'#151b2a',text:'#f7f7fc',muted:'#9299ae',accent:'#087cff',accent2:'#28c8ff'},
  violet:{bg:'#0d0915',panel:'#191326',panel2:'#241a35',surface:'#20172e',text:'#fbf7ff',muted:'#b1a2c3',accent:'#9665f5',accent2:'#d0a8ff'},
  emerald:{bg:'#07110f',panel:'#10201c',panel2:'#19302a',surface:'#142720',text:'#f1fff9',muted:'#91b3a5',accent:'#10a783',accent2:'#62e6b8'},
  rose:{bg:'#140b12',panel:'#21131e',panel2:'#321c2b',surface:'#291824',text:'#fff6fb',muted:'#c3a0b4',accent:'#e05b87',accent2:'#ff9fbd'},
  amber:{bg:'#120e08',panel:'#211a10',panel2:'#332719',surface:'#2a2115',text:'#fffaf0',muted:'#b9a98d',accent:'#d99a32',accent2:'#ffd17a'},
  crimson:{bg:'#13090b',panel:'#211114',panel2:'#341a20',surface:'#2a171b',text:'#fff7f7',muted:'#c5a0a4',accent:'#d94c5c',accent2:'#ff9ba5'}
 };
 const palette=palettes[prefs.palette]||palettes.ocean;
 Object.entries(palette).forEach(([key,value])=>document.documentElement.style.setProperty('--'+key,value));
 document.body.classList.toggle('light-theme',prefs.theme==='Claro');
 document.body.classList.toggle('no-animations',!prefs.animations);
 document.body.dataset.device=prefs.device||'PC';
 document.body.dataset.cardSize=prefs.cardSize||'normal';
}
applyAppearance();

function view(v){current=v;if(v!=='home'&&heroTimer){clearInterval(heroTimer);heroTimer=null;}document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));document.getElementById('hero').style.display=v==='home'?'flex':'none';if(v==='home')return home();if(v==='sports')return sports();if(v==='search')return renderSearch(document.getElementById('search').value);if(v==='settings')return settingsPage();const data=v==='movies'?catalog.filter(x=>x.type==='Película'):v==='series'?catalog.filter(x=>x.type==='Serie'):v==='live'?catalog.filter(x=>x.type==='Canal'&&!isSportsChannel(x)):v==='saved'?catalog.filter(x=>x.type!=='Canal'&&saved.includes(x.title)):[];document.getElementById('content').innerHTML=section(({movies:'Películas',series:'Series',live:'TV en vivo',saved:'Mi lista'})[v]||'',data,v==='live');}
function details(t){const x=catalog.find(i=>i.title===t);if(!x||x.type==='Canal')return;const episodes=x.type==='Serie'?catalog.filter(i=>i.type==='Episodio'&&i.parentTitle===x.title):[];const description=x.description||[x.genre,x.country,x.language].filter(Boolean).join(' · ')||'Contenido de la lista asignada.';document.getElementById('modal-body').innerHTML='<small>'+x.type+(x.year?' · '+x.year:'')+'</small><h2>'+x.title+'</h2><p>'+description+'</p>'+(episodes.length?'<h3>Episodios disponibles ('+episodes.length+')</h3><ul class="episode-list">'+episodes.map(ep=>'<li>'+ep.title+'</li>').join('')+'</ul>':'')+'<button class="action" id="save">'+(saved.includes(t)?'♥ En mi lista':'♡ Añadir a mi lista')+'</button>';document.getElementById('modal').classList.remove('hidden');document.getElementById('save').onclick=()=>{saved=saved.includes(t)?saved.filter(a=>a!==t):[...saved,t];localStorage.setItem('walker-saved',JSON.stringify(saved));details(t);};}
document.addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b)view(b.dataset.view);const c=e.target.closest('.media-card');if(c)details(c.dataset.title);});
document.getElementById('close').onclick=()=>document.getElementById('modal').classList.add('hidden');document.getElementById('modal').onclick=e=>{if(e.target.id==='modal')e.currentTarget.classList.add('hidden');};document.getElementById('explore').onclick=()=>view('movies');
document.getElementById('search').oninput=e=>{activeFilters={genre:'',year:'',country:'',language:''};renderSearch(e.target.value);};

const ACTIVATION_API = 'https://walker-tv.vercel.app/api/activation';
const DEVICE_STORAGE_KEY = 'walker-tv-device-id';
let activationPoll = null;
let appStarted = false;

function getDeviceId() {
  let id = localStorage.getItem(DEVICE_STORAGE_KEY);
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 3 | 8)).toString(16);
    }));
    localStorage.setItem(DEVICE_STORAGE_KEY, id);
  }
  return id;
}

function showActivationGate(code = '··········', message = 'Conectando con el servicio de activación…', isError = false) {
  let gate = document.getElementById('activation-gate');
  if (!gate) {
    gate = document.createElement('div');
    gate.id = 'activation-gate';
    gate.className = 'activation-gate';
    gate.innerHTML = '<div class="activation-card"><img src="assets/walker-logo.png" alt="WALKER TV" class="activation-logo"><span class="activation-eyebrow">PROTECCIÓN DE DISPOSITIVO</span><h1>Activa tu WALKER TV</h1><p class="activation-description">Comparte este código con el administrador para autorizar este dispositivo.</p><div class="activation-code-box" id="activation-code">··········</div><button class="activation-copy" id="copy-activation-code">Copiar código</button><div class="activation-wait" id="activation-message" role="status">Conectando con el servicio de activación…</div><button class="activation-retry" id="retry-activation">Reintentar conexión</button><small class="activation-foot">WALKER TV · ACCESO SEGURO</small></div>';
    document.body.appendChild(gate);
    document.getElementById('copy-activation-code').onclick = () => {
      const value = document.getElementById('activation-code').textContent;
      if (value && !value.includes('·')) navigator.clipboard?.writeText(value);
    };
    document.getElementById('retry-activation').onclick = () => // Modo de prueba temporal: conecta Xtream desde Configuración sin activar el dispositivo.
if (!appStarted) { appStarted = true; home(); }
  }
  document.getElementById('activation-code').textContent = code;
  const status = document.getElementById('activation-message');
  status.textContent = message;
  status.classList.toggle('error', isError);
}

async function loadAssignedCatalog() {
  const result = await activationRequest('catalog');
  const typeNames = { channel: 'Canal', movie: 'Película', series: 'Serie', episode: 'Episodio' };
  catalog = (result.items || []).map(item => ({
    title: item.title,
    type: typeNames[item.content_type] || item.content_type,
    year: '', genre: item.category || '', group: item.category || '',
    country: '', language: '', img: item.poster_url || '',
    description: item.description || '', parentTitle: item.parent_title || ''
  }));
  heroSlides = catalog.filter(item => item.type === 'Película' || item.type === 'Serie');
}

async function closeActivationGate() {
  if (activationPoll) clearInterval(activationPoll);
  activationPoll = null;
  try { await loadAssignedCatalog(); }
  catch (error) {
    showActivationGate(document.getElementById('activation-code')?.textContent, 'Dispositivo activado, pero no se pudo cargar la lista: ' + (error.message || 'Error de conexión'), true);
    activationPoll = setInterval(pollActivation, 5000);
    return;
  }
  document.getElementById('activation-gate')?.remove();
  if (!appStarted) { appStarted = true; home(); }
}

async function activationRequest(action) {
  const response = await fetch(ACTIVATION_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action,
      deviceId: getDeviceId(),
      deviceName: 'WALKER TV · Windows'
    })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'No se pudo contactar el servidor.');
  return result;
}

async function pollActivation() {
  try {
    const result = await activationRequest('status');
    if (result.status === 'active') {
      await closeActivationGate();
      return;
    }
    if (result.status === 'blocked') {
      showActivationGate(document.getElementById('activation-code')?.textContent, 'Este dispositivo está bloqueado. Contacta al administrador.', true);
      return;
    }
    showActivationGate(document.getElementById('activation-code')?.textContent, 'Código pendiente de autorización. Esperando al administrador…');
  } catch (error) {
    showActivationGate(document.getElementById('activation-code')?.textContent, error.message || 'Error de conexión. Reintentando…', true);
  }
}

async function requestActivation() {
  showActivationGate();
  const retry = document.getElementById('retry-activation');
  if (retry) { retry.disabled = true; retry.textContent = 'Conectando…'; }
  try {
    const result = await activationRequest('request');
    showActivationGate(result.code, result.status === 'active' ? 'Dispositivo autorizado. Iniciando WALKER TV…' : 'Código generado. Escríbelo en el panel para activar este dispositivo.');
    if (result.status === 'active') return await closeActivationGate();
    await pollActivation();
    if (!appStarted && !activationPoll) activationPoll = setInterval(pollActivation, 5000);
  } catch (error) {
    showActivationGate('··········', error.message || 'No se pudo generar el código. Comprueba tu conexión.', true);
  } finally {
    const button = document.getElementById('retry-activation');
    if (button) { button.disabled = false; button.textContent = 'Reintentar conexión'; }
  }
}

requestActivation();