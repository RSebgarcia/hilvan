// Hilván, la página. Todo vive en el navegador de quien escribe.
(() => {
const T = Texto, $ = (s, r = document) => r.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const id = () => crypto.getRandomValues(new Uint32Array(2)).reduce((a, x) => a + x.toString(36), '');
// Con estas arranca cada historia; después se agregan, se cambian y se sacan. Las tres fijas son las que Hilván reconoce en el texto.
const BASE = [['persona', 'Persona'], ['lugar', 'Lugar'], ['cosa', 'Objeto'], ['grupo', 'Grupo'], ['deidad', 'Deidad'], ['monumento', 'Monumento'], ['mito', 'Mito'], ['leyenda', 'Leyenda']].map(([id, nombre]) => ({ id, nombre })), FIJAS = ['persona', 'lugar', 'cosa'];
const varios = n => /\s|s$/.test(n) ? n : /[aeiouáéó]$/i.test(n) ? n + 's' : n.replace(/ón$/, 'on').replace(/z$/, 'c') + 'es';
const tiene = (x, t) => !!x && x.tags.includes(t), etq = i => h.etiquetas.find(t => t.id === i), dicen = x => x.tags.map(i => etq(i).nombre).join(', ');
const num = n => n.toLocaleString('es-AR'), plural = (n, a, b) => num(n) + ' ' + (n === 1 ? a : b);
const corta = (s, n) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;
const hoy = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };

// ---------- guardado ----------
let base;
const abreBase = () => base ||= new Promise((ok, no) => { setTimeout(() => no(Error('el navegador no contesta')), 5000); const p = indexedDB.open('hilvan', 1); p.onupgradeneeded = () => { p.result.createObjectStore('historias', { keyPath: 'id' }); p.result.createObjectStore('versiones', { keyPath: 'k', autoIncrement: true }).createIndex('h', 'h'); p.result.createObjectStore('varios'); }; p.onsuccess = () => ok(p.result); p.onerror = () => no(p.error); }).catch(e => { base = null; throw e; });
const tx = async (almacen, modo, f) => { const b = await abreBase(); return new Promise((ok, no) => { const t = b.transaction(almacen, modo); let r; const q = f(t.objectStore(almacen)); if (q) q.onsuccess = () => r = q.result; t.oncomplete = () => ok(r); t.onerror = t.onabort = () => no(t.error); }); };
const canal = 'BroadcastChannel' in window ? new BroadcastChannel('hilvan') : null, yo = id();
let paso = null, h = null, vista = 'escribir', act = null, foco = null, orden = 'lectura', hablaN = 0, busca = '', pregN = 0, mac = /Mac|iP/.test(navigator.platform), reloj, sucia = false, bloqueada = false, copia = null, estado = '', ultVersion = null, cartel = null, destello = null, enMundo = null;

function toca() { if (!h) return; h.tocada = Date.now(); sucia = true; pinta_estado('Guardando'); clearTimeout(reloj); reloj = setTimeout(guarda, 400); }
async function guarda() {
  clearTimeout(reloj); if (!h || !sucia || bloqueada) return;
  sucia = false; const foto = structuredClone(h);
  try {
    await tx('historias', 'readwrite', s => s.put(foto)); canal?.postMessage({ yo, h: foto.id });
    if (!sucia) pinta_estado('Guardado');
  } catch (e) { sucia = true; pinta_estado('No se pudo guardar', true); avisa('El navegador no pudo guardar. Bajá una copia ahora.', 'Bajar copia', bajaCopia); return; }
  try { await version(foto); } catch (e) { console.warn(e); }
  copiaArchivo(foto);
}
const cuerpo = x => x.escenas.map(e => e.titulo + '\n' + e.texto).join('\n\n');
async function version(foto, ya) {
  if (!ultVersion || ultVersion.h !== foto.id) { const L = await versiones(foto.id); ultVersion = { h: foto.id, t: L[0]?.t || 0, c: L[0] ? cuerpo(L[0].foto) : '' }; }
  if ((!ya && Date.now() - ultVersion.t < 6e5) || cuerpo(foto) === ultVersion.c || !cuerpo(foto).trim()) return;
  ultVersion = { h: foto.id, t: Date.now(), c: cuerpo(foto) };
  await tx('versiones', 'readwrite', s => s.add({ h: foto.id, t: Date.now(), foto }));
  // del último día quedan todas; de los anteriores, la última de cada día
  const L = await versiones(foto.id), dias = new Set(), sobra = [];
  for (const v of L) { if (Date.now() - v.t < 864e5) continue; const d = new Date(v.t).toDateString(); dias.has(d) ? sobra.push(v.k) : dias.add(d); }
  if (sobra.length) await tx('versiones', 'readwrite', s => { sobra.forEach(k => s.delete(k)); });
}
const versiones = async hid => (await tx('versiones', 'readonly', s => s.index('h').getAll(hid))).sort((a, b) => b.t - a.t);
function pinta_estado(t, mal) { estado = t; const e = $('.estado'); if (e) { e.textContent = t; e.classList.toggle('mal', !!mal); } }
canal && (canal.onmessage = ({ data }) => { if (data.yo !== yo && h && data.h === h.id && !bloqueada) { bloqueada = true; clearTimeout(reloj); cartel = ['Esta historia se está editando en otra pestaña. Acá ya no se guarda.', 'recarga', 'Seguir acá']; pinta(); } });
addEventListener('visibilitychange', () => { if (document.hidden) guarda(); }); addEventListener('pagehide', guarda);
addEventListener('beforeunload', e => { if (sucia && !bloqueada) { guarda(); e.preventDefault(); } });

// copia viva en un archivo de la compu (Chrome y Edge)
let escribiendo = false, pendiente = null;
async function copiaArchivo(foto) {
  if (!copia || copia.h !== foto.id) return; if (escribiendo) { pendiente = foto; return; } escribiendo = true;
  try { const w = await copia.a.createWritable(); await w.write(JSON.stringify(foto)); await w.close(); }
  catch (e) { copia = null; cartel = ['La copia en tu archivo dejó de actualizarse.', 'retoma', 'Retomar']; pintaCinta(); }
  escribiendo = false; if (pendiente) { const p = pendiente; pendiente = null; copiaArchivo(p); }
}
async function buscaCopia() {
  copia = null; const a = await tx('varios', 'readonly', s => s.get('copia ' + h.id)).catch(() => null); if (!a) return;
  if (await a.queryPermission({ mode: 'readwrite' }) === 'granted') copia = { h: h.id, a }; else { cartel = ['Tu copia en archivo está en pausa.', 'retoma', 'Retomar']; pintaCinta(); }
}

// ---------- la historia ----------
const nuevaEscena = (titulo = '', texto = '', cuando = '') => ({ id: id(), titulo, texto, cuando, narra: '', salidas: [], fin: false });
function normaliza(x) {
  const s = v => typeof v === 'string' ? v : '', L = v => Array.isArray(v) ? v : [], n = v => Number.isFinite(v) ? v : 0;
  const r = { id: s(x.id) || id(), titulo: s(x.titulo), creada: n(x.creada) || Date.now(), tocada: n(x.tocada) || Date.now(), dia: x.dia && typeof x.dia.d === 'string' ? { d: x.dia.d, base: n(x.dia.base) } : null };
  r.escenas = L(x.escenas).map(e => ({ id: s(e.id) || id(), titulo: s(e.titulo), texto: s(e.texto).replace(/\r\n?/g, '\n'), cuando: s(e.cuando), narra: s(e.narra), salidas: L(e.salidas).map(k => ({ id: s(k.id) || id(), texto: s(k.texto), a: s(k.a) || null })), fin: !!e.fin })); if (!r.escenas.length) r.escenas = [nuevaEscena()];
  const E = new Set(r.escenas.map(e => e.id)); r.escenas.forEach(e => e.salidas.forEach(k => { if (!E.has(k.a)) k.a = null; }));
  // una marca sin frase vale por la escena entera
  const marca = m => ({ e: s(m.e), i: n(m.i), f: n(m.f), frase: s(m.frase), ...(m.rota && s(m.frase) ? { rota: true } : {}) });
  r.crono = [...new Set(L(x.crono).filter(i => E.has(i)))]; r.escenas.forEach(e => r.crono.includes(e.id) || r.crono.push(e.id));
  r.etiquetas = L(x.etiquetas).filter(t => s(t.nombre).trim() && s(t.id)).map(t => ({ id: t.id, nombre: t.nombre.trim() })); if (!r.etiquetas.length) r.etiquetas = structuredClone(BASE); for (const f of BASE) if (FIJAS.includes(f.id) && !r.etiquetas.some(t => t.id === f.id)) r.etiquetas.push({ ...f });
  const Q = new Set(r.etiquetas.map(t => t.id));
  r.entes = L(x.entes).filter(e => s(e.nombre).trim()).map((e, k) => ({ id: s(e.id) || id(), nombre: e.nombre.trim(), otros: L(e.otros).filter(o => s(o).trim()), tags: [...new Set(Array.isArray(e.tags) ? e.tags : [e.tipo])].filter(t => Q.has(t)), nota: s(e.nota), color: Number.isInteger(e.color) ? Math.abs(e.color) % 8 : k % 8 }));
  const G = new Set(r.entes.map(e => e.id)); r.escenas.forEach(e => { if (e.narra !== 'nadie' && !G.has(e.narra)) e.narra = ''; });
  r.hilos = L(x.hilos).filter(k => E.has(k.e)).map(k => ({ id: s(k.id) || id(), ...marca(k), nota: s(k.nota), pasos: L(k.pasos).filter(m => E.has(m.e)).map(m => ({ id: s(m.id) || id(), ...marca(m) })), fin: k.fin && E.has(k.fin.e) ? marca(k.fin) : null }));
  r.datos = L(x.datos).filter(d => E.has(d.e)).map(d => ({ id: s(d.id) || id(), ente: s(d.ente), ...marca(d) }));
  r.ignorados = L(x.ignorados).filter(i => typeof i === 'string'); r.hablas = L(x.hablas).filter(Number.isInteger); return r;
}
function deEjemplo(E) {
  const es = E.escenas.map(([t, c, x]) => nuevaEscena(t, x, c)); es.forEach((e, k) => { const S = E.escenas[k][3]; if (S === 'fin') e.fin = true; else if (S) e.salidas = S.map(([texto, a]) => ({ id: id(), texto, a: es[a].id })); });
  const en = E.entes.map(e => ({ ...e, id: id() }));
  const m = ([k, frase]) => { const i = es[k].texto.indexOf(frase); return { e: es[k].id, i, f: i + frase.length, frase }; };
  return normaliza({ titulo: E.titulo, escenas: es, crono: E.crono.map(k => es[k].id), entes: en, hilos: E.hilos.map(k => ({ ...m(k.de), nota: k.nota, fin: k.a ? m(k.a) : null })), datos: E.datos.map(([a, k, f]) => ({ ente: en[a].id, ...m([k, f]) })) });
}
const total = x => x.escenas.reduce((a, e) => a + T.palabras(e.texto), 0);
async function abre(x, callado) { sigo = segun = '';
  await guarda(); h = normaliza(x); act = h.escenas[0].id; foco = enMundo = null; paso = null; vista = 'escribir'; orden = 'lectura'; busca = ''; pregN = 0; hablaN = 0; bloqueada = false; cartel = null; ultVersion = null; memo = {};
  if (h.dia?.d !== hoy()) h.dia = { d: hoy(), base: total(h) };
  vivo = null; lugar = {}; cursor = {}; recientes = []; tl = [0, 0]; filtro = ''; segui = null;
  let u, p; try { [u, p] = (localStorage.getItem('hilvanEn ' + h.id) || '').split('|'); } catch {} if (u && h.escenas.some(e => e.id === u)) { act = u; if (+p) cursor[u] = segui = Math.min(+p, esc_(u).texto.length); }
  navigator.storage?.persist?.(); toca(); await guarda(); if (callado) return buscaCopia(); pinta(); buscaCopia();
  if (segui) alCursor(); else scrollTo(0, 0);
}
const esc_ = i => h.escenas.find(e => e.id === i), ente = i => h.entes.find(e => e.id === i);
const nomEsc = e => e.titulo || 'Escena ' + (h.escenas.indexOf(e) + 1) + ' sin título';
// caminos: una escena sigue en la próxima de la lista, salvo que tenga salidas o termine ahí
const conRamas = () => h.escenas.some(e => e.salidas.length || e.fin);
const sigue = e => e.salidas.length ? e.salidas.map(k => esc_(k.a)).filter(Boolean) : e.fin ? [] : [h.escenas[h.escenas.indexOf(e) + 1]].filter(Boolean);
const llegan = e => h.escenas.filter(x => x !== e && sigue(x).includes(e));
const alcanza = () => { const v = new Set([h.escenas[0]]); for (const e of v) for (const s of sigue(e)) v.add(s); return v; };
const conSalidas = () => h.escenas.map(e => ({ titulo: e.titulo || (conRamas() ? nomEsc(e) : ''), texto: e.texto + (e.salidas.length ? '\n\n' + e.salidas.map(k => `${k.texto || 'Seguir'}: ${k.a ? `ir a «${nomEsc(esc_(k.a))}»` : 'sin decidir'}.`).join('\n') : '') }));
const todas = k => [k, ...k.pasos, ...(k.fin ? [k.fin] : [])], marcasDe = e => [...h.hilos.flatMap(todas), ...h.datos].filter(m => m.e === e.id);
const nomHilo = (k, n = 90) => k.nota.trim() ? corta(k.nota.trim(), n) : k.frase ? `«${corta(k.frase, n)}»` : 'Hilo sin nombre', hiloDe = i => h.hilos.find(k => k.id === i);
function cambiaTexto(e, nuevo) { const a = e.texto; e.texto = nuevo; T.corre(marcasDe(e).filter(m => m.frase), a, nuevo); toca(); }
function conVuelta(msj, f) { const antes = structuredClone(h), a = act; f(); toca(); pinta(); avisa(msj, 'Deshacer', () => { h = antes; act = a; toca(); pinta(); }); }

// menciones, con memoria por escena
let memo = {};
const firma = () => h.entes.map(e => e.id + e.nombre + '|' + e.otros.join('|')).join('/');
function menciones(e) {
  const f = firma(); if (memo.f !== f) memo = { f, busca: T.buscador(h.entes), e: {} };
  const k = memo.e[e.id]; if (k && k.t === e.texto) return k.r; const r = memo.busca(e.texto); memo.e[e.id] = { t: e.texto, r }; return r;
}
// quien cuenta está en la escena aunque nunca se nombre
const cuenta1 = e => { const x = ente(T.firma(e.texto, menciones(e))); return tiene(x, 'persona') ? x : null; };
const narra = e => e.narra === 'nadie' ? null : ente(e.narra) || cuenta1(e);
const enEscena = e => [...new Set([narra(e)?.id, ...menciones(e).map(m => m.id)])].map(ente).filter(Boolean);
const leEscribe = e => { const x = ente(T.destino(e.texto, menciones(e))); return x && x !== narra(e) ? x : null; };
// dos fichas que eran la misma: lo de b pasa a a
function junta(a, b) {
  a.tags = [...new Set([...a.tags, ...b.tags])]; a.otros = [...new Set([...a.otros, b.nombre, ...b.otros])].filter(o => o !== a.nombre); a.nota = [a.nota, b.nota].filter(n => n.trim()).join('\n\n');
  h.datos.forEach(d => { if (d.ente === b.id) d.ente = a.id; }); h.escenas.forEach(e => { if (e.narra === b.id) e.narra = a.id; }); h.entes = h.entes.filter(e => e !== b); if (foco === b.id) foco = a.id; if (enMundo === b.id) enMundo = a.id;
}
function quien() {
  const c = $('#quien'); if (!c || c === document.activeElement) return; const e = esc_(act), P = h.entes.filter(x => tiene(x, 'persona')).sort((a, b) => a.nombre.localeCompare(b.nombre)), f = cuenta1(e); c.hidden = !P.length;
  c.innerHTML = `<option value="">${f ? 'Cuenta ' + esc(f.nombre) : '¿Quién cuenta?'}</option>${f ? '<option value="nadie">No cuenta nadie de la historia</option>' : ''}${P.filter(x => x !== f).map(x => `<option value="${x.id}">Cuenta ${esc(x.nombre)}</option>`).join('')}`; c.value = e.narra;
}
const sueltos = () => h.hilos.filter(k => !k.fin);
function nuevos() {
  let L = T.candidatos([...h.escenas.map(e => e.texto), ...h.entes.map(e => e.nota)], h.entes, h.ignorados);
  const c = $('#texto'); if (c && document.activeElement === c && c.selectionStart === c.selectionEnd) { const w = (c.value.slice(0, c.selectionStart).match(/[\p{L}’']+$/u) || [])[0]; if (w) L = L.filter(x => !(x.n === 1 && x.nombre.endsWith(w))); }
  return L;
}
function esOtro(n, i) { const c = nuevos().find(x => x.nombre === n); ente(i).otros.push(n, ...(c?.otros || [])); toca(); espejo(); margen(); quien(); }
const libre = () => { const u = Array(8).fill(0); h.entes.forEach(e => u[e.color]++); return u.indexOf(Math.min(...u)); };
const suma = (nombre, tipo, otros = [], nota = '') => { const e = { id: id(), nombre, tags: etq(tipo) ? [tipo] : [], otros, nota, color: libre() }; h.entes.push(e); toca(); return e; };

// ---------- preguntas ----------
function preguntas() {
  const L = [], e = esc_(act), k = h.escenas.indexOf(e), aca = enEscena(e), gente = aca.filter(x => tiene(x, 'persona')), donde = x => h.escenas.filter(s => menciones(s).some(m => m.id === x.id));
  const yo = narra(e);
  const pon = (t, ir) => L.push({ t, ir });
  sueltos().forEach(s => { const d = k - h.escenas.indexOf(esc_(s.e)); if (d > 0) pon(`Sigue abierto: ${nomHilo(s)}. ¿Alguien en esta escena sabe algo de eso y se lo calla?`, s.frase ? s : null); });
  if (gente.length > 1) { pon(`¿Qué sabe ${gente[0].nombre} que ${gente[1].nombre} todavía no?`); pon(`Si ${gente[1].nombre} se fuera ahora mismo, ¿qué le quedaría sin decir a ${gente[0].nombre}?`); }
  if (yo) { pon(`Cuenta ${yo.nombre}. ¿Qué está dejando afuera a propósito?`); const o = gente.find(g => g !== yo); if (o) pon(`¿Cómo contaría ${o.nombre} esto mismo que cuenta ${yo.nombre}?`); }
  const para = leEscribe(e); if (para) { pon(`Esto es para ${para.nombre}. ¿Qué no se anima a decirle?`); pon(`Si ${para.nombre} contestara, ¿qué parte no creería?`); }
  gente.forEach(g => { pon(`¿Qué quiere ${g.nombre} en este momento? ¿Y qué perdería con tal de conseguirlo?`); if (!g.nota) pon(`De ${g.nombre} no anotaste nada todavía. ¿Qué no le contaría a nadie?`); });
  const P = h.entes.filter(x => tiene(x, 'persona'));
  P.forEach((a, i) => P.slice(i + 1).forEach(b => { const da = donde(a), db = donde(b); if (da.length && db.length && !da.some(s => db.includes(s))) pon(`${a.nombre} y ${b.nombre} nunca estuvieron en la misma escena. ¿Qué pasaría si se cruzaran?`); }));
  h.entes.forEach(x => {
    const d = donde(x), u = d.length && h.escenas.indexOf(d[d.length - 1]), art = x.nombre;
    if (d.length && k - u >= 2) pon(`${art} no aparece desde «${nomEsc(d[d.length - 1])}». ¿Qué estuvo pasando ahí mientras tanto?`, { e: d[d.length - 1].id, ...menciones(d[d.length - 1]).filter(m => m.id === x.id).pop() });
    if (d.length === 1 && h.escenas.length > 3) pon(`${art} aparece una sola vez. ¿Hace falta que vuelva?`, { e: d[0].id, ...menciones(d[0]).find(m => m.id === x.id) });
    if (tiene(x, 'lugar') && d.length && !d.some(s => /\b(ol[íoe]|olor|huele|perfume|apesta)/i.test(s.texto))) pon(`Todavía no dijiste a qué huele ${art}.`);
    if (tiene(x, 'lugar') && d.length) pon(`¿Qué se escucha en ${art} cuando nadie habla?`);
  });
  e.salidas.forEach(s => { if (s.texto) { pon(`¿Qué se pierde quien elige «${corta(s.texto, 80)}»?`); if (!s.a) pon(`«${corta(s.texto, 80)}» todavía no lleva a ningún lado. ¿Y si lleva a un lugar que ya conocen, pero cambiado?`); } });
  if (e.salidas.length > 1) pon('¿Qué pasa en esta escena si no eligen nada?');
  T.huecos(e.texto).forEach(u => pon(`Dejaste un hueco: «${u.s}». ¿Y si lo escribís mal ahora y lo arreglás después?`, { e: e.id, ...u }));
  const ult = e.texto.trim(); if (ult) { const f = T.frase(ult, ult.length - 1).s; if (f && !f.includes('[')) pon(`Tu última frase es «${corta(f, 110)}». ¿Qué es lo que nadie espera que venga después?`); }
  else { pon('¿Cuál es el último momento posible para empezar esta escena?'); pon('¿Qué cambia entre la primera línea de esta escena y la última?'); pon('¿Quién preferiría no estar acá?'); }
  pon('¿Qué es lo peor que podría pasar ahora? ¿Y lo mejor, pero en el peor momento?');
  // orden mezclado, pero siempre el mismo para la misma escena
  const s = [...e.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), r = t => Math.imul(s ^ [...t].reduce((a, c) => a * 33 + c.charCodeAt(0) | 0, 5), 2654435761) >>> 0;
  return L.sort((a, b) => (r(a.t) + (a.ir ? 0 : 6e8)) - (r(b.t) + (b.ir ? 0 : 6e8)));
}

// ---------- por dónde anduviste ----------
// Cada pantalla es un paso del navegador: Atrás vuelve al lugar y a la altura donde estabas.
let lugar = {}, cursor = {}, recientes = [], tl = [0, 0], filtro = '', segui = null, yLista = 0;
const alturas = new Map(), ancha = matchMedia('(min-width:941px)'), ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
try { history.scrollRestoration = 'manual'; } catch {}
// la pantalla que se está viendo; su altura se anota antes de cambiarla
let vivo = null; const anota = () => { if (!vivo) return; alturas.set(vivo.n, scrollY); if (vivo.v === 'escribir') lugar[vivo.act] = scrollY; };
const clave = () => !h ? 'inicio' : [h.id, vista, vista === 'mundo' ? enMundo || '' : act].join(' ');
function registra(panel) {
  const k = clave(), a = history.state; if (a?.k === k && !panel) { vivo = a; return; }
  const s = { k, n: a && !a.panel ? a.n + 1 : a?.n || 0, v: vista, act, m: enMundo, panel: !!panel }, u = h ? '#' + h.id : location.pathname + location.search;
  try { a && !a.panel ? history.pushState(s, '', u) : history.replaceState(s, '', u); } catch {}
  vivo = s;
  if (h) { const q = vista === 'mundo' ? enMundo : vista === 'escribir' ? act : null; if (q) recientes = [q, ...recientes.filter(x => x !== q)].slice(0, 12); pintaVolver(); }
}
const pintaVolver = () => { const b = $('#volver'); if (b) b.disabled = !history.state?.n; };
addEventListener('popstate', async e => {
  const s = e.state; if (!s) return; anota(); cierra(); menuFuera(); document.body.classList.remove('sola');
  if (s.k === 'inicio') return h ? A.inicio() : pinta();
  const hid = s.k.split(' ')[0]; if (h?.id !== hid) { const x = await tx('historias', 'readonly', t => t.get(hid)).catch(() => null); if (!x) return A.inicio(); const n = s.n; await abre(x, true); if (history.state?.n !== n) return; }
  if (s.k === clave()) { const t = $('.taller'); if (t?.matches('.ver-riel,.ver-margen')) return t.classList.remove('ver-riel', 'ver-margen'); }
  vista = VISTAS[s.v] ? s.v : 'escribir'; if (esc_(s.act)) act = s.act; enMundo = ['nombres', 'nuevos', 'etiquetas'].includes(s.m) || ente(s.m) ? s.m : null;
  try { history.replaceState({ ...s, k: clave() }, ''); } catch {}
  vivo = null; pinta(); scrollTo(0, alturas.get(s.n) ?? (vista === 'escribir' ? lugar[act] || 0 : 0));
});
addEventListener('scroll', anota, { passive: true });
document.addEventListener('scroll', e => { if (e.target.classList?.contains('marco')) tl = [e.target.scrollLeft, e.target.scrollTop]; }, { capture: true, passive: true });
const recuerda = () => { try { localStorage.setItem('hilvanEn ' + h.id, act + '|' + (cursor[act] || 0)); } catch {} };
function alCursor() { const c = $('#texto'), p = cursor[act]; if (!c || !p) return; c.setSelectionRange(p, p); const r = rango(Math.max(0, p - 1), p).getBoundingClientRect(); scrollTo(0, Math.max(0, scrollY + r.top - innerHeight * .45)); }

// ---------- pintar ----------
const VISTAS = { escribir: 'Escribir', tela: 'Telar', mundo: 'Mundo', repasar: 'Repasar', leer: 'Leer' };
function pinta() {
  anota();
  $('#flota').hidden = true; if (!h) { registra(); return entrada(); }
  document.title = (h.titulo || 'Sin título') + ' · Hilván';
  const es = vista === 'escribir', rs = $('.riel')?.scrollTop || 0, ms = $('#margen')?.scrollTop || 0;
  app.innerHTML = `<div id="cinta"></div><header class="barra">${es ? `<button class="nada icono" data-a="panel" data-p="riel" aria-label="Escenas" title="Escenas">${ico('izq')}</button>` : ''}<button class="nada marca" data-a="inicio" title="Tus historias">Hilván</button><button class="nada icono" id="volver" data-a="volver" aria-label="Volver adonde estaba" title="Volver adonde estaba">${ico('volver')}</button><input type="text" id="titulo" aria-label="Título de la historia" placeholder="Historia sin título" value="${esc(h.titulo)}">
  <nav class="vistas" aria-label="Vistas">${Object.entries(VISTAS).map(([k, v]) => `<button data-a="vista" data-v="${k}" ${k === vista ? 'aria-current="page"' : ''}>${v}</button>`).join('')}</nav>
  <span class="estado suave chico" role="status">${estado}</span><button class="buscar" data-a="paleta" aria-label="Ir a o buscar" title="Ir a o buscar">${ico('lupa')}<span>Ir a…</span><kbd>${mac ? '⌘' : 'Ctrl'} K</kbd></button><button class="nada icono" data-a="menu" aria-label="Opciones" title="Opciones">${ico('mas')}</button>${es ? `<button class="nada icono" data-a="panel" data-p="margen" aria-label="Lo que ya sabés" title="Lo que ya sabés">${ico('der')}</button>` : ''}</header><main id="v"></main>`;
  pintaCinta(); ({ escribir, tela, mundo, repasar, leer })[vista](); registra(); pintaVolver(); paneles();
  if (es) { const c = $('.riel'), x = $('.escenas [aria-current]'); c.scrollTop = rs; if (x && c.clientHeight) { const y = x.offsetParent.offsetTop, z = y + x.offsetHeight; if (y < c.scrollTop + 60) c.scrollTop = y - 60; else if (z > c.scrollTop + c.clientHeight - 60) c.scrollTop = z - c.clientHeight + 60; } $('#margen').scrollTop = ms; }
}
// los costados se abren y se cierran; en pantalla chica son cajones
let fuera = { riel: 0, margen: 0 }; try { fuera = { ...fuera, ...JSON.parse(localStorage.hilvanPaneles || '{}') }; } catch {}
function paneles() { for (const p of ['riel', 'margen']) { $('.taller')?.classList.toggle('sin-' + p, !!fuera[p]); $(`[data-p=${p}]`)?.setAttribute('aria-expanded', ancha.matches ? !fuera[p] : !!$('.taller')?.classList.contains('ver-' + p)); } }
const seVe = () => ancha.matches ? !fuera.margen : $('.taller').classList.contains('ver-margen');
function pintaCinta() { const c = $('#cinta'); if (c) c.innerHTML = cartel ? `<div class="cinta" role="alert">${esc(cartel[0])}<button data-a="${cartel[1]}">${cartel[2]}</button></div>` : ''; }

async function entrada() {
  document.title = 'Hilván';
  let L = [], falla = ''; try { L = (await tx('historias', 'readonly', s => s.getAll())).sort((a, b) => b.tocada - a.tocada); } catch (e) { falla = 'Este navegador no deja guardar (puede ser una ventana privada). Podés probar, pero no escribas nada que quieras conservar.'; }
  app.innerHTML = `<main class="entrada ${L.length ? 'vuelve' : ''}"><svg class="bordado" viewBox="0 18 640 176" preserveAspectRatio="xMinYMid meet" role="img" aria-label="Hilván"><text x="8" y="172" class="tiza">Hilván</text><text x="8" y="172" class="puntada">Hilván</text></svg>
  ${L.length ? '' : `<h1>Escribí tu historia. El mundo se arma solo.</h1><p class="baj">Hilván lee lo que escribís y te tiene a mano quién es quién, qué dejaste sin resolver y dónde lo dijiste. Nunca escribe por vos.</p>`}
  ${falla ? `<p class="baj" role="alert"><b>${falla}</b></p>` : ''}
  ${L.length ? `<section class="guardadas"><h1>Tus historias</h1><ul>${L.map(x => `<li><button class="abre" data-a="abrir" data-id="${esc(x.id)}"><b>${esc(x.titulo || 'Historia sin título')}</b><span class="suave">${plural(total(x), 'palabra', 'palabras')}, ${plural(x.escenas.length, 'escena', 'escenas')}. ${new Date(x.tocada).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}</span></button><button class="nada" data-a="borraHistoria" data-id="${esc(x.id)}" aria-label="Borrar ${esc(x.titulo || 'historia sin título')}">Borrar</button></li>`).join('')}</ul></section>` : ''}
  <div class="fila"><button class="fuerte" data-a="nueva">Empezar una historia</button><button data-a="traer">Traer un texto</button><button data-a="ejemplo">Ver un ejemplo</button></div>
  <p class="firma">Todo queda en este navegador: nada de lo que escribas sale de tu compu. Por eso conviene bajar una copia cada tanto. Hecho por Claude, la IA de Anthropic.</p></main>`;
}

// el título crece con lo que tenga adentro
function altoTit() { const c = $('#tEsc'); if (c) { c.style.height = 'auto'; c.style.height = c.scrollHeight + 'px'; } }
// escribir
function escribir() {
  const e = esc_(act);
  $('#v').innerHTML = `<button class="sale" data-a="sola">Volver</button><div class="taller"><aside class="riel" aria-label="Escenas"><input type="text" id="busca" placeholder="Buscar en la historia" aria-label="Buscar en la historia" value="${esc(busca)}"><div id="riel"></div></aside>
  <section class="hoja"><div class="pagina"><textarea rows="1" class="tit" id="tEsc" placeholder="Título de la escena" aria-label="Título de la escena">${esc(e.titulo)}</textarea>
  <div class="cab"><input type="text" id="cuando" placeholder="¿Cuándo pasa?" aria-label="Cuándo pasa" value="${esc(e.cuando)}"><select id="quien" aria-label="Quién cuenta esta escena"></select><button class="nada icono" data-a="menuEscena" aria-label="Partir, mover o borrar la escena" title="Partir, mover o borrar la escena">${ico('mas')}</button></div>
  <div class="papel"><div class="espejo" id="espejo" aria-hidden="true"></div><textarea id="texto" lang="es" spellcheck="true" aria-label="Texto de la escena" placeholder="Escribí. Si te falta un dato, dejalo entre corchetes [así] y seguí."></textarea></div>
  <div class="pie suave chico"><span id="cuenta"></span></div><div id="caminos"></div></div></section>
  <aside class="margen" id="margen" aria-label="Lo que ya sabés"></aside><div class="velo" data-a="volver"></div></div>`;
  $('#texto').value = e.texto; $('#texto').readOnly = bloqueada; altoTit(); espejo(); riel(); margen(); quien(); cuenta();
  if (cursor[act]) $('#texto').setSelectionRange(cursor[act], cursor[act]);
  caminos(); recuerda();
}
function caminos() {
  const c = $('#caminos'); if (!c) return; const e = esc_(act), R = conRamas(), s = sigue(e)[0], otras = h.escenas.filter(x => x !== e), L = R ? llegan(e) : [], perdida = R && !alcanza().has(e);
  c.innerHTML = (e.salidas.length ? `<h2>Caminos</h2><ul class="salidas">${e.salidas.map(k => `<li><input type="text" data-salida="${k.id}" aria-label="Qué tiene que pasar" placeholder="Si abren la puerta" value="${esc(k.texto)}"><select data-salida="${k.id}" aria-label="Adónde lleva"><option value="">Adónde lleva</option>${otras.map(x => `<option value="${x.id}" ${x.id === k.a ? 'selected' : ''}>${esc(corta(nomEsc(x), 60))}</option>`).join('')}<option value="+">Una escena nueva</option></select><button data-a="escena" data-id="${k.a || ''}" ${k.a ? '' : 'disabled'}>Ir</button><button class="nada" data-a="sacaCamino" data-id="${k.id}">Sacar</button></li>`).join('')}</ul><button data-a="camino">Sumar otro camino</button>`
    : `<div class="fila">${s ? `<button class="sigue" data-a="escena" data-id="${s.id}">Sigue: ${esc(nomEsc(s))}</button>` : e.fin ? '<span class="suave">La historia puede terminar acá.</span>' : '<button data-a="nuevaEscena">Agregar otra escena</button>'}<button class="nada" data-a="camino">Abrir caminos</button>${R ? `<button class="nada" data-a="termina">${e.fin ? 'Que siga' : 'Termina acá'}</button>` : ''}</div>`)
    + (L.length ? `<p class="suave chico vienen">Se llega desde ${L.map(x => `<button class="link" data-a="escena" data-id="${x.id}">${esc(nomEsc(x))}</button>`).join(', ')}.</p>` : '') + (perdida ? '<p class="chico vienen"><b>Ningún camino llega a esta escena.</b></p>' : '');
}
function espejo() {
  const c = $('#espejo'); if (!c) return; const e = esc_(act), t = e.texto, R = [];
  for (const m of menciones(e)) { const x = ente(m.id); if (x) R.push([m.i, m.f, 'n', x.color]); }
  for (const u of T.huecos(t)) R.push([u.i, u.f, 'hu']);
  for (const k of h.hilos) for (const m of todas(k)) if (m.e === e.id && m.frase && !m.rota) R.push([m.i, m.f, k.fin ? 'at' : 'hi']);
  if (destello?.e === e.id) R.push([destello.i, destello.f, 'fl']);
  const B = [...new Set([0, t.length, ...R.flatMap(r => [r[0], r[1]])])].sort((a, b) => a - b); let o = '';
  R.sort((a, b) => a[0] - b[0]); let vivos = [], q = 0;
  for (let k = 0; k < B.length - 1; k++) {
    const a = B[k], b = B[k + 1]; while (q < R.length && R[q][0] <= a) vivos.push(R[q++]); vivos = vivos.filter(r => r[1] > a);
    const s = esc(t.slice(a, b)); if (!vivos.length) { o += s; continue; }
    const col = vivos.find(r => r[2] === 'n'), cl = [...new Set(vivos.map(r => r[2]))]; if (cl.includes('hi') || cl.includes('at')) cl.splice(cl.indexOf('n'), cl.includes('n') ? 1 : 0);
    o += `<span class="${cl.join(' ')}"${col ? ` style="--c:var(--h${col[3]})"` : ''}>${s}</span>`;
  }
  c.innerHTML = o + '\n';
}
function rango(i, f) {
  const w = document.createTreeWalker($('#espejo'), NodeFilter.SHOW_TEXT), r = document.createRange(); let n, p = 0, a = false;
  while (n = w.nextNode()) { const l = n.length; if (!a && i <= p + l) { r.setStart(n, i - p); a = true; } if (a && f <= p + l) { r.setEnd(n, f - p); break; } p += l; } return r;
}
function riel() {
  const c = $('#riel'); if (!c) return; const q = busca.trim();
  if (q.length > 1) {
    const L = [], b = q.toLocaleLowerCase('es'); for (const e of h.escenas) { const t = e.texto.toLocaleLowerCase('es'); for (let i = t.indexOf(b); i >= 0 && L.length < 60; i = t.indexOf(b, i + b.length)) L.push([e, i]); }
    c.innerHTML = `<p class="suave chico" style="margin:12px 10px">${L.length ? plural(L.length, 'vez', 'veces') + (L.length === 60 ? ' o más' : '') : 'No aparece en ninguna escena.'}</p><ul class="hits">${L.map(([e, i]) => { const a = Math.max(0, i - 28), t = e.texto; return `<li><button data-a="ir" data-e="${e.id}" data-i="${i}" data-f="${i + q.length}">${a ? '…' : ''}${esc(t.slice(a, i))}<b>${esc(t.slice(i, i + q.length))}</b>${esc(t.slice(i + q.length, i + q.length + 34))}…</button></li>`; }).join('')}</ul>`; return;
  }
  c.innerHTML = `<ol class="escenas">${h.escenas.map(e => `<li draggable="true" data-d="${e.id}"><button data-a="escena" data-id="${e.id}" title="${esc(nomEsc(e))}" ${e.id === act ? 'aria-current="true"' : ''}><span class="t">${esc(nomEsc(e))}</span><small>${num(T.palabras(e.texto))}</small>${e.cuando ? `<small class="c">${esc(e.cuando)}</small>` : ''}</button><button class="nada icono masE" data-a="menuEscena" data-id="${e.id}" aria-label="Opciones de ${esc(nomEsc(e))}">${ico('mas')}</button></li>`).join('')}</ol><button data-a="nuevaEscena">Nueva escena</button>`;
}
function cuenta() { const c = $('#cuenta'); if (!c) return; const t = total(h), d = t - (h.dia?.base || 0); c.textContent = `${plural(T.palabras(esc_(act).texto), 'palabra', 'palabras')} acá, ${num(t)} en total${d > 0 ? `, ${num(d)} nuevas hoy` : ''}`; }
function margen() {
  const c = $('#margen'); if (!c || (c.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) return;
  const e = esc_(act), k = h.escenas.indexOf(e), aca = enEscena(e), N = nuevos(), NA = N.length > 8 ? N.filter(n => [n.nombre, ...n.otros].some(o => e.texto.includes(o))) : N, H = sueltos(), U = T.huecos(e.texto), R = T.rasgos(h.escenas, h.entes), f = foco && ente(foco), sc = c.scrollTop;
  const vacia = !aca.length && !N.length && !H.length && !f;
  c.innerHTML = (f ? `<div class="ficha" style="--c:var(--h${f.color})">${ficha(f, 5)}<div class="fila"><button data-a="cierraFicha">Cerrar ficha</button><button class="nada" data-a="verMundo" data-id="${f.id}">Ver completa</button></div></div>` : '')
  + (vacia ? `<section><h2>Acá se junta lo que vas contando</h2><p class="suave">Cuando nombres a alguien o a un lugar, va a aparecer en este margen. No hace falta cargar nada antes.</p></section>` : '')
  + (aca.length ? `<section><h2>En esta escena</h2><ul class="gente">${aca.filter(x => x.id !== foco).map(x => { const d = h.datos.filter(d => d.ente === x.id).pop(); return `<li style="--c:var(--h${x.color})"><button data-a="ficha" data-id="${x.id}"><span class="nombre">${esc(x.nombre)}</span>${x.nota || d ? `<p class="suave chico">${esc(x.nota || d.frase)}</p>` : ''}</button></li>`; }).join('')}</ul></section>` : '')
  + R.map(r => { const n = ente(r.ente); return `<section class="pregunta"><p>${r.que === 'ojos' ? 'Los ojos' : r.que === 'barba' ? 'La barba' : 'El pelo'} de ${esc(n.nombre)}: ${esc(r.a.dicho)} en «${esc(nomEsc(esc_(r.a.e)))}», ${esc(r.b.dicho)} en «${esc(nomEsc(esc_(r.b.e)))}». ¿Es a propósito?</p><div class="fila">${irA(r.a, 'Ver una')}${irA(r.b, 'Ver la otra')}<button class="nada" data-a="aproposito" data-k="${esc(claveR(r))}">Sí, dejalo</button></div></section>`; }).filter((_, i) => !h.ignorados.includes(claveR(R[i]))).join('')
  + (N.length ? `<section><h2>Nombres nuevos${N.length > 3 && principales().length ? botonTodos(N, 'class="link chico"') : ''}</h2><ul class="nuevos">${NA.slice(0, 8).map(filaNuevo).join('')}</ul>${N.length > Math.min(8, NA.length) ? `<p class="suave chico">${NA.length ? 'Y otros' : 'Hay'} ${num(N.length - Math.min(8, NA.length))} en toda la historia. <button class="link" data-a="verMundo" data-id="nuevos">Ver todos</button></p>` : ''}</section>` : '')
  + (H.length ? `<section><h2>Hilos abiertos</h2><ul class="hilos">${H.map(x => { const d = k - Math.max(...todas(x).map(m => h.escenas.indexOf(esc_(m.e)))); return `<li class="unHilo"><button class="cita" data-a="verHilo" data-id="${x.id}">${esc(nomHilo(x, 120))}</button><button class="nada icono" data-a="menuHilo" data-id="${x.id}" data-e="${act}" aria-label="Opciones del hilo">${ico('mas')}</button><span class="suave chico">${d > 0 ? `Sin novedad hace ${plural(d, 'escena', 'escenas')}.` : d < 0 ? 'Sigue más adelante.' : 'Aparece en esta escena.'}</span></li>`; }).join('')}</ul></section>` : '')
  + (U.length ? `<section><h2>Huecos para llenar</h2><ul class="hilos">${U.map(u => `<li><button class="cita" data-a="ir" data-e="${e.id}" data-i="${u.i}" data-f="${u.f}">${esc(corta(u.s, 140))}</button></li>`).join('')}</ul></section>` : '')
  + `<section id="preg"><button data-a="trabado">Me trabé</button></section>`;
  c.scrollTop = sc; if (pregN) pregunta();
}
// un nombre nuevo: lo más probable a un clic, lo demás en el menú
const filaNuevo = n => `<li data-n="${esc(n.nombre)}"><button class="verN" data-a="verNuevo" title="Ver dónde aparece"><b>${esc(n.nombre)}</b>${n.n > 1 ? ` <span class="suave chico">${num(n.n)}</span>` : ''}</button><button class="cree" data-a="${n.de ? 'esEl' : 'suma'}" data-id="${n.de || ''}" data-t="${n.tipo}">${n.de ? 'Es ' + esc(ente(n.de).nombre) : esc((etq(n.tipo) || etq('persona')).nombre)}</button><button class="nada icono" data-a="menuNuevo" aria-label="Otra cosa: ${esc(n.nombre)}">${ico('mas')}</button>${n.otros.length ? `<p class="suave chico">También ${esc(n.otros.join(', '))}</p>` : ''}</li>`;
const claveR = r => `rasgo ${r.ente} ${r.que} ${r.a.color} ${r.b.color}`;
const irA = (m, t) => `<button data-a="ir" data-e="${m.e}" data-i="${m.i}" data-f="${m.f}">${t}</button>`;
function pregunta() { const L = preguntas(), p = L[(pregN - 1) % L.length], c = $('#preg'); if (c) c.innerHTML = `<div class="pregunta"><p>${esc(p.t)}</p><div class="fila"><button data-a="trabado">Otra pregunta</button>${p.ir ? irA(p.ir, 'Ir ahí') : ''}<button class="nada" data-a="destrabado">Listo</button></div></div>`; }

// el mismo asunto, según quién lo cuente
let segun = '', entera = true, verH = '', quienH = '';
const segunQuien = (voces, D) => `<div class="tipos segun" role="group" aria-label="Según quién">${[{ id: '', nombre: 'Todos' }, ...voces].map(v => `<button data-a="segun" data-id="${v.id}" aria-pressed="${(voces.some(x => x.id === segun) ? segun : '') === v.id}">${v.id ? 'Según ' + esc(v.nombre) : 'Todos'} ${num(v.id ? D.filter(d => narra(esc_(d.e)) === v).length : D.length)}</button>`).join('')}</div>`;

// ficha de una persona, un lugar o una cosa
function ficha(x, tope) {
  const F = h.datos.filter(d => d.ente === x.id), D = [];
  for (const e of h.escenas) { const v = new Set(); for (const m of menciones(e)) if (m.id === x.id) { const s = T.frase(e.texto, m.i); if (!v.has(s.i)) { v.add(s.i); if (!F.some(d => d.e === e.id && !d.rota && d.i < s.f && d.f > s.i)) D.push({ ...s, e: e.id }); } } }
  const junto = h.escenas.map(enEscena).filter(L => L.includes(x)), narradas = h.escenas.filter(e => narra(e) === x);
  const con = h.entes.filter(o => o !== x).map(o => [o, junto.filter(L => L.includes(o)).length]).filter(o => o[1]).sort((a, b) => b[1] - a[1]);
  const nombra = T.buscador(h.entes), enNota = [...new Set(nombra(x.nota).map(m => m.id))].filter(i => i !== x.id).map(ente), laNombran = h.entes.filter(o => o !== x && nombra(o.nota).some(m => m.id === x.id));
  const chips = L => `<div class="chips">${L.map(o => `<button class="link" data-a="${tope ? 'ficha' : 'verMundo'}" data-id="${o.id}">${esc(o.nombre)}</button>`).join('')}</div>`;
  const li = (d, fija) => `<li>${d.rota ? `<span class="cita">${esc(d.frase)}</span>` : `<button class="cita" data-a="ir" data-e="${d.e}" data-i="${d.i}" data-f="${d.f}">${esc(corta(fija ? d.frase : d.s, 260))}</button>`}<button class="link chico" data-a="${fija ? 'desfija' : 'fija'}" data-id="${fija ? d.id : x.id}" data-e="${d.e}" data-i="${d.i}" data-f="${d.f}">${fija ? 'Soltar' : 'Fijar'}</button><span class="suave chico de">${esc(nomEsc(esc_(d.e)))}${d.rota ? '. La frase cambió en el texto.' : ''}</span></li>`;
  const voces = tope ? [] : [...new Set(D.map(d => narra(esc_(d.e))).filter(Boolean))], voz = voces.length > 1 && voces.find(v => v.id === segun), V = tope ? D.slice(-tope) : voz ? D.filter(d => narra(esc_(d.e)) === voz) : D;
  return `<input type="text" class="nom" data-ente="${x.id}" data-c="nombre" aria-label="Nombre" value="${esc(x.nombre)}">
  <div class="tipos" role="group" aria-label="Etiquetas">${h.etiquetas.filter((t, k) => k < 10 || tiene(x, t.id)).map(t => `<button data-a="tag" data-id="${x.id}" data-t="${t.id}" aria-pressed="${tiene(x, t.id)}">${esc(t.nombre)}</button>`).join('')}<button class="mas" data-a="otraTag" data-id="${x.id}">Otra…</button></div>
  <div><label for="nota-${x.id}">Lo que sabés y no está en el texto</label><textarea id="nota-${x.id}" data-ente="${x.id}" data-c="nota" lang="es">${esc(x.nota)}</textarea>${enNota.length ? chips(enNota) : ''}</div>
  <div><label for="otros-${x.id}">También le dicen</label><input type="text" id="otros-${x.id}" data-ente="${x.id}" data-c="otros" placeholder="Apodos, separados por coma" value="${esc(x.otros.join(', '))}"></div>
  ${F.length ? `<div><h2>Fijado</h2><ul class="dichos">${F.map(d => li(d, true)).join('')}</ul></div>` : ''}
  ${V.length ? `<div><h2>${F.length ? 'También dijiste' : 'Lo que ya dijiste'}</h2>${voces.length > 1 ? segunQuien(voces, D) : ''}<ul class="dichos">${V.map(d => li(d)).join('')}</ul>${tope && D.length > V.length ? `<p class="suave chico">Las últimas ${V.length} de ${D.length}.</p>` : ''}</div>` : F.length || narradas.length ? '' : '<p class="suave">Todavía no aparece en ninguna escena.</p>'}
  ${narradas.length ? `<div><h2>Lo cuenta</h2><div class="chips">${narradas.map(e => `<button class="link" data-a="escena" data-id="${e.id}">${esc(corta(nomEsc(e), 60))}</button>`).join('')}</div></div>` : ''}${con.length ? `<div><h2>Comparte escenas con</h2>${chips(con.map(o => o[0]))}</div>` : ''}${laNombran.length ? `<div><h2>También en las notas de</h2>${chips(laNombran)}</div>` : ''}`;
}

// mundo
const ESPECIAL = ['nombres', 'nuevos', 'etiquetas'], plegados = new Set();
function mundo() {
  if ($('.mundo')) anota();
  const rs = $('.mundo .riel')?.scrollTop || 0, enF = document.activeElement?.id === 'nEnte';
  $('#v').innerHTML = `<div class="mundo ${enMundo ? 'con' : ''}"><aside class="riel"><form id="nuevoEnte"><input type="text" id="nEnte" autocomplete="off" placeholder="Buscar o sumar un nombre" aria-label="Buscar o sumar un nombre" value="${esc(filtro)}"></form><div id="lista"></div></aside>
  <section class="der"><button class="nada alMundo" data-a="alMundo">${ico('volver')} Todo el mundo</button><div id="der"></div></section></div>`; lista(); derecha();
  $('.mundo .riel').scrollTop = rs; if (enF) $('#nEnte').focus(); registra();
}
function lista() {
  const c = $('#lista'); if (!c) return; const q = T.llana(filtro.trim()), N = nuevos(), cu = {}; for (const e of h.escenas) for (const m of menciones(e)) cu[m.id] = (cu[m.id] || 0) + 1;
  const va = h.entes.filter(e => !q || [e.nombre, ...e.otros, ...e.tags.map(t => etq(t).nombre)].some(o => T.llana(o).includes(q))), igual = q && va.some(e => [e.nombre, ...e.otros].some(o => T.llana(o) === q));
  c.innerHTML = (q && !igual ? `<button class="sumaEste" data-a="sumaEste">Sumar «${esc(filtro.trim())}»</button>` : '')
  + (q ? '' : `<ul class="extras">${N.length ? `<li><button data-a="verMundo" data-id="nuevos" ${enMundo === 'nuevos' ? 'aria-current="true"' : ''}>Nombres nuevos<small>${num(N.length)}</small></button></li>` : ''}<li><button data-a="nombres" ${enMundo === 'nombres' ? 'aria-current="true"' : ''}>Inventar nombres</button></li><li><button data-a="verMundo" data-id="etiquetas" ${enMundo === 'etiquetas' ? 'aria-current="true"' : ''}>Etiquetas<small>${h.etiquetas.length}</small></button></li></ul>`)
  + [...h.etiquetas, { id: '', nombre: 'Sin etiqueta' }].map(t => { const L = va.filter(e => t.id ? tiene(e, t.id) : !e.tags.length).sort((a, b) => (cu[b.id] || 0) - (cu[a.id] || 0) || a.nombre.localeCompare(b.nombre)), ab = q || !plegados.has(t.id); return L.length ? `<h2><button class="pliega" data-a="pliega" data-t="${t.id}" aria-expanded="${!!ab}">${esc(t.id ? varios(t.nombre) : t.nombre)}<small>${L.length}</small></button></h2>${ab ? `<ul>${L.map(e => `<li style="--c:var(--h${e.color})"><button data-a="verMundo" data-id="${e.id}" ${e.id === enMundo ? 'aria-current="true"' : ''}><span class="nombre">${esc(e.nombre)}</span><small title="Veces que lo nombraste">${num(cu[e.id] || 0)}</small></button></li>`).join('')}</ul>` : ''}` : ''; }).join('');
}
function derecha() {
  const x = enMundo && !ESPECIAL.includes(enMundo) ? ente(enMundo) : null, c = $('#der');
  if (enMundo === 'nombres') return inventar(c); if (enMundo === 'nuevos') return revisar(c); if (enMundo === 'etiquetas') return etiquetas(c);
  c.innerHTML = x ? `<div class="ficha" style="--c:var(--h${x.color});gap:24px">${ficha(x)}<div><button data-a="borraEnte" data-id="${x.id}">Sacar del mundo</button></div></div>`
    : `<h1 class="gran">${h.entes.length ? 'Elegí a alguien' : 'Tu mundo empieza vacío'}</h1><p class="suave" style="max-width:56ch">${h.entes.length ? 'Cada ficha junta sola todo lo que ya contaste en el texto. Lo que anotes acá también cuenta: si en una nota nombrás otro lugar, queda unido.' : 'Podés escribir y dejar que se llene solo, o empezar por acá: escribí un nombre en la lista y sumalo.'}</p>`;
}
function etiquetas(c) {
  c.innerHTML = `<h1 class="gran">Etiquetas</h1><p class="suave" style="max-width:58ch;margin-bottom:22px">Con esto se ordena tu mundo. Cambiales el nombre, sumá las que te falten y sacá las que no uses. Un mismo nombre puede llevar varias: una espada puede ser objeto y leyenda.</p>
  <form id="nuevaEtq" class="fila"><input type="text" id="nEtq" autocomplete="off" aria-label="Etiqueta nueva" placeholder="Etiqueta nueva: Profecía, Idioma, Ley"><button>Sumar</button></form>
  <ul class="etqs">${h.etiquetas.map((t, k) => { const n = h.entes.filter(e => tiene(e, t.id)).length; return `<li><input type="text" data-etq="${t.id}" aria-label="Nombre de la etiqueta" value="${esc(t.nombre)}"><span class="suave chico">${n ? plural(n, 'nombre', 'nombres') : 'Sin usar'}</span><button class="nada icono" data-a="menuEtq" data-t="${t.id}" aria-label="Opciones de ${esc(t.nombre)}">${ico('mas')}</button></li>`; }).join('')}</ul>`;
}
// sumar una etiqueta, o devolver la que ya existía con ese nombre
const creaTag = n => { n = n.trim(); const ya = h.etiquetas.find(t => T.llana(t.nombre) === T.llana(n)); if (ya) return ya.id; const t = { id: id(), nombre: n[0].toUpperCase() + n.slice(1) }; h.etiquetas.push(t); toca(); return t.id; };
const eligeTag = (titulo, f) => paleta({ titulo, pide: 'Buscar o crear una etiqueta', lista: (q, mejor) => { const n = q.trim(), L = mejor(h.etiquetas.map(t => ({ v: [t.nombre], t: t.nombre, f: () => f(t.id) })), 60); if (n && !h.etiquetas.some(t => T.llana(t.nombre) === T.llana(n))) L.push({ t: `Crear «${n}»`, f: () => f(creaTag(n)) }); return L; } });
const primera = n => { for (const e of h.escenas) for (const o of [n.nombre, ...n.otros]) { const i = e.texto.indexOf(o); if (i >= 0) return { e: e.id, i, f: i + o.length, s: T.frase(e.texto, i).s }; } return null; };
function revisar(c) {
  const N = nuevos(), P = principales();
  c.innerHTML = `<h1 class="gran">Nombres nuevos</h1><p class="suave" style="margin-bottom:18px">${N.length ? 'Aparecen en el texto y todavía no tienen ficha. Tocá qué es cada uno, o abrí el menú si es otra cosa.' : 'No queda ninguno por revisar.'}</p>${N.length > 1 ? `<div style="margin-bottom:22px">${botonTodos(N, '')}</div>` : ''}<ul class="nuevos largo">${N.slice(0, 120).map(n => { const d = primera(n); return filaNuevo(n).replace(/<\/li>$/, d ? `<p class="suave frase">${esc(corta(d.s, 160))}</p></li>` : '</li>'); }).join('')}</ul>${N.length > 120 ? `<p class="suave chico">Los primeros 120 de ${num(N.length)}.</p>` : ''}`;
}
function inventar(c) {
  if (!h.hablas.length) { h.hablas.push(Math.random() * 1e6 | 0); toca(); } hablaN = Math.min(hablaN, h.hablas.length - 1);
  const L = h.hablas.map(T.habla), H = L[hablaN], dice = Object.fromEntries(H.lex), ya = new Set(h.entes.map(e => e.nombre)), b = (x, t) => `<li><button data-a="tomaNombre" data-t="${t}" data-n="${esc(x.n)}" data-es="${esc(x.es || '')}" ${ya.has(x.n) ? 'disabled' : ''}>${esc(x.n)}${x.es ? `<small>${esc(x.es)}</small>` : ''}</button></li>`;
  c.innerHTML = `<h1 class="gran">Nombres de un mismo lugar</h1><p class="suave" style="margin-bottom:20px">Cada tierra habla distinto. Los nombres de una misma tierra gastaron sus palabras de la misma manera, por eso suenan parientes. Tocá uno para sumarlo a tu mundo.</p>
  <div class="tipos" style="margin-bottom:22px">${L.map((x, i) => `<button data-a="habla" data-k="${i}" aria-pressed="${i === hablaN}">Tierra de ${esc(x.lugares[0].n)}</button>`).join('')}<button data-a="otraHabla">Otra tierra</button></div>
  <p style="margin-bottom:26px;font:18px/1.6 var(--prosa)">Acá, a la noche le dicen <i>${esc(dice.noche)}</i>, al fuego <i>${esc(dice.fuego)}</i>, a la luna <i>${esc(dice.luna)}</i> y a un amigo <i>${esc(dice.amigo)}</i>.</p>
  <div class="dos"><div><h2>Lugares</h2><ul class="voces">${H.lugares.map(x => b(x, 'lugar')).join('')}</ul></div><div><h2>Personas</h2><ul class="voces">${H.gente.map(x => b(x, 'persona')).join('')}</ul></div></div>
  ${h.hablas.length > 1 ? `<div style="margin-top:28px"><button class="link" data-a="sacaHabla">Olvidar esta tierra</button></div>` : ''}`;
}

// tela
function tela() {
  if (orden === 'ramas' && !conRamas()) orden = 'lectura'; if (orden === 'ramas') return ramas();
  const O = orden === 'crono' ? h.crono.map(esc_) : h.escenas, pos = new Map(O.map((e, k) => [e.id, k])), chico = !ancha.matches, X0 = chico ? 136 : 290, FI = 58, SE = 24;
  const busca = T.buscador(h.entes), gente = new Map(h.hilos.map(k => [k, [...new Set(busca([k.nota, ...todas(k).map(m => m.frase)].join('\n')).map(m => m.id))]])), G = [...new Set([...gente.values()].flat())].map(ente).sort((a, b) => a.nombre.localeCompare(b.nombre)); if (!G.some(x => x.id === quienH)) quienH = '';
  const abiertos = sueltos().length, L = h.hilos.filter(k => (!verH || (verH === 'si') === !k.fin) && (!quienH || gente.get(k).includes(quienH))).sort((a, b) => pos.get(a.e) - pos.get(b.e) || a.i - b.i);
  const libreW = Math.min(document.documentElement.clientWidth, 1900) - X0 - SE - 12, cabe = libreW / O.length, W = entera ? Math.max(28, cabe) : Math.max(150, cabe), nums = W < 96, Y0 = nums ? 42 : 78;
  const px = m => { const e = esc_(m.e), p = Math.min(18, W / 4); return X0 + pos.get(m.e) * W + p + (W - 2 * p) * (m.frase && e.texto.length ? Math.min(1, m.i / e.texto.length) : .5); };
  const conTexto = O.map((e, k) => T.palabras(e.texto) ? k : 0), ult = Math.max(0, ...conTexto), fin = X0 + O.length * W, Y1 = Y0 + L.length * FI + 10; let s = '', ro = '', co = '';
  O.forEach((e, k) => { const x = X0 + k * W; co += `<button class="col" draggable="true" data-d="${e.id}" data-a="escena" data-id="${e.id}" style="left:${x}px;width:${W}px;height:${Y0 - 6}px" title="${esc(nomEsc(e))}"><span>${nums ? h.escenas.indexOf(e) + 1 : esc(nomEsc(e))}</span>${e.cuando && !nums ? `<small>${esc(e.cuando)}</small>` : ''}</button>`; if (k) s += `<line x1="${x}" x2="${x}" y1="${Y0}" y2="${Y1}" stroke="var(--linea)" opacity=".6"/>`; });
  L.forEach((k, n) => {
    const y = Y0 + n * FI + FI / 2 + 5, c = k.fin ? 'var(--suave)' : 'var(--hilo)', M = todas(k).map(m => ({ m, x: px(m) })), a = Math.min(...M.map(q => q.x)), b = Math.max(...M.map(q => q.x)), hace = ult - Math.max(...M.map(q => pos.get(q.m.e))), punta = Math.max(b + 14, X0 + (ult + 1) * W - 6);
    ro += `<button class="rot" data-a="verHilo" data-id="${k.id}" data-fila="${k.id}" style="top:${y - FI / 2 + 2}px;height:${FI - 4}px"><span>${esc(nomHilo(k, 80))}</span><small>${k.fin ? 'Cerrado' : hace > 0 ? `${chico ? 'Hace' : 'Sin novedad hace'} ${plural(hace, 'escena', 'escenas')}` : 'Al día'}</small></button>`;
    s += `<g class="fila-h" data-fila="${k.id}">${O.map((e, i) => `<rect class="celda" data-a="menuHilo" data-id="${k.id}" data-e="${e.id}" x="${X0 + i * W}" y="${y - FI / 2 + 3}" width="${W}" height="${FI - 6}"/>`).join('')}<g class="hebra" stroke="${c}" stroke-linecap="round" fill="none"><line x1="${a}" x2="${b}" y1="${y}" y2="${y}" stroke-width="3"/>${k.fin ? '' : `<line x1="${b}" x2="${punta}" y1="${y}" y2="${y}" stroke-width="2.5" stroke-dasharray="2 9" opacity=".75"/><path d="M${punta - 2} ${y}c5 -9 10 -7 8 -1s-5 9 2 10" stroke-width="2.5"/>`}</g>
    ${M.map(({ m, x }) => { const q = m === k ? 'Se abre' : m === k.fin ? 'Se cierra' : 'Avanza', d = `data-a="${m.frase && !m.rota ? 'ir' : 'escena'}" data-id="${m.e}" data-e="${m.e}" data-i="${m.i}" data-f="${m.f}"`; return `<g class="nudo" ${d}><title>${q} en ${esc(nomEsc(esc_(m.e)))}${m.frase ? `: ${esc(corta(m.frase, 200))}` : ''}</title><circle cx="${x}" cy="${y}" r="15" fill="transparent"/>${m === k ? `<circle cx="${x}" cy="${y}" r="7" fill="var(--hoja)" stroke="${c}" stroke-width="3"/>` : m === k.fin ? `<circle cx="${x}" cy="${y}" r="8" fill="${c}"/><path d="M${x - 3.5} ${y}l2.5 3 5 -6" stroke="var(--hoja)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : `<line x1="${x - 5}" x2="${x + 5}" y1="${y + 6}" y2="${y - 6}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`}</g>`; }).join('')}</g>`; });
  const filtros = h.hilos.length ? `<div class="tipos" role="group" aria-label="Qué hilos ver">${[['', 'Todos', h.hilos.length], ['si', 'Abiertos', abiertos], ['no', 'Cerrados', h.hilos.length - abiertos]].map(([k, t, n]) => `<button data-a="verH" data-k="${k}" aria-pressed="${verH === k}">${t} ${n}</button>`).join('')}</div>${G.length ? `<select id="quienH" aria-label="Hilos de quién"><option value="">De cualquiera</option>${G.map(x => `<option value="${x.id}" ${x.id === quienH ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>` : ''}` : '';
  $('#v').innerHTML = `<section class="telar"><div class="cab"><div><h1 class="gran">Telar</h1><p class="suave">${h.hilos.length ? `Un hilo es algo que abriste y tenés que cerrar.${chico ? '' : ' Tocá un cruce para decir que avanza o se cierra ahí.'}` : 'Lo que abriste y todavía no cerraste.'}</p></div>
  <div class="fila"><button class="fuerte" data-a="abreHilo">Abrir un hilo</button>${filtros}${h.hilos.length && libreW / O.length < 150 ? `<button data-a="entera">${entera ? 'Ver de cerca' : 'Ver entero'}</button>` : ''}${h.hilos.length || conRamas() ? ordenes() : ''}</div></div>
  ${L.length ? `<div class="marco" tabindex="0" aria-label="Telar, se desplaza de costado"><div class="pano" style="width:${fin + SE}px;height:${Y1 + 20}px"><div class="rotulos"><i style="width:${X0 - 10}px;height:${Y1 + 20}px"></i>${ro}</div><svg width="100%" height="100%"><defs><pattern id="trama" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 1h3M3 4h3M1 3v3M4 0v3" stroke="var(--tinta)" stroke-opacity=".07"/></pattern></defs><rect x="${X0}" y="${Y0}" width="${fin - X0}" height="${Y1 - Y0}" fill="var(--hoja)"/><rect x="${X0}" y="${Y0}" width="${fin - X0}" height="${Y1 - Y0}" fill="url(#trama)"/>${s}</svg><div class="cabezas ${nums ? 'num' : ''}" style="height:${Y0 - 6}px"><i style="width:${X0}px"></i>${co}</div></div></div>`
  : h.hilos.length ? '<p class="vacioT suave">Ningún hilo con ese filtro.</p>' : `<div class="vacioT"><svg viewBox="0 0 520 70" aria-hidden="true"><g fill="none" stroke="var(--hilo)" stroke-width="3" stroke-linecap="round"><path d="M16 35H330"/><path d="M330 35H486" stroke-dasharray="2 9"/><path d="M490 35c6 -12 14 -10 11 -2s-6 13 3 14"/><path d="M165 42l10 -14M325 42l10 -14" stroke-width="5"/></g><circle cx="16" cy="35" r="8" fill="var(--tela)" stroke="var(--hilo)" stroke-width="3"/></svg><p>Alguien descubre algo, promete algo, esconde algo: ahí se abre un hilo. Avanza cuando la historia lo retoma y se cierra cuando vos decís que esa idea terminó.</p><p class="suave">Podés abrirlo desde acá, o seleccionando la frase en el texto. Hilván no abre ni cierra ninguno por su cuenta.</p></div>`}</section>`; $('.marco')?.scrollTo(...tl);
}
// ---------- hilos: se abren, avanzan y se cierran ----------
const ponPaso = (k, m) => { k.pasos.push({ id: id(), e: m.e, i: m.i, f: m.f, frase: m.frase }); toca(); }, cierraHilo = (k, m) => { k.fin = { e: m.e, i: m.i, f: m.f, frase: m.frase }; toca(); };
function trasHilo() { if (vista === 'tela') tela(); else if (vista === 'escribir') { espejo(); margen(); } }
function pideHilo(m, elige) {
  sel = m; dialogo(`<h2>Abrir un hilo</h2>${m.frase ? `<p class="suave">«${esc(corta(m.frase, 160))}»</p>` : ''}<form id="nuevoHilo"><label for="nHilo">¿Qué queda abierto?</label><input type="text" id="nHilo" autocomplete="off" placeholder="Gaspar encontró la carta y no le dijo a nadie">${elige ? `<label for="eHilo" style="margin-top:14px">¿En qué escena?</label><select id="eHilo">${h.escenas.map(e => `<option value="${e.id}" ${e.id === m.e ? 'selected' : ''}>${esc(corta(nomEsc(e), 70))}</option>`).join('')}</select>` : ''}<div class="fila" style="margin-top:16px"><button class="fuerte">Abrir</button><button type="button" class="nada" data-a="cierra">Cancelar</button></div></form>`); $('#nHilo').focus();
}
const eligeHilo = (titulo, f) => { const cita = sel.frase, pos = k => h.escenas.indexOf(esc_(k.e)); paleta({ titulo, cita, pide: 'Buscar un hilo', lista: (q, mejor) => mejor(sueltos().sort((a, b) => pos(b) - pos(a)).map(k => ({ v: [k.nota, k.frase], t: nomHilo(k, 110), s: nomEsc(esc_(k.e)), f: () => f(k) })), 60) }); };
function verHilo(i) {
  const k = hiloDe(i); if (!k) return; const orde = m => h.escenas.indexOf(esc_(m.e)) * 1e7 + m.i, P = [...k.pasos].sort((a, b) => orde(a) - orde(b)), op = `<option value="">Elegí la escena</option>${h.escenas.map(e => `<option value="${e.id}">${esc(corta(nomEsc(e), 70))}</option>`).join('')}`;
  const G = [...new Set(T.buscador(h.entes)([k.nota, ...todas(k).map(m => m.frase)].join('\n')).map(m => m.id))].map(ente);
  const li = (m, q, b) => `<li><b>${q}</b> <button class="link" data-a="escena" data-id="${m.e}">${esc(corta(nomEsc(esc_(m.e)), 60))}</button>${b || ''}${m.frase ? m.rota ? `<p class="suave chico">«${esc(corta(m.frase, 160))}». Esa frase cambió en el texto.</p>` : `<button class="cita" data-a="ir" data-e="${m.e}" data-i="${m.i}" data-f="${m.f}">«${esc(corta(m.frase, 200))}»</button>` : ''}</li>`;
  dialogo(`<label for="hN">${k.fin ? 'Hilo cerrado' : 'Hilo abierto'}</label><textarea id="hN" class="nomH" rows="2" data-hilo="${k.id}" lang="es" placeholder="¿Qué queda abierto?">${esc(k.nota)}</textarea>
  <ul class="pasosH">${li(k, 'Se abre en')}${P.map(m => li(m, 'Avanza en', `<button class="link chico" data-a="sacaPaso" data-id="${k.id}" data-k="${m.id}">Sacar</button>`)).join('')}${k.fin ? li(k.fin, 'Se cierra en', `<button class="link chico" data-a="reabreV" data-id="${k.id}">Reabrir</button>`) : ''}</ul>
  <div class="dosH"><div><label for="hA">Avanza en</label><select id="hA" data-avanza="${k.id}">${op}</select></div>${k.fin ? '' : `<div><label for="hC">Se cierra en</label><select id="hC" data-cierra="${k.id}">${op}</select></div>`}</div>
  ${G.length ? `<div class="chips" style="margin-bottom:16px">${G.map(x => `<button class="link" data-a="verMundo" data-id="${x.id}"><span class="nombre" style="--c:var(--h${x.color})">${esc(x.nombre)}</span></button>`).join('')}</div>` : ''}<div class="fila"><button data-a="cierra">Listo</button><button class="nada" data-a="sueltaHilo" data-id="${k.id}">Borrar el hilo</button></div>`).classList.add('hiloV');
}
$('#dialogo').addEventListener('close', () => { if (h && $('#dialogo').classList.contains('hiloV')) { $('#dialogo').className = ''; trasHilo(); } });

const ordenes = () => `<div class="tipos" role="group" aria-label="Cómo ver la tela">${[['lectura', 'Como se lee'], ['crono', 'Como pasó'], ...(conRamas() ? [['ramas', 'Los caminos']] : [])].map(([k, t]) => `<button data-a="orden" data-o="${k}" aria-pressed="${orden === k}">${t}</button>`).join('')}</div>`;

// los caminos: cada escena es un retazo, y de cada salida sale su hilo
function ramas() {
  const AN = 232, SEP = 84, AI = 26, M = 36, vivas = alcanza(), hijos = new Map(), hondo = new Map([[h.escenas[0], 0]]), pos = new Map(), madre = new Map();
  // la columna es el camino más largo hasta ahí, sin contar los que vuelven atrás: así todo avanza hacia la derecha
  const post = [], est = new Map([[h.escenas[0], 1]]), pasos = [[h.escenas[0], 0]], vueltas = new Set();
  while (pasos.length) { const p = pasos[pasos.length - 1], S = sigue(p[0]); if (p[1] < S.length) { const s = S[p[1]++]; if (est.get(s) === 1) vueltas.add(p[0].id + s.id); else if (!est.has(s)) { est.set(s, 1); pasos.push([s, 0]); } } else { est.set(p[0], 2); post.push(p[0]); pasos.pop(); } }
  const enOrden = post.reverse(); for (const e of enOrden) for (const s of sigue(e)) if (!vueltas.has(e.id + s.id) && hondo.get(e) + 1 > (hondo.get(s) ?? -1)) { hondo.set(s, hondo.get(e) + 1); madre.set(s, e); }
  for (const e of enOrden) hijos.set(e, [...new Set(sigue(e))].filter(s => madre.get(s) === e));
  const alto = e => 74 + (e.salidas.length ? 8 + e.salidas.length * AI : 0);
  // cada rama ocupa su franja; la escena de la que sale queda en el medio
  const mide = new Map(); for (const e of [...enOrden].reverse()) mide.set(e, Math.max(alto(e), hijos.get(e).reduce((a, s) => a + mide.get(s) + 24, -24)));
  const pone = [[h.escenas[0], 0]]; while (pone.length) { const [e, y] = pone.pop(), H = hijos.get(e); pos.set(e, [M + hondo.get(e) * (AN + SEP), y + (mide.get(e) - alto(e)) / 2]); let z = y + (mide.get(e) - H.reduce((a, s) => a + mide.get(s) + 24, -24)) / 2; for (const s of H) { pone.push([s, z]); z += mide.get(s) + 24; } }
  let y1 = mide.get(h.escenas[0]) + 60; const solas = h.escenas.filter(e => !vivas.has(e)), yS = y1; solas.forEach((e, k) => { pos.set(e, [M + k * (AN + 24), yS + 34]); y1 = Math.max(y1, yS + 34 + alto(e)); });
  const ancho = Math.max(...[...pos.values()].map(p => p[0])) + AN + 90; let s = '', o = '', nudos = 0, atras = 0; const piso = Math.max(...[...pos].filter(([e]) => vivas.has(e)).map(([e, p]) => p[1] + alto(e)));
  for (const [e, [x, y]] of pos) {
    const une = (d, yy) => { const [a, b] = pos.get(d), x0 = x + AN, yd = b + 24, vuelve = a <= x, k = Math.max(40, (a - x0) / 2), 
        // si la curva pasaría por detrás de otra escena, da la vuelta por abajo
        tapa = !vuelve && a - x0 > SEP + 1 && Array.from({ length: 41 }, (_, i) => i / 40).some(t => { const u = 1 - t, bx = u ** 3 * x0 + 3 * u * u * t * (x0 + k) + 3 * u * t * t * (a - k) + t ** 3 * a, by = (u ** 3 + 3 * u * u * t) * yy + (3 * u * t * t + t ** 3) * yd; return [...pos].some(([q, [qx, qy]]) => q !== e && q !== d && bx > qx - 4 && bx < qx + AN + 4 && by > qy - 6 && by < qy + alto(q) + 6); }), rodea = vuelve || tapa, n = rodea ? atras++ % 5 : 0, yb = piso + 16 + n * 10, g = 24 + n * 7;
      s += `<path class="lazo" data-de="${e.id}" data-al="${d.id}" d="${tapa ? `M${x0} ${yy}C${x0 + g} ${yy} ${x0 + g} ${yb} ${x0 + g + 24} ${yb}L${a - g - 24} ${yb}C${a - g} ${yb} ${a - g} ${yd} ${a} ${yd}` : vuelve ? `M${x0} ${yy}C${x0 + 46} ${yy} ${x0 + 46} ${yb} ${x0 - 10} ${yb}L${a + 20} ${yb}C${a - 34} ${yb} ${a - 34} ${yd} ${a} ${yd}` : `M${x0} ${yy}C${x0 + k} ${yy} ${a - k} ${yd} ${a} ${yd}`}" fill="none" stroke="var(--hilo)" stroke-width="2.5" stroke-linecap="round" ${vuelve ? 'stroke-dasharray="3 8" opacity=".6"' : 'stroke-dasharray="10 6"'}/><circle cx="${a}" cy="${yd}" r="4" fill="var(--hilo)"/>`; };
    e.salidas.forEach((k, i) => { const yy = y + 74 + i * AI + AI / 2; if (k.a) une(esc_(k.a), yy); else { nudos++; s += `<path d="M${x + AN} ${yy}q14 4 22 0m0 0l9 -6m-9 6l10 1m-10 -1l8 7" fill="none" stroke="var(--hilo)" stroke-width="2" stroke-linecap="round"/>`; } });
    if (!e.salidas.length) sigue(e).forEach(d => une(d, y + 24));
    const g = enEscena(e), fin = !e.salidas.length && !sigue(e).length;
    o += `<div class="retazo" data-r="${e.id}" style="left:${x}px;top:${y}px;width:${AN}px;height:${alto(e)}px"><button data-a="escena" data-id="${e.id}"><span>${esc(nomEsc(e))}</span><small>${fin ? 'Final' : plural(T.palabras(e.texto), 'palabra', 'palabras')}</small><i>${g.slice(0, 12).map(n => `<b style="background:var(--h${n.color})" title="${esc(n.nombre)}"></b>`).join('')}</i></button>${e.salidas.length ? `<ul>${e.salidas.map(k => `<li title="${esc(k.texto)}">${esc(k.texto || 'Sin decidir')}</li>`).join('')}</ul>` : ''}</div>`;
  }
  const fines = [...vivas].filter(e => !e.salidas.length && !sigue(e).length).length;
  $('#v').innerHTML = `<section class="telar"><div class="cab"><div><h1 class="gran">Los caminos de tu historia</h1><p class="suave">${plural(fines, 'final', 'finales')}.${nudos ? ` ${nudos === 1 ? 'Un camino no lleva' : `${nudos} caminos no llevan`} a ningún lado todavía.` : ''}${solas.length ? ` ${solas.length === 1 ? 'A una escena no llega' : `A ${solas.length} escenas no llega`} ningún camino.` : ''} Los colores de cada retazo son los nombres que aparecen ahí.</p></div>${ordenes()}</div>
  <div class="marco" tabindex="0" aria-label="Mapa de caminos, se desplaza de costado"><div class="pano" style="width:${ancho}px;height:${y1 + 30}px"><svg width="100%" height="100%">${s}</svg>${o}${solas.length ? `<h2 style="position:absolute;left:${M}px;top:${yS}px">Sin camino que llegue</h2>` : ''}</div></div>
  <div class="cab pieT"><button data-a="recorrer">Recorrer la historia</button></div></section>`; $('.marco').scrollTo(...tl);
}

// recorrer: una escena por vez, eligiendo por dónde seguir
function recorre() {
  paso = paso.filter(esc_); if (!paso.length) paso = [h.escenas[0].id];
  const e = esc_(paso[paso.length - 1]), S = e.salidas.length ? e.salidas.filter(k => k.a || k.texto) : sigue(e).map(s => ({ texto: 'Seguir', a: s.id })), G = enEscena(e).filter(x => x.nota);
  $('#v').innerHTML = `<section class="leer recorre"><div class="acc"><div class="fila"><button data-a="atras" ${paso.length < 2 ? 'disabled' : ''}>Volver un paso</button><button data-a="desdeCero" ${paso.length < 2 ? 'disabled' : ''}>Empezar de nuevo</button><button class="nada" data-a="todoTexto">Ver todo el texto</button></div></div>
  <article><h1 tabindex="-1">${esc(nomEsc(e))}</h1>${parrafos(e.texto)}</article>
  <div class="elige">${S.length ? S.map(k => `<button data-a="toma" data-id="${k.a || ''}" ${k.a ? '' : 'disabled'}>${esc(k.texto || 'Seguir')}${k.a ? '' : '<small>Todavía no lleva a ningún lado</small>'}</button>`).join('') : '<p class="suave">Acá termina este camino.</p>'}</div>
  ${G.length ? `<details><summary>Lo que sabés de esta escena</summary><ul class="gente">${G.map(x => `<li style="--c:var(--h${x.color})"><span class="nombre">${esc(x.nombre)}</span><p>${esc(x.nota)}</p></li>`).join('')}</ul></details>` : ''}
  <p class="suave chico" style="margin-top:30px">${paso.length > 1 ? 'Hasta acá: ' + paso.map(i => esc(nomEsc(esc_(i)))).join(', ') + '.' : ''}</p></section>`;
}
const parrafos = (t, e) => { let i = 0; return t.split('\n').map(s => { const a = i; i += s.length + 1; return `<p${e && s.trim() ? ` data-le="${e}" data-i="${a}" data-f="${a + s.length}"` : ''}>${esc(s).replace(T.CURSIVA, '<em>$1</em>').replace(/\[[^\]\n]{2,}\]/g, '<mark>$&</mark>')}</p>`; }).join(''); };

// repasar: cruzar lo que ya está escrito
let sigo = '';
function repasar() {
  const N = h.escenas.filter(e => T.palabras(e.texto)), en = new Map(h.entes.map(x => [x, N.filter(e => menciones(e).some(m => m.id === x.id))]));
  const voces = [...new Set(N.map(narra).filter(Boolean))].map(v => ({ v, L: N.filter(e => narra(e) === v) })).sort((a, b) => b.L.length - a.L.length);
  const calla = ({ v, L }) => h.entes.filter(x => x !== v && tiene(x, 'persona') && en.get(x).length > 2 && !en.get(x).some(e => L.includes(e))), a = x => `<button class="link" data-a="verMundo" data-id="${x.id}">${esc(x.nombre)}</button>`;
  const mudas = N.filter(e => !narra(e) && e.narra !== 'nadie'), claro = mudas.length <= N.length / 5, gente = h.entes.filter(x => tiene(x, 'persona')).sort((p, q) => p.nombre.localeCompare(q.nombre)), abierto = $('#mudas')?.open;
  const lejos = Math.max(3, Math.round(N.length / 6)), atras = h.entes.map(x => ({ x, L: en.get(x) })).filter(o => o.L.length > 1).map(o => ({ ...o, u: o.L[o.L.length - 1] })).map(o => ({ ...o, d: N.length - 1 - N.indexOf(o.u) })).filter(o => o.d >= lejos).sort((p, q) => q.L.length - p.L.length).slice(0, 12);
  const huecos = h.escenas.flatMap(e => T.huecos(e.texto).map(u => ({ ...u, e })));
  const nada = !atras.length && !huecos.length && !voces.length;
  $('#v').innerHTML = `<section class="leer repasa"><h1 tabindex="-1">Repasar</h1>
  <div><label for="sigo">Seguir una palabra por toda la historia</label><input type="text" id="sigo" autocomplete="off" placeholder="Un objeto, un color, un nombre" value="${esc(sigo)}"><div id="rastro" aria-live="polite"></div></div>
  ${voces.length ? `<div><h2>Quién cuenta</h2><ul class="cuentan">${voces.map(o => { const P = [...new Set(o.L.map(leEscribe).filter(Boolean))], C = claro && voces.length > 1 ? calla(o) : []; return `<li style="--c:var(--h${o.v.color})"><button class="link" data-a="verMundo" data-id="${o.v.id}"><span class="nombre">${esc(o.v.nombre)}</span></button> <span class="suave chico">${plural(o.L.length, 'escena', 'escenas')}</span>${P.length ? `<p>Le escribe a ${P.map(a).join(', ')}.</p>` : ''}${C.length ? `<p>Nunca nombra a ${C.slice(0, 8).map(a).join(', ')}${C.length > 8 ? ` y ${C.length - 8} más` : ''}.</p>` : ''}</li>`; }).join('')}</ul>${mudas.length ? `<details id="mudas" ${abierto ? 'open' : ''}><summary>${mudas.length === 1 ? 'Falta decir quién cuenta una escena' : `Falta decir quién cuenta ${mudas.length} escenas`}</summary>${claro || voces.length < 2 ? '' : '<p class="suave chico">Cuando estén casi todas, acá vas a ver a quién no nombra nunca cada uno.</p>'}<ul>${mudas.map(e => `<li><button class="link" data-a="escena" data-id="${e.id}">${esc(corta(nomEsc(e), 60))}</button><select data-muda="${e.id}" aria-label="Quién cuenta ${esc(nomEsc(e))}"><option value="">¿Quién cuenta?</option><option value="nadie">Nadie de la historia</option>${gente.map(x => `<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select></li>`).join('')}</ul></details>` : ''}</div>` : ''}
  ${atras.length ? `<div><h2>Quedaron atrás</h2><ul class="hilos">${atras.map(({ x, u, d }) => { const m = menciones(u).filter(m => m.id === x.id).pop(); return `<li style="--c:var(--h${x.color})"><button class="link" data-a="verMundo" data-id="${x.id}"><span class="nombre">${esc(x.nombre)}</span></button> <span class="suave chico">hace ${plural(d, 'escena', 'escenas')}, en «${esc(corta(nomEsc(u), 60))}»</span><br><button class="cita" data-a="ir" data-e="${u.id}" data-i="${m.i}" data-f="${m.f}">${esc(corta(T.frase(u.texto, m.i).s, 200))}</button></li>`; }).join('')}</ul></div>` : ''}
  ${huecos.length ? `<div><h2>Huecos para llenar</h2><ul class="hilos">${huecos.map(u => `<li><button class="cita" data-a="ir" data-e="${u.e.id}" data-i="${u.i}" data-f="${u.f}">${esc(corta(u.s, 200))}</button><br><span class="suave chico">${esc(corta(nomEsc(u.e), 70))}</span></li>`).join('')}</ul></div>` : ''}
  ${nada ? '<p class="suave">Cuando la historia crezca, acá vas a ver a quién dejaste de nombrar, qué huecos quedaron y, si la cuentan varios, qué calla cada uno.</p>' : ''}</section>`;
  rastro();
}
function rastro() {
  const c = $('#rastro'), q = sigo.trim(); if (!c) return; $('.repasa').classList.toggle('siguiendo', q.length > 2); if (q.length < 3) return c.innerHTML = '';
  const x = h.entes.find(e => [e.nombre, ...e.otros].some(n => n.toLowerCase() === q.toLowerCase())), D = [];
  for (const e of h.escenas) { const v = new Map(); for (const m of x ? menciones(e).filter(m => m.id === x.id) : T.rastro(e.texto, q)) { const s = T.frase(e.texto, m.i); if (v.has(s.i)) v.get(s.i).M.push(m); else { const d = { e: e.id, ...s, M: [m] }; v.set(s.i, d); D.push(d); } } }
  const voces = [...new Set(D.map(d => narra(esc_(d.e))).filter(Boolean))], voz = voces.length > 1 && voces.find(v => v.id === segun), V = voz ? D.filter(d => narra(esc_(d.e)) === voz) : D;
  const pinta1 = d => { const t = esc_(d.e).texto, a = Math.max(d.i, d.M[0].i - 130), z = Math.min(d.f, Math.max(a + 300, d.M[0].f + 60)); let r = a > d.i ? '…' : '', p = a; for (const m of d.M) if (m.f <= z) { r += esc(t.slice(p, m.i)) + `<mark>${esc(t.slice(m.i, m.f))}</mark>`; p = m.f; } return r + esc(t.slice(p, z)) + (z < d.f ? '…' : ''); };
  c.innerHTML = !D.length ? '<p class="suave">No aparece en ninguna escena.</p>' : `<p class="suave chico">${plural(D.length, 'frase', 'frases')} en ${plural(new Set(D.map(d => d.e)).size, 'escena', 'escenas')}${x && x.otros.length ? `, contando ${esc([x.nombre, ...x.otros].filter(n => n.toLowerCase() !== q.toLowerCase()).slice(0, 5).join(', '))}` : ''}.</p>${voces.length > 1 ? segunQuien(voces, D) : ''}<ul class="hilos">${V.slice(0, 200).map(d => { const n = narra(esc_(d.e)); return `<li><button class="cita" data-a="ir" data-e="${d.e}" data-i="${d.M[0].i}" data-f="${d.M[0].f}">${pinta1(d)}</button><br><span class="suave chico">${n ? `<span class="nombre" style="--c:var(--h${n.color})">${esc(n.nombre)}</span>, en ` : ''}«${esc(corta(nomEsc(esc_(d.e)), 70))}»</span></li>`; }).join('')}</ul>${V.length > 200 ? `<p class="suave chico">Las primeras 200 de ${num(V.length)}.</p>` : ''}`;
}

// leer
function leer() {
  if (paso && conRamas()) return recorre(); paso = null;
  const n = h.escenas.reduce((a, e) => a + T.huecos(e.texto).length, 0), t = total(h);
  $('#v').innerHTML = `<section class="leer"><div class="acc"><div class="fila">${conRamas() ? '<button class="fuerte" data-a="recorrer">Recorrer</button>' : ''}${h.escenas.length > 1 ? '<button data-a="indice">Índice</button>' : ''}<button data-a="word">Bajar en Word</button><button data-a="txt">Bajar en texto</button><button data-a="imprime">Imprimir</button></div><p class="suave" style="margin-top:12px">${plural(t, 'palabra', 'palabras')}, unos ${plural(Math.max(1, Math.round(t / 220)), 'minuto', 'minutos')} de lectura.${n ? ` ${n === 1 ? 'Queda un hueco' : `Quedan ${n} huecos`} sin llenar.` : ''} Doble clic en un párrafo para corregirlo.</p></div>
  <article><h1>${esc(h.titulo || 'Historia sin título')}</h1>${conSalidas().map((e, k) => `<section data-esc="${k}">${e.titulo ? `<h2>${esc(e.titulo)}</h2>` : k ? '<div class="corte"></div>' : ''}${parrafos(e.texto, h.escenas[k].id)}</section>`).join('')}</article></section>`;
}

// ---------- moverse ----------
function ir(e, i, f) {
  if (!esc_(e)) return; vista = 'escribir'; act = e; destello = { e, i, f }; const m = $('#margen')?.scrollTop, q = busca; pinta(); if (m) $('#margen').scrollTop = m;
  const c = $('#texto'); c.focus({ preventScroll: true }); c.setSelectionRange(i, i); $('#flota').hidden = true;
  const r = rango(i, f).getBoundingClientRect(); scrollTo({ top: scrollY + r.top - innerHeight * .35 });
  clearTimeout(ir.t); ir.t = setTimeout(() => { destello = null; espejo(); }, 2600);
}
function mueve(quien, antesDe, lista) {
  const L = lista === 'crono' ? h.crono : h.escenas.map(e => e.id), a = L.indexOf(quien); if (a < 0 || quien === antesDe) return; L.splice(a, 1); const b = antesDe ? L.indexOf(antesDe) : L.length; L.splice(b, 0, quien);
  if (lista !== 'crono') { const m = Object.fromEntries(h.escenas.map(e => [e.id, e])); h.escenas = L.map(i => m[i]); } toca();
}
function avisa(t, b, f) { const a = $('#aviso'); a.innerHTML = `<span>${esc(t)}</span>${b ? `<button>${esc(b)}</button>` : ''}`; a.style.paddingRight = b ? '' : '17px'; if (b) $('button', a).onclick = () => { a.classList.remove('ve'); f(); }; a.classList.add('ve'); clearTimeout(avisa.t); avisa.t = setTimeout(() => a.classList.remove('ve'), b ? 9000 : 3500); }
function dialogo(html) { const d = $('#dialogo'); d.className = ''; d.innerHTML = html; if (!d.open) d.showModal(); return d; }
const cierra = () => $('#dialogo').open && $('#dialogo').close();
// menú chico pegado al botón; en el celular sube desde abajo
const menuFuera = () => { const m = $('#menu'); if (m.matches(':popover-open')) m.hidePopover(); };
function menuEn(b, html) {
  const m = $('#menu'); if (!m.showPopover) return dialogo(`<div class="lista">${html}</div>`); if (m.matches(':popover-open')) { m.hidePopover(); if (m.de === b) return; }
  m.innerHTML = html; m.de = b; m.style.cssText = ''; m.showPopover(); m.scrollTop = 0;
  if (ancha.matches) { const r = b.getBoundingClientRect(), w = m.offsetWidth, a = m.offsetHeight; m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left < innerWidth / 2 ? r.left : r.right - w)) + 'px'; m.style.top = Math.max(8, r.bottom + 6 + a > innerHeight - 8 ? r.top - a - 6 < 8 ? innerHeight - a - 8 : r.top - a - 6 : r.bottom + 6) + 'px'; }
  $('button', m)?.focus({ preventScroll: true });
}
$('#menu').addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const B = [...document.querySelectorAll('#menu button:not(:disabled)')]; B[(B.indexOf(document.activeElement) + d + B.length) % B.length].focus(); });
$('#menu').addEventListener('pointerdown', () => $('#menu').toca = true);
document.addEventListener('pointerdown', e => { const m = $('#menu'), b = e.target.closest('[data-a]'); if (b && b !== m.de) m.de = null; }, true);

// ---------- ir a cualquier lado ----------
let pal = null;
function paleta(o = {}) {
  pal = { k: 0, L: [], ...o }; const t = o.pide || 'Ir a una escena, un nombre o una acción';
  dialogo(`${o.titulo ? `<h2>${o.titulo}</h2>` : ''}${o.cita ? `<p class="suave">«${esc(corta(o.cita, 140))}»</p>` : ''}<input type="text" id="pq" role="combobox" aria-expanded="true" aria-controls="pl" aria-autocomplete="list" autocomplete="off" spellcheck="false" aria-label="${t}" placeholder="${t}"><ul id="pl" role="listbox" aria-label="Resultados"></ul>`);
  $('#dialogo').classList.add('pal'); opciones(); $('#pq').focus();
}
const ACCIONES = () => [
  { t: 'Nueva escena', f: () => A.nuevaEscena(), k: 'Ctrl Enter' }, { t: 'Escena anterior', k: 'Alt ↑', f: () => vecina(-1) }, { t: 'Escena siguiente', k: 'Alt ↓', f: () => vecina(1) },
  { t: 'Sólo la hoja', s: 'Sin nada alrededor', f: () => { if (vista !== 'escribir') A.vista({ v: 'escribir' }); A.sola(); } }, { t: 'Me trabé', s: 'Una pregunta sobre esta escena', f: () => { if (vista !== 'escribir') A.vista({ v: 'escribir' }); if (!seVe()) A.panel({ p: 'margen' }); A.trabado(); $('#preg').scrollIntoView({ block: 'nearest' }); } },
  { t: 'Inventar nombres', f: () => { vista = 'mundo'; enMundo = 'nombres'; pinta(); scrollTo(0, 0); } }, { t: 'Tus historias', f: () => A.inicio() }, { t: 'Cambiar entre claro y oscuro', f: () => A.tema() }, { t: 'Bajar en Word', f: () => A.word() }, { t: 'Bajar una copia completa', f: () => A.copia() }, { t: 'Versiones anteriores', f: () => A.versiones() },
  ...Object.entries(VISTAS).map(([k, v], i) => ({ t: v, s: 'Vista', k: `Alt ${i + 1}`, f: () => A.vista({ v: k }) }))];
function halla(q) {
  const b = T.llana(q.trim()), pts = t => { const x = T.llana(t), i = x.indexOf(b); return i < 0 ? 0 : i === 0 ? 3 : /[\p{L}\p{N}]/u.test(x[i - 1]) ? 1 : 2; };
  const mejor = (L, n) => L.map(x => ({ x, p: b ? Math.max(...x.v.map(pts)) : 1 })).filter(o => o.p).sort((a, c) => c.p - a.p).slice(0, n).map(o => o.x);
  if (pal.lista) return pal.lista(q, mejor);
  const E = h.escenas.map((e, i) => ({ g: 'Escenas', id: e.id, v: [nomEsc(e), e.cuando], t: nomEsc(e), s: e.cuando || `${i + 1} de ${h.escenas.length}`, f: () => A.escena({ id: e.id }) })), P = h.entes.map(e => ({ g: 'Nombres', id: e.id, v: [e.nombre, ...e.otros, ...e.tags.map(t => etq(t).nombre)], t: e.nombre, s: dicen(e), c: e.color, f: () => A.verMundo({ id: e.id }) }));
  if (pal.elige) { const o = pal.primero || [], L = mejor([...P].sort((a, c) => o.includes(c.id) - o.includes(a.id)).filter(x => x.id !== pal.menos), 60); return L.map(x => ({ ...x, g: '', f: () => pal.elige(x.id) })); }
  const H = ACCIONES().map(a => ({ g: 'Hacer', v: [a.t, a.s || ''], ...a }));
  if (!b) return [...recientes.map(i => [...E, ...P].find(x => x.id === i)).filter(x => x && !(vista === 'escribir' && x.id === act)).slice(0, 5).map(x => ({ ...x, g: 'Donde estuviste' })), ...H];
  const X = []; if (b.length > 2) for (const e of h.escenas) { for (const m of T.rastro(e.texto, q)) { if (X.length > 5) break; const a = Math.max(0, m.i - 40); X.push({ g: 'En el texto', h: `${a ? '…' : ''}${esc(e.texto.slice(a, m.i))}<mark>${esc(e.texto.slice(m.i, m.f))}</mark>${esc(e.texto.slice(m.f, m.f + 60))}`, s: nomEsc(e), f: () => ir(e.id, m.i, m.f) }); } if (X.length > 5) break; }
  if (X.length) X.push({ g: 'En el texto', t: `Seguir «${q.trim()}» por toda la historia`, f: () => sigueA(q.trim()) });
  return [...mejor(P, 6), ...mejor(E, 6), ...mejor(H, 5), ...X];
}
function opciones() {
  pal.L = halla($('#pq').value); pal.k = Math.min(pal.k, Math.max(0, pal.L.length - 1)); let g = '';
  $('#pl').innerHTML = pal.L.map((x, i) => `${x.g && x.g !== g ? `<li class="grupo" role="presentation">${g = x.g}</li>` : ''}<li role="option" id="p${i}" data-a="opcion" data-i="${i}" aria-selected="${i === pal.k}"${x.c == null ? '' : ` style="--c:var(--h${x.c})"`}><span class="${x.c == null ? '' : 'nombre'}">${x.h || esc(x.t)}</span>${x.s ? `<small>${esc(corta(x.s, 50))}</small>` : ''}${x.k && ancha.matches && !(mac && /Alt/.test(x.k)) ? `<kbd>${mac ? x.k.replace('Ctrl', '⌘') : x.k}</kbd>` : ''}</li>`).join('') || '<li class="suave nadaP">Nada con ese nombre.</li>';
  $('#pq').setAttribute('aria-activedescendant', pal.L.length ? 'p' + pal.k : '');
}
function pasoPal(d) { if (!pal.L.length) return; $('#p' + pal.k)?.setAttribute('aria-selected', 'false'); pal.k = (pal.k + d + pal.L.length) % pal.L.length; const x = $('#p' + pal.k); x.setAttribute('aria-selected', 'true'); x.scrollIntoView({ block: pal.k ? 'nearest' : 'center' }); $('#pq').setAttribute('aria-activedescendant', 'p' + pal.k); }
function vecina(d) { const e = h.escenas[h.escenas.findIndex(x => x.id === act) + d]; if (e) { A.escena({ id: e.id }); if (ancha.matches) $('#texto').focus({ preventScroll: true }); } }
const sigueA = q => { sigo = q; segun = ''; vista = 'repasar'; pinta(); scrollTo(0, 0); };
$('#dialogo').addEventListener('click', e => { if (e.target === e.currentTarget) cierra(); });

function baja(nombre, datos, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([datos], { type: tipo })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
const archivoN = () => (h.titulo || 'Historia sin título').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim().slice(0, 80) || 'Historia';
const bajaCopia = () => baja(archivoN() + '.hilvan', JSON.stringify(h), 'application/json');
async function trae(a) {
  try {
    const ext = a.name.split('.').pop().toLowerCase();
    if (ext === 'hilvan' || ext === 'json') { const x = JSON.parse(await a.text()); if (!Array.isArray(x.escenas)) throw Error('no es una copia de Hilván'); if (await tx('historias', 'readonly', s => s.get(String(x.id))).catch(() => null)) { x.id = id(); x.titulo = (x.titulo || 'Historia') + ' (copia)'; } return abre(x); }
    let t = ext === 'docx' ? await T.deWord(await a.arrayBuffer()) : new TextDecoder().decode(await a.arrayBuffer()), titulo = a.name.replace(/\.[^.]+$/, '');
    if (t.includes('\ufffd')) t = new TextDecoder('windows-1252').decode(await a.arrayBuffer()); // archivos viejos de Windows
    if (ext !== 'docx') t = T.desarma(t).replace(/(?<![\p{L}\p{N}_])_(?=\S)([^_\n]+?)_(?![\p{L}\p{N}_])/gu, '*$1*');
    t = t.replace(/^\ufeff/, '').replace(/\u0001(.*)\n?/, (_, x) => { titulo = x; return ''; }).replace(/\u0001/g, '');
    const fotos = ext === 'docx' && new TextDecoder('latin1').decode(await a.arrayBuffer()).includes('word/media/');
    await abreTexto(titulo, t, fotos);
  } catch (e) { console.error(e); avisa(`No pude leer ${a.name}. Probá con un Word (.docx) o un texto (.txt).`); }
}
async function abreTexto(titulo, t, fotos) { const es = T.parte(t).map(e => nuevaEscena(e.titulo.replace(/\*/g, ''), e.texto)); await abre({ titulo, escenas: es }); const n = nuevos().length; avisa(`${es.length === 1 ? 'Entró como una sola escena' : `Lo separé en ${es.length} escenas`}${n ? ` y encontré ${plural(n, 'nombre', 'nombres')}` : ''}.${fotos ? ' Las imágenes del Word no las traigo.' : ''}`); }

// en un texto largo, los que importan son los que más se nombran
const principales = () => { const L = nuevos(); return L.length > 45 ? L.filter(n => n.n > 2).slice(0, 40) : L; };
const botonTodos = (L, c) => { const P = principales(); return `<button ${c} data-a="todos">${L.length === 1 ? 'Sumarlo' : P.length < L.length ? `Sumar los ${P.length} principales` : `Sumar los ${L.length}`}</button>`; };
function sumaTodos() { const L = principales(); conVuelta(`${plural(L.length, 'nombre sumado', 'nombres sumados')}. Revisá que cada uno sea lo que es.`, () => L.forEach(n => { if (n.de) ente(n.de).otros.push(n.nombre, ...n.otros); else suma(n.nombre, n.tipo, n.otros); })); }
function marcaSel() { const c = $('#texto'); let i = c.selectionStart, f = c.selectionEnd; while (i < f && /\s/.test(c.value[i])) i++; while (f > i && /\s/.test(c.value[f - 1])) f--; return { e: act, i, f, frase: c.value.slice(i, f) }; }
let sel = null;
function trasMarca() { $('#flota').hidden = true; cierra(); toca(); const c = $('#texto'); if (c && sel) { c.focus(); c.setSelectionRange(sel.f, sel.f); } espejo(); margen(); }

// ---------- lo que hace cada botón ----------
const A = {
  inicio: async () => { await guarda(); h = null; copia = null; cartel = null; pinta(); scrollTo(0, 0); },
  nueva: () => abre({ titulo: '' }).then(() => $('#texto').focus()), ejemplo: () => dialogo(`<h2>¿Qué querés ver?</h2><div class="lista"><button data-a="ejemploSi" data-k="0">Un cuento<small>Personajes, hilos sueltos y una escena que pasó antes.</small></button><button data-a="ejemploSi" data-k="1">Una partida de rol<small>Terror para una noche, con caminos según lo que elija la mesa.</small></button></div><button data-a="cierra">Cerrar</button>`), ejemploSi: d => { cierra(); abre(deEjemplo(EJEMPLOS[d.k])); },
  abrir: async d => abre(await tx('historias', 'readonly', s => s.get(d.id))),
  traer: () => dialogo(`<h2>Traer un texto</h2><p>Hilván separa las escenas por títulos o asteriscos y busca los nombres. Tu archivo original no se toca.</p><p><button class="fuerte" data-a="elige">Elegir archivo</button> <span class="suave">Word, texto o una copia de Hilván</span></p><label for="pega">O pegalo acá</label><textarea id="pega" rows="7" lang="es"></textarea><div class="fila" style="margin-top:12px"><button data-a="pegado">Usar este texto</button><button class="nada" data-a="cierra">Cancelar</button></div>`),
  elige: () => $('#archivo').click(), pegado: () => { const t = $('#pega').value; if (!t.trim()) return $('#pega').focus(); cierra(); abreTexto('', t); }, cierra,
  borraHistoria: async d => { const x = await tx('historias', 'readonly', s => s.get(d.id)); dialogo(`<h2>¿Borrar «${esc(x.titulo || 'Historia sin título')}»?</h2><p>Se borra de este navegador con todas sus versiones. No se puede deshacer.</p><div class="fila"><button class="fuerte" data-a="borraSi" data-id="${esc(d.id)}">Borrar historia</button><button data-a="cierra">Cancelar</button></div>`); },
  borraSi: async d => { await tx('historias', 'readwrite', s => s.delete(d.id)); const V = await versiones(d.id); await tx('versiones', 'readwrite', s => { V.forEach(v => s.delete(v.k)); }); await tx('varios', 'readwrite', s => s.delete('copia ' + d.id)); cierra(); pinta(); },
  camino: () => { const e = esc_(act), k = h.escenas.indexOf(e), prox = !e.salidas.length && !e.fin && h.escenas[k + 1]; if (prox) e.salidas.push({ id: id(), texto: '', a: prox.id }); e.salidas.push({ id: id(), texto: '', a: null }); e.fin = false; toca(); caminos(); $('.salidas li input').closest('ul').querySelectorAll('input')[prox ? 0 : e.salidas.length - 1].focus(); },
  sacaCamino: d => { const e = esc_(act); e.salidas = e.salidas.filter(k => k.id !== d.id); toca(); caminos(); },
  termina: () => { const e = esc_(act); e.fin = !e.fin; toca(); caminos(); },
  recorrer: () => { paso = [h.escenas[0].id]; vista = 'leer'; pinta(); scrollTo(0, 0); }, toma: d => { paso.push(d.id); recorre(); scrollTo(0, 0); $('.recorre h1').focus({ preventScroll: true }); },
  atras: () => { paso.pop(); recorre(); scrollTo(0, 0); }, desdeCero: () => { paso = [h.escenas[0].id]; recorre(); scrollTo(0, 0); }, todoTexto: () => { paso = null; leer(); scrollTo(0, 0); },
  vista: d => { if (d.v === vista && d.v !== 'mundo') return scrollTo({ top: 0, behavior: 'smooth' }); if (d.v === 'mundo') enMundo = vista === 'mundo' ? null : foco && !enMundo ? foco : enMundo; vista = d.v; document.body.classList.remove('sola'); pinta(); scrollTo(0, vista === 'escribir' ? lugar[act] || 0 : 0); },
  escena: d => { cierra(); vista = 'escribir'; if (act !== d.id) pregN = 0; act = d.id; pinta(); scrollTo(0, lugar[act] || 0); },
  volver: () => history.back(), paleta: () => paleta(), opcion: d => { const x = pal.L[d.i]; cierra(); x?.f(); }, ir: d => { cierra(); ir(d.e, +d.i, +d.f); },
  nuevaEscena: () => { const e = nuevaEscena(), k = h.escenas.findIndex(x => x.id === act), de = h.escenas[k]; if (de.fin || de.salidas.length) { e.fin = true; de.fin = false; } h.escenas.splice(k + 1, 0, e); h.crono.splice(h.crono.indexOf(act) + 1, 0, e.id); act = e.id; pregN = 0; toca(); pinta(); scrollTo(0, 0); $('#tEsc').focus(); },
  sola: () => { document.body.classList.toggle('sola'); $('#texto').focus({ preventScroll: true }); },
  panel: d => { const t = $('.taller'); if (ancha.matches) { fuera[d.p] = fuera[d.p] ? 0 : 1; try { localStorage.hilvanPaneles = JSON.stringify(fuera); } catch {} altoTras(); return; }
    const c = 'ver-' + d.p; if (t.classList.contains(c)) return history.back(); t.classList.remove('ver-riel', 'ver-margen'); t.classList.add(c); if (!history.state?.panel) registra(true); paneles(); if (d.p === 'riel') $('.escenas [aria-current]')?.scrollIntoView({ block: 'center' }); },
  menuEscena: (d, b) => { const i = d.id || act, k = h.escenas.findIndex(e => e.id === i), n = h.escenas.length, o = (a, t, s) => `<button data-a="${a}" data-id="${i}">${t}${s ? `<small>${s}</small>` : ''}</button>`; menuEn(b, `${d.id ? '' : o('sola', 'Sólo la hoja', 'Sin nada alrededor')}${i === act ? o('parte', 'Partir en dos', 'Donde está el cursor') : ''}${k ? o('une', 'Unir con la anterior') + o('sube', 'Mover antes') : ''}${k < n - 1 ? o('baja', 'Mover después') : ''}${o('borraEscena', 'Borrar la escena')}`); },
  parte: () => { const e = esc_(act), c = $('#texto').selectionStart, cola = e.texto.slice(c), sal = cola.length - cola.trimStart().length; cierra(); if (!c || !cola.trim()) return avisa('Poné el cursor donde querés cortar y probá de nuevo.');
    conVuelta('Escena partida en dos.', () => { const n = nuevaEscena('', cola.trimStart(), e.cuando), d = c + sal; n.narra = e.narra; n.salidas = e.salidas; n.fin = e.fin; e.salidas = []; e.fin = false; h.escenas.splice(h.escenas.indexOf(e) + 1, 0, n); h.crono.splice(h.crono.indexOf(e.id) + 1, 0, n.id);
      for (const m of marcasDe(e)) if (m.i >= d) { m.e = n.id; m.i -= d; m.f -= d; } else if (m.f > c) { m.f = c; m.frase = e.texto.slice(m.i, c); if (!m.frase) m.rota = true; } e.texto = e.texto.slice(0, c).trimEnd(); for (const m of marcasDe(e)) if (m.f > e.texto.length) { m.f = e.texto.length; if (m.i >= m.f) m.rota = true; else m.frase = e.texto.slice(m.i, m.f); } act = n.id; }); },
  une: q => { cierra(); conVuelta('Escenas unidas.', () => { const k = h.escenas.findIndex(e => e.id === q.id), a = h.escenas[k - 1], b = h.escenas[k], sep = a.texto && b.texto ? '\n\n' : '', d = a.texto.length + sep.length; for (const m of marcasDe(b)) { m.e = a.id; m.i += d; m.f += d; } a.texto += sep + b.texto; a.titulo ||= b.titulo; a.cuando ||= b.cuando; a.narra ||= b.narra; a.salidas = [...a.salidas, ...b.salidas].filter(s => s.a !== b.id && s.a !== a.id); a.fin = b.fin && !a.salidas.length; h.escenas.forEach(x => x.salidas.forEach(s => { if (s.a === b.id) s.a = a.id; })); h.escenas.splice(k, 1); h.crono = h.crono.filter(i => i !== b.id); act = a.id; }); },
  sube: d => corre(d.id, -1), baja: d => corre(d.id, 2),
  borraEscena: d => { cierra(); conVuelta('Escena borrada.', () => { const i = d.id, k = h.escenas.findIndex(e => e.id === i); h.escenas.splice(k, 1); h.escenas.forEach(e => e.salidas.forEach(s => { if (s.a === i) s.a = null; })); if (!h.escenas.length) h.escenas.push(nuevaEscena()); h.crono = h.crono.filter(x => x !== i); h.escenas.forEach(e => h.crono.includes(e.id) || h.crono.push(e.id)); h.hilos.forEach(x => { x.pasos = x.pasos.filter(m => m.e !== i); if (x.fin?.e === i) x.fin = null; if (x.e === i && x.pasos.length) { const { id: _, rota, ...m } = x.pasos.shift(); delete x.rota; Object.assign(x, m); } }); h.hilos = h.hilos.filter(x => x.e !== i); h.datos = h.datos.filter(x => x.e !== i); if (act === i) act = h.escenas[Math.max(0, k - 1)].id; }); },
  // margen
  ficha: d => { foco = d.id; document.activeElement?.blur(); margen(); $('#margen').scrollTop = 0; }, cierraFicha: () => { foco = null; margen(); },
  verMundo: d => { cierra(); if (vista === 'mundo' && !enMundo) yLista = scrollY; enMundo = d.id; if (vista !== 'mundo') { vista = 'mundo'; pinta(); } else mundo(); scrollTo(0, 0); }, alMundo: () => { enMundo = null; mundo(); scrollTo(0, yLista); },
  sumaEste: () => { const n = filtro.trim(); if (!n) return; filtro = ''; sumaA(n); },
  verNuevo: (d, b) => { const n = nuevos().find(x => x.nombre === b.closest('[data-n]').dataset.n), p = n && primera(n); if (p) ir(p.e, p.i, p.f); },
  menuNuevo: (d, b) => { const n = b.closest('[data-n]').dataset.n; menuEn(b, `<div data-n="${esc(n)}">${h.etiquetas.slice(0, 10).map(t => `<button data-a="suma" data-t="${t.id}">${esc(t.nombre)}</button>`).join('')}<button data-a="sumaOtra">Otra etiqueta…</button><hr>${h.entes.length ? '<button data-a="otroNombre">Es otro nombre de…</button>' : ''}<button data-a="ignora">No es nada</button></div>`); },
  otroNombre: (d, b) => { const n = b.closest('[data-n]').dataset.n; paleta({ titulo: `¿De quién es «${esc(n)}»?`, pide: 'Buscar un nombre', primero: enEscena(esc_(act)).map(x => x.id), elige: i => { esOtro(n, i); tras(); avisa(`${n} es ${ente(i).nombre}.`); } }); },
  verFicha: d => { $('#flota').hidden = true; foco = d.id; if (!seVe()) { document.activeElement?.blur(); A.panel({ p: 'margen' }); } margen(); $('#margen').scrollTop = 0; },
  suma: (d, b) => { const n = b.closest('[data-n]').dataset.n, c = nuevos().find(x => x.nombre === n); suma(n, d.t, c?.otros || []); tras(); }, esEl: (d, b) => { esOtro(b.closest('[data-n]').dataset.n, d.id); tras(); },
  ignora: (d, b) => { h.ignorados.push(b.closest('[data-n]').dataset.n); toca(); tras(); }, aproposito: d => { h.ignorados.push(d.k); toca(); margen(); }, todos: sumaTodos,
  sueltaHilo: d => { cierra(); conVuelta('Hilo borrado. El texto sigue igual.', () => h.hilos = h.hilos.filter(k => k.id !== d.id)); },
  verHilo: d => verHilo(d.id),
  menuHilo: (d, b) => { const k = hiloDe(d.id), o = (a, t, s) => `<button data-a="${a}" data-id="${d.id}" data-e="${d.e}">${t}${s ? `<small>${s}</small>` : ''}</button>`, M = todas(k).filter(m => m.e === d.e), donde = esc(corta(nomEsc(esc_(d.e)), 50)); menuEn(b, `<p class="suave chico">${donde}</p>${k.fin?.e === d.e ? o('reabre', 'Reabrir', 'Todavía no se resolvió') : k.fin ? o('cierraEn', 'Se cierra acá, no donde decía') : o('cierraEn', 'Se cierra acá')}${M.length ? '' : o('avanzaEn', 'Avanza acá')}${o('verHilo', 'Ver el hilo entero')}${vista === 'tela' ? `<button data-a="escena" data-id="${d.e}">Ir a la escena</button>` : ''}`); },
  avanzaEn: d => { ponPaso(hiloDe(d.id), { e: d.e, i: 0, f: 0, frase: '' }); trasHilo(); }, cierraEn: d => { cierraHilo(hiloDe(d.id), { e: d.e, i: 0, f: 0, frase: '' }); trasHilo(); avisa('Hilo cerrado.'); }, reabre: d => { hiloDe(d.id).fin = null; toca(); trasHilo(); },
  sacaPaso: d => { const k = hiloDe(d.id); k.pasos = k.pasos.filter(m => m.id !== d.k); toca(); verHilo(d.id); }, abreHilo: d => pideHilo({ e: d.e || act, i: 0, f: 0, frase: '' }, true),
  hiloSi: () => { const n = $('#nHilo').value.trim(), m = { ...sel }; if ($('#eHilo')) m.e = $('#eHilo').value; if (!n && !m.frase) return $('#nHilo').focus(); const k = { id: id(), ...m, nota: n, pasos: [], fin: null }; h.hilos.push(k); toca(); cierra(); trasHilo(); avisa('Hilo abierto. Queda a la vista hasta que lo cierres.'); },
  reabreV: d => { hiloDe(d.id).fin = null; toca(); verHilo(d.id); }, verH: d => { verH = d.k; tela(); },
  trabado: () => { pregN++; pregunta(); }, destrabado: () => { pregN = 0; margen(); $('#texto').focus(); },
  segun: d => { segun = d.id; vista === 'mundo' ? derecha() : rastro(); }, sigue: () => sigueA(marcaSel().frase),
  tag: d => { const x = ente(d.id); x.tags = tiene(x, d.t) ? x.tags.filter(t => t !== d.t) : [...x.tags, d.t]; toca(); const y = scrollY; refresca(); scrollTo(0, y); $(`[data-a=tag][data-t="${d.t}"]`)?.focus({ preventScroll: true }); },
  otraTag: d => eligeTag(`¿Qué es ${esc(ente(d.id).nombre)}?`, t => { const x = ente(d.id); if (!tiene(x, t)) x.tags.push(t); toca(); refresca(); }),
  sumaOtra: (d, b) => { const n = b.closest('[data-n]').dataset.n, c = nuevos().find(x => x.nombre === n); eligeTag(`¿Qué es «${esc(n)}»?`, t => { suma(n, t, c?.otros || []); tras(); }); },
  pliega: d => { plegados.has(d.t) ? plegados.delete(d.t) : plegados.add(d.t); lista(); $(`.pliega[data-t="${d.t}"]`).focus({ preventScroll: true }); },
  menuEtq: (d, b) => { const k = h.etiquetas.findIndex(t => t.id === d.t); menuEn(b, `${k ? `<button data-a="muevetq" data-t="${d.t}" data-k="-1">Subir</button>` : ''}${k < h.etiquetas.length - 1 ? `<button data-a="muevetq" data-t="${d.t}" data-k="1">Bajar</button>` : ''}${FIJAS.includes(d.t) ? '<button disabled>No se puede sacar<small>Hilván la usa al reconocer nombres. Sí podés cambiarle el nombre.</small></button>' : `<button data-a="sacaEtq" data-t="${d.t}">Sacar la etiqueta<small>Los nombres que la tienen se quedan.</small></button>`}`); },
  muevetq: d => { const L = h.etiquetas, k = L.findIndex(t => t.id === d.t), [t] = L.splice(k, 1); L.splice(k + +d.k, 0, t); toca(); tras(); },
  sacaEtq: d => conVuelta(`Etiqueta ${etq(d.t).nombre} sacada.`, () => { h.etiquetas = h.etiquetas.filter(t => t.id !== d.t); h.entes.forEach(e => { e.tags = e.tags.filter(t => t !== d.t); }); }),
  fija: d => { const e = esc_(d.e); h.datos.push({ id: id(), ente: d.id, e: d.e, i: +d.i, f: +d.f, frase: e.texto.slice(+d.i, +d.f) }); toca(); refresca(); }, desfija: d => { h.datos = h.datos.filter(x => x.id !== d.id); toca(); refresca(); },
  borraEnte: d => { enMundo = null; if (foco === d.id) foco = null; conVuelta('Ya no está en el mundo. El texto sigue igual.', () => { h.entes = h.entes.filter(e => e.id !== d.id); h.datos = h.datos.filter(x => x.ente !== d.id); h.escenas.forEach(e => { if (e.narra === d.id) e.narra = ''; }); }); },
  // selección
  hilo: () => { sel = marcaSel(); $('#flota').hidden = true; pideHilo(sel); },
  sigueHilo: () => { sel = marcaSel(); eligeHilo('¿Qué hilo avanza acá?', k => { ponPaso(k, sel); trasMarca(); avisa('Sumado al hilo.'); }); },
  ata: () => { sel = marcaSel(); eligeHilo('¿Qué hilo se cierra acá?', k => { cierraHilo(k, sel); trasMarca(); avisa('Hilo cerrado.'); }); },
  anota: () => { sel = marcaSel(); paleta({ titulo: '¿De quién habla?', cita: sel.frase, pide: 'Buscar un nombre', primero: enEscena(esc_(act)).map(x => x.id), elige: i => { h.datos.push({ id: id(), ente: i, ...sel }); foco = i; trasMarca(); } }); },
  esNombre: () => { sel = marcaSel(); const e = suma(sel.frase, 'persona'); foco = e.id; trasMarca(); },
  // mundo, tela
  nombres: () => { enMundo = 'nombres'; mundo(); scrollTo(0, 0); }, habla: d => { hablaN = +d.k; derecha(); }, otraHabla: () => { h.hablas.push(Math.random() * 1e6 | 0); hablaN = h.hablas.length - 1; toca(); derecha(); }, sacaHabla: () => { h.hablas.splice(hablaN, 1); hablaN = 0; toca(); derecha(); },
  tomaNombre: d => { suma(d.n, d.t, [], d.es ? `En la lengua del lugar, «${d.es}».` : ''); const y = scrollY; mundo(); scrollTo(0, y); avisa(`${d.n} ya está en tu mundo.`); },
  orden: d => { orden = d.o; tl = [0, 0]; tela(); }, entera: () => { entera = !entera; tl = [0, 0]; tela(); },
  indice: (d, b) => menuEn(b, h.escenas.map((e, k) => `<button data-a="salta" data-k="${k}">${esc(corta(nomEsc(e), 70))}</button>`).join('')), salta: d => { const c = $(`[data-esc="${d.k}"]`); scrollTo(0, scrollY + c.getBoundingClientRect().top - 80); }, corrige: d => ir(d.e, 0, 0),
  letra: d => { document.documentElement.dataset.letra = d.k; try { localStorage.hilvanLetra = d.k; } catch {} altoTras(); },
  // salir
  word: () => baja(archivoN() + '.docx', T.aWord(h.titulo || 'Historia sin título', conSalidas()), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
  txt: () => baja(archivoN() + '.txt', '\ufeff' + [h.titulo, ...conSalidas().map((e, k) => (e.titulo ? '# ' + e.titulo + '\n\n' : k ? '* * *\n\n' : '') + e.texto)].filter(Boolean).join('\n\n\n').replace(/\n/g, '\r\n'), 'text/plain'), imprime: () => print(),
  menu: (d, b) => menuEn(b, `<button data-a="inicio2">Tus historias</button><div class="letra" role="group" aria-label="Tamaño de la letra"><span>Letra</span>${[['chica', 'Chica'], ['', 'Media'], ['grande', 'Grande']].map(([k, t]) => `<button data-a="letra" data-k="${k}" aria-pressed="${(document.documentElement.dataset.letra || '') === k}">${t}</button>`).join('')}</div><button data-a="tema">${document.documentElement.dataset.tema === 'noche' ? 'Pasar a claro' : 'Pasar a oscuro'}</button><hr><button data-a="word">Bajar en Word</button><button data-a="copia">Bajar una copia completa<small>Con el mundo y los hilos. Se abre con "Traer un texto".</small></button>${'showSaveFilePicker' in window ? `<button data-a="enlaza">${copia ? 'Cambiar el archivo de copia' : 'Guardar siempre en un archivo'}<small>${copia ? 'Ahora se guarda en ' + esc(copia.a.name) : 'Una copia al día en tu compu mientras escribís.'}</small></button>` : ''}<button data-a="versiones">Versiones anteriores<small>Volver a cómo estaba antes.</small></button>`),
  inicio2: () => { cierra(); A.inicio(); }, copia: bajaCopia,
  tema: () => { const t = document.documentElement.dataset.tema = document.documentElement.dataset.tema === 'noche' ? 'dia' : 'noche'; try { localStorage.hilvanTema = t; } catch {} cierra(); },
  enlaza: async () => { try { const a = await showSaveFilePicker({ suggestedName: archivoN() + '.hilvan', types: [{ description: 'Historia de Hilván', accept: { 'application/json': ['.hilvan'] } }] }); await tx('varios', 'readwrite', s => s.put(a, 'copia ' + h.id)); copia = { h: h.id, a }; cartel = null; pintaCinta(); cierra(); await copiaArchivo(structuredClone(h)); if (copia) avisa('Listo. ' + a.name + ' se actualiza solo.'); } catch (e) { if (e.name !== 'AbortError') avisa('No pude crear ese archivo.'); } },
  retoma: async () => { const a = await tx('varios', 'readonly', s => s.get('copia ' + h.id)); if (a && await a.requestPermission({ mode: 'readwrite' }) === 'granted') { copia = { h: h.id, a }; cartel = null; pintaCinta(); copiaArchivo(structuredClone(h)); } },
  versiones: async () => { await guarda(); const L = await versiones(h.id); dialogo(`<h2>Versiones anteriores</h2><p>${L.length ? 'Volver a una no borra la de ahora: también queda en esta lista.' : 'Todavía no hay. Mientras escribís se guarda una cada diez minutos.'}</p><div class="lista">${L.map(v => `<button data-a="vuelve" data-k="${v.k}">${new Date(v.t).toLocaleString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}<small>${plural(total(v.foto), 'palabra', 'palabras')}</small></button>`).join('')}</div><button data-a="cierra">Cerrar</button>`); },
  vuelve: async d => { const v = (await versiones(h.id)).find(x => x.k === +d.k); await version(structuredClone(h), true); cierra(); h = normaliza(v.foto); act = h.escenas.some(e => e.id === act) ? act : h.escenas[0].id; foco = enMundo = null; toca(); pinta(); avisa('Volviste a esa versión.'); },
  recarga: async () => { const i = h.id, a = act; h = null; await abre(await tx('historias', 'readonly', s => s.get(i))); if (esc_(a)) { act = a; pinta(); } },
};
function corre(i, d) { const k = h.escenas.findIndex(e => e.id === i), y = scrollY; mueve(i, h.escenas[k + d]?.id); pinta(); scrollTo(0, y); }
function altoTras() { paneles(); altoTit(); $('#flota').hidden = true; }
// después de tocar un nombre, se actualiza lo que esté a la vista sin perder el lugar
function tras() { if (vista === 'mundo') { const y = scrollY; mundo(); scrollTo(0, y); } else { espejo(); margen(); quien(); } }
function sumaA(n) { const ya = h.entes.find(x => T.llana(x.nombre) === T.llana(n)), tipo = T.candidatos([`Fue a ${n}.`], [], [])[0]?.tipo || 'persona'; enMundo = (ya || suma(n, tipo)).id; mundo(); scrollTo(0, 0); $('#der textarea').focus(); }
function refresca() { document.activeElement?.blur(); if (vista === 'mundo') mundo(); else { espejo(); margen(); } }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { if (b.closest('#menu')) menuFuera(); if (b.closest('#dialogo') && b.dataset.a !== 'cierra' && b.dataset.a.match(/^(word|copia)$/)) cierra(); A[b.dataset.a]({ ...b.dataset }, b); } else if (e.target.id === 'texto') tocaTexto(); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'nuevaEtq') { const n = $('#nEtq').value.trim(); if (!n) return; creaTag(n); mundo(); $('#nEtq').focus(); } if (e.target.id === 'nuevoHilo') return A.hiloSi(); if (e.target.id === 'nuevoEnte') { const p = $('#lista [data-id]:not([data-id=nuevos])'); if (!filtro.trim()) return; if ($('.sumaEste') && !p) A.sumaEste(); else if (p) { filtro = ''; A.verMundo({ id: p.dataset.id }); } } });
$('#archivo').addEventListener('change', e => { const a = e.target.files[0]; e.target.value = ''; cierra(); if (a) trae(a); });
addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
addEventListener('drop', e => { const a = e.dataTransfer?.files[0]; if (a) { e.preventDefault(); cierra(); trae(a); } });

// escribir de verdad
let espera;
document.addEventListener('beforeinput', e => { // dos guiones hacen una raya de diálogo
  const c = e.target; if (c.id === 'texto' && e.inputType === 'insertText' && e.data === '-' && c.selectionStart === c.selectionEnd && c.value[c.selectionStart - 1] === '-') { e.preventDefault(); c.setSelectionRange(c.selectionStart - 1, c.selectionStart); document.execCommand('insertText', false, '—'); }
});
document.addEventListener('input', e => {
  $('#aviso').classList.remove('ve'); // deshacer después de escribir se llevaría lo recién escrito
  const c = e.target, d = c.dataset;
  if (c.id === 'texto') { cambiaTexto(esc_(act), c.value); $('#flota').hidden = true; espejo(); clearTimeout(espera); espera = setTimeout(() => { if (vista === 'escribir' && h) { margen(); quien(); riel(); cuenta(); } }, 500); }
  else if (c.id === 'titulo') { h.titulo = c.value; document.title = (h.titulo || 'Sin título') + ' · Hilván'; toca(); }
  else if (c.id === 'tEsc') { if (c.value.includes('\n')) { c.value = c.value.replace(/\s*\n\s*/g, ' ').trimEnd(); $('#texto').focus(); } altoTit(); esc_(act).titulo = c.value; toca(); riel(); } else if (c.id === 'cuando') { esc_(act).cuando = c.value; toca(); riel(); }
  else if (c.id === 'sigo') { sigo = c.value; clearTimeout(rastro.t); rastro.t = setTimeout(rastro, 150); }
  else if (c.id === 'pq') { pal.k = 0; opciones(); $('#pl').scrollTop = 0; }
  else if (c.id === 'nEnte') { filtro = c.value; lista(); }
  else if (c.id === 'busca') { busca = c.value; riel(); }
  else if (d.salida && c.type === 'text') { esc_(act).salidas.find(k => k.id === d.salida).texto = c.value; toca(); }
  else if (d.hilo) { hiloDe(d.hilo).nota = c.value; toca(); }
  else if (d.c === 'nota') { ente(d.ente).nota = c.value; toca(); }
});
document.addEventListener('change', e => {
  const c = e.target, d = c.dataset;
  if (d.salida && c.tagName === 'SELECT') { // la escena nueva nace como final, hasta que se le abra un camino
    const de = esc_(act), s = de.salidas.find(k => k.id === d.salida);
    if (c.value === '+') { const n = nuevaEscena(s.texto ? s.texto[0].toUpperCase() + s.texto.slice(1) : ''); n.fin = true; const k = Math.max(h.escenas.indexOf(de), ...de.salidas.map(x => h.escenas.findIndex(q => q.id === x.a))); if (!h.escenas[k].salidas.length && !h.escenas[k].fin && h.escenas[k + 1]) h.escenas.splice(h.escenas.indexOf(de) + 1, 0, n); else { h.escenas[k].salidas.length || (h.escenas[k].fin = true); h.escenas.splice(k + 1, 0, n); } h.crono.splice(h.crono.indexOf(de.id) + 1, 0, n.id); s.a = n.id; }
    else s.a = c.value || null;
    toca(); caminos(); riel(); return;
  }
  if (c.id === 'quienH') { quienH = c.value; return tela(); }
  if (d.cierra && c.value) { cierraHilo(hiloDe(d.cierra), { e: c.value, i: 0, f: 0, frase: '' }); return verHilo(d.cierra); }
  if (d.avanza && c.value) { ponPaso(hiloDe(d.avanza), { e: c.value, i: 0, f: 0, frase: '' }); return verHilo(d.avanza); }
  if (c.id === 'quien') { esc_(act).narra = c.value; toca(); c.blur(); quien(); margen(); return; }
  if (d.muda) { const k = [...document.querySelectorAll('[data-muda]')].indexOf(c), y = scrollY; esc_(d.muda).narra = c.value; toca(); repasar(); scrollTo(0, y); const S = document.querySelectorAll('[data-muda]'); (S[k] || S[k - 1] || $('.repasa h1')).focus({ preventScroll: true }); return; }
  if (d.etq) { const t = etq(d.etq), n = c.value.trim(), ya = n && h.etiquetas.find(o => o !== t && T.llana(o.nombre) === T.llana(n)); if (!n) return c.value = t.nombre;
    if (ya) { if (FIJAS.includes(t.id)) { c.value = t.nombre; return avisa(`Ya hay una etiqueta ${ya.nombre}.`); } const a = ya.id; return conVuelta(`${t.nombre} se unió con ${ya.nombre}.`, () => { h.etiquetas = h.etiquetas.filter(o => o.id !== t.id); h.entes.forEach(e => { if (tiene(e, t.id)) e.tags = [...new Set(e.tags.map(o => o === t.id ? a : o))]; }); }); }
    t.nombre = n; toca(); lista(); return; }
  if (!d.ente) return; const x = ente(d.ente); if (!x) return;
  if (d.c === 'otros') { x.otros = [...new Set(c.value.split(',').map(s => s.trim()).filter(Boolean))]; const L = h.entes.filter(o => o !== x && x.otros.includes(o.nombre)); if (L.length) { c.blur(); return conVuelta(`${L.map(o => o.nombre).join(', ')} y ${x.nombre} ahora son una sola ficha.`, () => { const y = ente(d.ente); L.forEach(o => junta(y, ente(o.id))); }); } toca(); espejo(); }
  if (d.c === 'nombre') { const n = c.value.trim(), v = x.nombre; if (!n) { c.value = v; return; } if (n === v) return; x.nombre = n; x.otros = x.otros.filter(o => o !== n); const veces = h.escenas.reduce((a, s) => a + T.buscador([{ id: 1, nombre: v }])(s.texto).length, 0); if (veces) x.otros.push(v); toca(); espejo(); if (veces) avisa(`En el texto dice ${v} ${plural(veces, 'vez', 'veces')}.`, 'Cambiarlo en todo', () => cambiaNombre(x.id, v, n)); if (vista === 'mundo') setTimeout(mundo); }
  else if (vista === 'mundo' && d.c === 'otros') setTimeout(mundo);
});
document.addEventListener('focusout', e => { if (e.target.closest?.('#margen')) setTimeout(margen); });
function cambiaNombre(i, v, n) { conVuelta(`Ahora dice ${n} en toda la historia.`, () => { const b = T.buscador([{ id: 1, nombre: v }]); for (const e of h.escenas) for (const m of b(e.texto).reverse()) cambiaTexto(e, e.texto.slice(0, m.i) + n + e.texto.slice(m.f)); const x = ente(i); x.otros = x.otros.filter(o => o !== v); }); }

function tocaTexto() { const c = $('#texto'); if (c.selectionStart !== c.selectionEnd) return; const p = c.selectionStart, m = menciones(esc_(act)).find(m => p >= m.i && p <= m.f); if (!m) return; if (seVe() && ancha.matches) { if (foco !== m.id) { foco = m.id; margen(); $('#margen').scrollTop = 0; } return; }
  const f = $('#flota'), x = ente(m.id); f.innerHTML = `<button data-a="verFicha" data-id="${x.id}">Ver a ${esc(x.nombre)}</button>`; f.dataset.en = p; f.hidden = false; const r = rango(m.i, m.f).getBoundingClientRect(); f.style.left = Math.max(8, Math.min(innerWidth - f.offsetWidth - 16, r.left)) + 'px'; f.style.top = scrollY + r.bottom + 10 + 'px'; }
document.addEventListener('selectionchange', () => { const c = document.activeElement; if (c?.id === 'texto' && h) { cursor[act] = c.selectionStart; clearTimeout(recuerda.t); recuerda.t = setTimeout(() => h && recuerda(), 800); } clearTimeout(flota.t); flota.t = setTimeout(flota, 120); });
function flota() {
  const f = $('#flota'), c = $('#texto'); if (!c || document.activeElement !== c || c.selectionStart === c.selectionEnd || !c.value.slice(c.selectionStart, c.selectionEnd).trim()) { if (!f.contains(document.activeElement) && !(c && f.dataset.en === String(c.selectionStart) && c.selectionStart === c.selectionEnd)) f.hidden = true; return; } delete f.dataset.en;
  const t = c.value.slice(c.selectionStart, c.selectionEnd).trim(), corto = /^[^.,;:!?¡¿\n]{2,40}$/.test(t) && t.split(' ').length < 5 && !h.entes.some(e => e.nombre === t || e.otros.includes(t));
  f.innerHTML = `<button data-a="hilo">Abrir un hilo</button>${sueltos().length ? '<button data-a="sigueHilo">Avanza un hilo</button><button data-a="ata">Cierra un hilo</button>' : ''}${h.entes.length ? '<button data-a="anota">Fijar en una ficha</button>' : ''}${corto ? '<button data-a="esNombre">Es un nombre</button>' : ''}${t.length > 2 && t.length < 40 && !t.includes('\n') ? '<button data-a="sigue">Ver dónde más</button>' : ''}`; f.hidden = false;
  const r = rango(c.selectionStart, c.selectionEnd).getBoundingClientRect(), abajo = innerWidth <= 940 || r.top < 120; f.style.left = Math.max(8, Math.min(innerWidth - f.offsetWidth - 16, r.left)) + 'px'; f.style.top = scrollY + (abajo ? r.bottom + 12 : r.top - f.offsetHeight - 8) + 'px';
}
$('#flota').addEventListener('pointerdown', e => e.preventDefault());
document.addEventListener('keydown', e => {
  const ct = e.ctrlKey || e.metaKey;
  if (e.target.id === 'pq') { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pasoPal(d); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); A.opcion({ i: pal.k }); } return; }
  if (h && ct && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); menuFuera(); if (!$('#dialogo').open) paleta(); return; }
  if (h && !$('#dialogo').open) {
    if (ct && e.key === 'Enter' && vista === 'escribir') { e.preventDefault(); return A.nuevaEscena(); }
    if (e.altKey && !ct && !mac) { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], v = Object.keys(VISTAS)[+e.key - 1]; if (d && vista === 'escribir') { e.preventDefault(); return vecina(d); } if (v) { e.preventDefault(); return v === vista || A.vista({ v }); } }
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && h) { e.preventDefault(); guarda(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i' && e.target.id === 'texto') { e.preventDefault(); const c = e.target, i = c.selectionStart, f = c.selectionEnd; if (i !== f) document.execCommand('insertText', false, '*' + c.value.slice(i, f).trim() + '*'); }
  if (e.key === 'Escape') { if ($('.taller')?.matches('.ver-riel,.ver-margen') && !$('#dialogo').open && !$('#menu').matches(':popover-open')) history.back(); $('#flota').hidden = true; if (!$('#dialogo').open) document.body.classList.remove('sola'); }
});

// arrastrar escenas
let lleva = null; const suelta = () => document.querySelectorAll('.encima').forEach(x => x.classList.remove('encima'));
document.addEventListener('dragstart', e => { const l = e.target.closest?.('[data-d]'); if (l) { lleva = l.dataset.d; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); } });
document.addEventListener('dragover', e => { const l = lleva && e.target.closest?.('[data-d]'); if (l) { e.preventDefault(); suelta(); l.classList.add('encima'); } });
document.addEventListener('drop', e => { const l = lleva && e.target.closest?.('[data-d]'); if (l) { e.preventDefault(); const L = vista === 'tela' && orden === 'crono' ? h.crono : h.escenas.map(x => x.id), a = L.indexOf(lleva), b = L.indexOf(l.dataset.d); mueve(lleva, a < b ? L[b + 1] : L[b], vista === 'tela' ? orden : 'lectura'); vista === 'tela' ? tela() : (riel(), margen()); } });
document.addEventListener('dragend', () => { lleva = null; suelta(); });
// en la tela, mirar un hilo apaga los demás
const mira = e => { const p = $('.pano'); if (!p) return; const f = e.target.closest?.('[data-fila]')?.dataset.fila; p.classList.toggle('mira', !!f); p.querySelectorAll('.fila-h').forEach(g => g.classList.toggle('si', g.dataset.fila === f)); const r = e.target.closest?.('[data-r]')?.dataset.r; p.classList.toggle('sigue', !!r); p.querySelectorAll('.lazo').forEach(l => l.classList.toggle('si', l.dataset.de === r || l.dataset.al === r)); };
document.addEventListener('pointerover', mira); document.addEventListener('focusin', mira);
document.fonts?.ready.then(altoTit);
document.addEventListener('dblclick', e => { const p = e.target.closest('[data-le]'); if (p) ir(p.dataset.le, +p.dataset.i, +p.dataset.f); });
ancha.addEventListener('change', () => { $('.taller')?.classList.remove('ver-riel', 'ver-margen'); paneles(); });
addEventListener('resize', () => { altoTit(); $('#flota').hidden = true; if (vista === 'tela' && h) tela(); });

(async () => { const i = location.hash.slice(1), x = i && await tx('historias', 'readonly', s => s.get(i)).catch(() => null); if (x) await abre(x); else pinta(); })();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
