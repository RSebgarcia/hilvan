// Hilván, lectura del texto. Funciones puras: no tocan la página.
(function (root) {
const COMUNES = new Set(`a al algo algunas algunos allá allí ahora además antes aquel aquella aquellos así aunque aún ayer bajo bien bueno cada casi claro como cómo con contra cual cuál cuando cuándo cuanto cuánto de del desde después detrás donde dónde dos durante e el él ella ellas ellos en entonces entre era eran es esa esas ese eso esos esta está estaba están estas este esto estos estuvo fue fueron gracias ha había habían hacia hasta hay hoy igual la las le les lo los luego mañana más me mi mientras mis muy nada nadie ni ningún ninguna no nos nosotros nunca o otra otro para pero poco por porque primero pues que qué quien quién quienes quizá quizás se sé según ser si sí siempre sin sino sobre solo sólo son su sus sólo también tal tampoco tan tanto te ti todas todavía todo todos tras tres tu tú tus un una uno unas unos usted ustedes va vamos vení vos y ya yo mirá dijo preguntó capítulo parte escena prólogo epílogo adentro afuera arriba abajo cerca lejos alguien cualquiera ambos hubo tenía tuvo quiso pudo hola adiós perdón señor señora don doña dios`.split(/\s+/));
const LUGAR = /^(puerto|punta|río|rio|calle|avenida|cerro|villa|monte|lago|laguna|isla|islas|bahía|valle|plaza|barrio|ciudad|san|santa|bajo|cabo|paso|estación|reino|bosque|camino|torre|castillo|casa|bar|hotel|hospital|estancia|provincia|costa|mar)$/i;
const DECIR = /^(dijo|dice|preguntó|pregunta|contestó|contesta|respondió|responde|gritó|murmuró|susurró|pensó|piensa|miró|mira|sonrió|asintió|repitió|agregó|insistió|suspiró|se|le|sabía|quería|tenía|había|estaba)$/i;
const TRATO = /^(don|doña|señor|señora|señorita|tío|tía|doctor|doctora|capitán|capitana|rey|reina|padre|madre|hermano|hermana|abuelo|abuela|profesor|profesora|fray|sor|lord|lady|sir|míster|madame|maese|maestro|maestra|inspector|inspectora|comisario|sargento|teniente|coronel|general|comandante|caballero|duque|duquesa|conde|condesa|marqués|marquesa|príncipe|princesa|dama|patrón|patrona|juez|jueza|cura|papa|emperador|emperatriz)$/i;
const ABREV = /^(sr|sra|srta|srs|sres|dr|dra|vd|vds|ud|uds|mr|mrs|ms|st|sta|sto|prof|profa|lic|ing|cap|gral|cnel|vmd|excmo|ilmo|\p{L})$/iu; // el punto que sigue no termina la frase
const NADA = /^(norte|sur|este|oeste|sudeste|sudoeste|noreste|noroeste|sureste|suroeste|nordeste|poniente|levante|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|lunes|martes|miércoles|jueves|viernes|sábado|domingo|vuestra|vuestras|vuestro|merced|mercedes|excelencia|majestad|alteza|usía|santidad)$/i;
const VERBO = /^(vino|fue|hizo|puso|trajo|supo|dijo|quiso|pudo|vio|dio|era|iba|sabe|dice|tiene|viene|llega|entra|sale|mira|.*(ó|aba|aban|aron|ieron|ían|mente))$/i;
const escapa = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mayus = w => /^\p{Lu}/u.test(w);

// Un buscador para todos los nombres y apodos: el más largo gana.
function buscador(entes) {
  const de = new Map();
  for (const e of entes) for (const n of [e.nombre, ...(e.otros || [])]) if (n && n.trim() && !de.has(n.trim())) de.set(n.trim(), e.id);
  const l = [...de.keys()].sort((a, b) => b.length - a.length);
  if (!l.length) return () => [];
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${l.map(escapa).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
  return t => { const r = []; for (const m of t.matchAll(re)) r.push({ i: m.index, f: m.index + m[0].length, id: de.get(m[0]) }); return r; };
}

// Nombres propios que todavía no tienen ficha. Cada escena se lee una vez y se recuerda.
let leidas = new Map();
function lee(t) {
  const minus = new Set(), medio = [], inicio = [];
  for (const m of t.matchAll(/(?<![\p{L}])\p{Ll}[\p{L}\p{M}'’´`]*/gu)) minus.add(m[0]);
  const tk = [...t.matchAll(/\p{L}(?:[\p{L}\p{M}]|['’´`](?=\p{L}))*|\n|[^\s\p{L}]/gu)].map(m => ({ w: m[0], i: m.index, f: m.index + m[0].length }));
  const pegado = (a, b) => tk[b] && t.slice(tk[a].f, tk[b].i) === ' ', salta = w => ABREV.test(w) || NADA.test(w) || (COMUNES.has(w.toLowerCase()) && !/^(el|la|los|las)$/i.test(w));
  let ini = true;
  for (let k = 0; k < tk.length; k++) {
    const { w } = tk[k];
    if (!/\p{L}/u.test(w)) { if (w === '.' && k && ABREV.test(tk[k - 1].w) && mayus(tk[k - 1].w)) ini = false; else if (/[\n.?!…—–¿¡"«“:(\[\-]/.test(w)) ini = true; else if (/\d/.test(w)) ini = false; continue; }
    if (!mayus(w) || (w.length > 1 && w === w.toUpperCase()) || salta(w) || (ini && COMUNES.has(w.toLowerCase()))) { ini = false; continue; }
    if (ini && TRATO.test(w) && !pegado(k, k + 1)) { ini = false; continue; }
    let j = k; // junta "Puerto de la Cruz"
    for (;;) {
      let s = j + 1; if (!pegado(j, s)) break;
      if (/^del?$/.test(tk[s].w)) { s++; if (pegado(s - 1, s) && /^(la|las|los|el)$/.test(tk[s].w)) s++; if (!pegado(s - 1, s)) break; }
      if (mayus(tk[s].w) && tk[s].w !== tk[s].w.toUpperCase() && !salta(tk[s].w)) j = s; else break;
    }
    const i = tk[k].i, f = tk[j].f, u = { t, i, f, n: t.slice(i, f) };
    if (!ini) medio.push(u);
    else { let r = k + 1; while (r < j && !mayus(tk[r].w)) r++; inicio.push({ ...u, w, r: j > k ? { t, i: tk[r].i, f, n: t.slice(tk[r].i, f) } : null }); }
    k = j; ini = false;
  }
  return { minus, medio, inicio };
}
// El mismo nombre escrito de otra manera: Johnny, Jhonny y Jonny; Mar'loh y Marlo; Puerto Alto y Puertoalto.
const claves = new Map(), clave = n => { let k = claves.get(n); if (k === undefined) { if (claves.size > 2e4) claves.clear(); claves.set(n, k = hazClave(n)); } return k; };
const hazClave = n => n.normalize('NFD').replace(/[^\p{L}]/gu, '').toLowerCase().replace(/ph/g, 'f').replace(/h/g, '').replace(/y/g, 'i').replace(/z/g, 's').replace(/(.)\1+/g, '$1');
// letras de diferencia, contando como una sola las dadas vuelta (Brnuo)
function lejos(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let v, p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], v[j - 2] + 1); } v = p; p = c; }
  return p[b.length];
}
// a es el más usado. Claudio y Claudia, u Orco y Orcos, no son errores: la última letra distinta no cuenta.
function parecido(a, b) {
  const x = clave(a.nombre), y = clave(b.nombre), l = Math.min(x.length, y.length); if (l < 4) return false; if (x === y) return true;
  if (b.n * 3 > a.n || Math.abs(x.length - y.length) > 2 || l < 5 || a.nombre.split(' ').length !== b.nombre.split(' ').length || x.slice(0, l - 1) === y.slice(0, l - 1)) return false;
  const d = lejos(x, y); if (d === 1) return l > (x.length === y.length ? 7 : 5) || (x.length === y.length && [...x].sort().join('') === [...y].sort().join(''));
  return d === 2 && l > 9;
}
function candidatos(textos, entes, ignorados) {
  const ign = new Set((ignorados || []).map(s => s.toLowerCase())), L0 = textos.map(t => [t, leidas.get(t) || lee(t)]); leidas = new Map(L0);
  const minus = new Set(), medio = new Map(), suma = u => { const o = medio.get(u.n) || { nombre: u.n, n: 0, usos: [] }; o.n++; if (o.usos.length < 60) o.usos.push(u); medio.set(u.n, o); };
  for (const [, l] of L0) { for (const w of l.minus) minus.add(w); l.medio.forEach(suma); }
  const dentro = (corto, largo) => { const p = largo.split(' '); return p.length > 1 && !LUGAR.test(corto) && !TRATO.test(corto) && (p[0] === corto || p[p.length - 1] === corto); };
  // Al empezar una frase todo va con mayúscula: sólo vale si hay otra prueba de que es un nombre.
  const alInicio = L0.flatMap(([, l]) => l.inicio), cuenta = {}; for (const a of alInicio) cuenta[a.n] = (cuenta[a.n] || 0) + 1;
  const primeras = new Set([...medio.keys()].map(n => n.split(' ')[0]));
  const contados = new Set();
  for (const a of alInicio) {
    if (medio.has(a.n)) { suma(a); contados.add(a); }
    else if (a.r) { if (!TRATO.test(a.w) && (primeras.has(a.w) || LUGAR.test(a.w) || (!VERBO.test(a.w) && !minus.has(a.w.toLowerCase()) && (cuenta[a.n] > 1 || !medio.has(a.r.n))))) suma(a); else suma(a.r); }
  }
  const puntas = new Set(); for (const n of medio.keys()) { const p = n.split(' '); if (p.length > 1) for (const x of [p[0], p[p.length - 1]]) if (dentro(x, n)) puntas.add(x); }
  for (const a of alInicio) if (!a.r && !contados.has(a) && puntas.has(a.n)) suma(a);
  // "Sancho Dorotea" una vez, con Sancho y Dorotea por todos lados, son dos personas en la misma frase
  for (const [n, c] of medio) { const p = n.split(' '); if (p.length < 2) continue; const a = medio.get(p[0]), b = medio.get(p[p.length - 1]); if (a && b && a !== b && c.n * 10 <= Math.min(a.n, b.n) + 8 && a.n > 2 && b.n > 2) { medio.delete(n); a.n += c.n; b.n += c.n; } }
  const L = [...medio.values()].filter(c => c.nombre.length > 1 && !COMUNES.has(c.nombre.toLowerCase()) && !(TRATO.test(c.nombre)));
  // "Nélida" y "Nélida Barros" son la misma, si no hay otra Nélida que le dispute el nombre
  const conocidos = entes.flatMap(e => [e.nombre, ...(e.otros || [])].map(n => ({ n, e }))), sabido = new Set(conocidos.map(k => k.n));
  const fuera = new Set(), porPunta = new Map(); for (const c of L) { c.otros = []; const p = c.nombre.split(' '); if (p.length > 1) for (const x of new Set([p[0], p[p.length - 1]])) if (dentro(x, c.nombre)) porPunta.set(x, [...(porPunta.get(x) || []), c]); }
  const propio = new Map(L.map(c => [c, c.n]));
  for (const c of L) if (!c.nombre.includes(' ')) {
    const l = (porPunta.get(c.nombre) || []).sort((a, b) => propio.get(b) - propio.get(a)); if (!l.length) continue;
    const g = l[0], n = propio.get(g), resto = l.reduce((a, x) => a + propio.get(x), 0) - n;
    if (resto * 4 > n || (/ del? /.test(g.nombre) && (g.nombre.split(' ').pop() === c.nombre || (n < 3 && c.n > 6) || n * 25 < c.n)) || (LUGAR.test(g.nombre.split(' ')[0]) && n * 4 < c.n)) continue; // "de Lotario" puede ser otro
    g.otros.push(c.nombre); g.n += c.n; g.usos.push(...c.usos); fuera.add(c);
  }
  const V = L.filter(c => !fuera.has(c) && !sabido.has(c.nombre) && !ign.has(c.nombre.toLowerCase())).sort((a, b) => b.n - a.n);
  V.forEach((c, k) => { const g = V.slice(0, k).find(g => !fuera.has(g) && parecido(g, c)); if (g) { g.otros.push(c.nombre, ...c.otros); g.n += c.n; g.usos.push(...c.usos); fuera.add(c); } });
  const veces = new Map(L.map(c => [c.nombre, c.n]));
  return L.filter(c => !fuera.has(c) && !ign.has(c.nombre.toLowerCase()) && !sabido.has(c.nombre)).map(c => {
    let par = conocidos.filter(k => dentro(c.nombre, k.n) || dentro(k.n, c.nombre)); if (!par.length) par = conocidos.filter(k => parecido({ nombre: k.n, n: veces.get(k.n) || 0 }, c));
    const de = new Set(par.map(k => k.e.id)).size === 1 ? par[0].e.id : null;
    return { nombre: c.nombre, otros: c.otros.filter(o => !sabido.has(o)), n: c.n, tipo: adivina(c), de };
  }).sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre));
}
function adivina(c) {
  let p = 1, l = 0, o = 0;
  if (LUGAR.test(c.nombre.split(' ')[0]) && c.nombre.includes(' ')) l += 200;
  if (TRATO.test(c.nombre.split(' ')[0])) p += 200;
  for (const u of c.usos) {
    const a = (u.t.slice(Math.max(0, u.i - 40), u.i).match(/(\p{L}+)\s+$/u) || [])[1] || '', d = (u.t.slice(u.f, u.f + 30).match(/^\s+(\p{L}+)/u) || [])[1] || '';
    if (/^(en|hacia|desde|hasta)$/i.test(a)) l += 3;
    if (TRATO.test(a)) p += 3;
    if (DECIR.test(a) || DECIR.test(d)) p += 2;
    if (/^(el|la|los|las|un|una)$/i.test(a)) o += 2;
  }
  return l > p && l >= o ? 'lugar' : o > p ? 'cosa' : 'persona';
}

// Quién cuenta, si lo dice: "Aquí Mar'loh, informando" al empezar, o la firma al terminar.
function firma(t, M) {
  const a = M[0], z = M[M.length - 1]; if (!a) return null;
  if (/^\s*aqu[ií],?\s+$/i.test(t.slice(0, a.i))) return a.id;
  if (/\p{L}/u.test(t.slice(z.f))) return null; const antes = t.slice(0, z.i);
  return /(?:^|\n)[\s*—–-]*(?:(?:el|la|yo|firma|firmado|atte|atentamente|tuy[oa])[\s,:.]+)*$/i.test(antes) || /(?:con (?:amor|cariño|afecto)|abrazos?|besos?|saludos|atte|atentamente|tuy[oa]|firmado)[\s,.:]+$/i.test(antes) ? z.id : null;
}

// A quién le escribe: "Querida Elena", "Carta a Bruno", "Hola, Elena?" al empezar.
function destino(t, M) {
  const a = M[0]; if (!a) return null; const antes = t.slice(0, a.i);
  if (/^\s*(?:a (?:mi|mis) (?:muy )?querid[oa]s?|(?:mi |muy )?(?:querid|estimad|amad)[oa]s?(?: mí[oa])?|carta (?:a|para)),?\s+$/i.test(antes)) return a.id;
  return /^\s*(?:hola|para),?\s+$/i.test(antes) && /^\s*[,:;.!?\n]/.test(t.slice(a.f)) ? a.id : null;
}

// Dónde más aparece una palabra: sin mirar tildes ni mayúsculas, y desde el comienzo ("cristal" trae "cristales").
const llana = s => s.replace(/[À-Ýà-ý]/g, c => /ñ/i.test(c) ? c : c.normalize('NFD')[0]).replace(/\p{Lu}/gu, c => { const m = c.toLowerCase(); return m.length === c.length ? m : c; });
function rastro(t, q) {
  const b = llana(q.trim()).split(/\s+/).filter(Boolean).map(escapa).join('\\s+'); if (!b) return [];
  return [...llana(t).matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${b}`, 'gu'))].map(m => ({ i: m.index, f: m.index + m[0].length }));
}

// Frase completa alrededor de una posición.
function frase(t, i) {
  let a = i, b = i;
  while (a > 0 && !/[.!?…\n]/.test(t[a - 1])) a--;
  while (b < t.length && !/[.!?…\n]/.test(t[b])) b++;
  while (b < t.length && /[.!?…»"”)]/.test(t[b])) b++;
  while (a < b && /[\s»"”)]/.test(t[a])) a++;
  return { i: a, f: b, s: t.slice(a, b) };
}
const huecos = t => [...t.matchAll(/\[[^\]\n]{2,}\]/g)].map(m => ({ i: m.index, f: m.index + m[0].length, s: m[0].slice(1, -1) }));
const palabras = t => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || []).length;

// Las marcas siguen a su frase aunque se escriba antes, después o en el medio.
function corre(marcas, antes, ahora) {
  if (antes === ahora) return;
  const max = Math.min(antes.length, ahora.length); let p = 0, s = 0;
  while (p < max && antes[p] === ahora[p]) p++;
  while (s < max - p && antes[antes.length - 1 - s] === ahora[ahora.length - 1 - s]) s++;
  const fin = antes.length - s, d = ahora.length - antes.length;
  for (const m of marcas) {
    if (!m.rota) {
      const i = m.i >= fin ? m.i + d : m.i <= p ? m.i : p, f = m.f <= p ? m.f : m.f >= fin ? m.f + d : fin + d;
      if (i >= f || !ahora.slice(i, f).trim()) m.rota = true; else { m.i = i; m.f = f; m.frase = ahora.slice(i, f); }
    }
    if (m.rota) { const k = ahora.indexOf(m.frase); if (k >= 0) { m.i = k; m.f = k + m.frase.length; delete m.rota; } }
  }
}

// Ojos verdes en una escena, negros en otra.
const COLOR = 'verdes?|negr[oa]s?|azul(?:es)?|celestes?|marr[oó]n(?:es)?|gris(?:es)?|castañ[oa]s?|canos?|blanc[oa]s?|rubi[oa]s?|roj[oa]s?|pelirroj[oa]s?|amarill[oa]s?|dorad[oa]s?|miel|clar[oa]s?|oscur[oa]s?';
const RASGO = new RegExp(`(?<![\\p{L}])(ojos|pelo|cabello|barba)\\s+(?:(?!no )\\p{L}+\\s+){0,2}?(${COLOR})(?![\\p{L}])`, 'giu');
const raiz = c => c.toLowerCase().replace('marrones', 'marrón').replace('marron', 'marrón').replace('azules', 'azul').replace('grises', 'gris').replace(/s$/, m => 's').replace(/^(?!gris$)(.*?)s$/, '$1').replace(/a$/, 'o');
function rasgos(escenas, entes) {
  const gente = entes.filter(e => e.tags ? e.tags.includes('persona') : e.tipo === 'persona'), busca = buscador(gente), todo = new Map();
  for (const e of escenas) for (const m of e.texto.matchAll(RASGO)) {
    const ini = e.texto.lastIndexOf('\n', m.index) + 1, fr = frase(e.texto, m.index);
    const antes = busca(e.texto.slice(ini, m.index)).pop(), en = busca(fr.s)[0], quien = antes || en;
    if (!quien) continue;
    const que = m[1].toLowerCase() === 'cabello' ? 'pelo' : m[1].toLowerCase(), k = quien.id + ' ' + que;
    if (!todo.has(k)) todo.set(k, { ente: quien.id, que, L: [] });
    todo.get(k).L.push({ e: e.id, i: m.index, f: m.index + m[0].length, color: raiz(m[2]), dicho: m[2].toLowerCase() });
  }
  const r = [];
  for (const { ente, que, L } of todo.values()) { const a = L[0], b = L.find(x => x.color !== a.color); if (b) r.push({ ente, que, a, b }); }
  return r;
}

// Textos cortados a lo ancho (de un PDF o un .txt viejo): vuelve a unir los renglones de cada párrafo.
function desarma(t) {
  const L = t.replace(/\r\n?/g, '\n').split('\n'), ll = L.filter(l => l.trim()), largos = ll.filter(l => l.length > 50 && l.length < 90).length;
  if (ll.length < 40 || largos < ll.length * .55 || ll.some(l => l.length > 140) || L.length - ll.length < ll.length / 40) return t;
  return L.map((l, k) => { const s = L[k + 1]; l = l.trimEnd(); if (s === undefined) return l; if (l.length > 48 && s.trim() && !/^\s*[—–]/.test(s)) return /\p{Ll}-$/u.test(l) && /^\s*\p{Ll}/u.test(s) ? l.slice(0, -1) : l + ' '; return l + '\n'; }).join('').replace(/ {2,}/g, ' ');
}
const ORDINAL = '(?:\\d+|[IVXLC]+|primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|sext[oa]|s[ée]ptim[oa]|octav[oa]|noven[oa]|d[ée]cim[oa]|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|diecis[ée]is|diecisiete|dieciocho|diecinueve|veinte|[úu]ltimo)';
const CAPITULO = new RegExp(`^\\s*cap[ií]tulo\\s+${ORDINAL}\\s*(?:[.:\\-—–].{0,220})?$`, 'iu');

// Partir un texto largo en escenas: títulos, "Capítulo 3" o separadores.
function parte(t) {
  const L = t.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n'), r = []; let act = { titulo: '', L: [] };
  // capítulos que son sólo un número: valen si van en orden desde el 1 y hay al menos dos
  const ROM = { I: 1, V: 5, X: 10, L: 50, C: 100 }, vale = s => /^\d+$/.test(s) ? +s : [...s].reduce((a, c, i) => a + (ROM[c] < (ROM[s[i + 1]] || 0) ? -ROM[c] : ROM[c]), 0), solos = new Set(); let va = 1;
  L.forEach((l, k) => { const m = l.match(/^\s*(\d{1,3}|[IVXLC]{1,8})\s*[.)]?\s*$/); if (m && vale(m[1]) === va) { solos.add(k); va++; } }); if (va < 3) solos.clear();
  const cierra = () => { const texto = act.L.join('\n').replace(/^\n+|\s+$/g, ''); if (texto || act.titulo) r.push({ titulo: act.titulo, texto }); };
  for (const [k, l] of L.entries()) {
    const h = l.match(/^#{1,6}\s+(.+?)\s*#*$/), c = /^\s*(cap[ií]tulo|escena|parte|pr[óo]logo|ep[ií]logo)(\s+[\dIVXLC\p{L}]+)?\s*([.:\-—]\s*.{1,60})?$/iu.test(l) && l.trim().length < 80;
    if (h || solos.has(k) || CAPITULO.test(l) || (c && !/[.!?]$/.test(l.trim()))) { cierra(); act = { titulo: (h ? h[1] : l).trim(), L: [] }; }
    else if (/^\s*([*#~\-–—•]\s*){3,}$/.test(l) || /^\s*[*#⁂]\s*$/.test(l)) { cierra(); act = { titulo: '', L: [] }; }
    else act.L.push(l);
  }
  cierra();
  // al bajar un título de mayúsculas, los nombres conservan la suya: "Black Dog", no "black dog"
  const usadas = new Set(t.match(/\p{L}+/gu)), conNombres = s => s.replace(/\p{L}+/gu, w => { const M = w[0].toUpperCase() + w.slice(1); return w.length > 2 && !usadas.has(w) && usadas.has(M) ? M : w; });
  // "CAPÍTULO I" y abajo "EL VIEJO MARINO": es el resto del título
  for (const e of r) { const m = e.texto.match(/^([^\n]{3,90})(?:\n|$)/); if (m && /^(cap[ií]tulo|parte)\s+\S+$/i.test(e.titulo.replace(/\.$/, '')) && m[1] === m[1].toUpperCase() && /\p{Lu}{3}/u.test(m[1])) { const s = conNombres(m[1].replace(/[*_]/g, '').trim().replace(/\.$/, '').toLowerCase()), i = s.search(/\p{L}/u); e.titulo = e.titulo.replace(/\.$/, '') + '. ' + s.slice(0, i) + s[i].toUpperCase() + s.slice(i + 1); e.texto = e.texto.slice(m[0].length).replace(/^\n+/, ''); } }
  // un título sin texto le presta el nombre a lo que sigue
  const s = []; for (let k = 0; k < r.length; k++) { if (!r[k].texto && r[k + 1]) { r[k + 1].titulo = [r[k].titulo, r[k + 1].titulo].filter(Boolean).join('. '); continue; } s.push(r[k]); }
  return s.length ? s : [{ titulo: '', texto: '' }];
}

// Word: leer y escribir .docx sin dependencias
const u8 = s => new TextEncoder().encode(s);
const TABLA = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = TABLA[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
function zip(archivos) {
  const P = [], D = []; let pos = 0;
  for (const [nombre, txt] of archivos) {
    const n = u8(nombre), b = u8(txt), c = crc(b);
    const cab = (firma, extra) => { const a = new Uint8Array(extra), v = new DataView(a.buffer); v.setUint32(0, firma, true); const o = extra === 46 ? 6 : 4; if (extra === 46) v.setUint16(4, 20, true); v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, n.length, true); if (extra === 46) v.setUint32(42, pos, true); return a; };
    D.push(cab(0x02014b50, 46), n); const l = cab(0x04034b50, 30); P.push(l, n, b); pos += 30 + n.length + b.length;
  }
  const tam = D.reduce((a, x) => a + x.length, 0), fin = new Uint8Array(22), v = new DataView(fin.buffer);
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, archivos.length, true); v.setUint16(10, archivos.length, true); v.setUint32(12, tam, true); v.setUint32(16, pos, true);
  const T = [...P, ...D, fin], r = new Uint8Array(T.reduce((a, x) => a + x.length, 0)); let o = 0; for (const x of T) { r.set(x, o); o += x.length; } return r;
}
const CURSIVA = /\*(?=[^\s*])([^*\n]*?[^\s*])\*/g; // *así*
const X = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function aWord(titulo, escenas) {
  const p = (t, est) => `<w:p>${est ? `<w:pPr><w:pStyle w:val="${est}"/></w:pPr>` : ''}${t.split(CURSIVA).map((s, k) => s && `<w:r>${k % 2 ? '<w:rPr><w:i/></w:rPr>' : ''}<w:t xml:space="preserve">${X(s)}</w:t></w:r>`).join('')}</w:p>`;
  const cuerpo = p(titulo, 'Title') + escenas.map((e, k) => (e.titulo ? p(e.titulo, 'Heading1') : k ? p('* * *', 'Corte') : '') + e.texto.split('\n').map(l => p(l)).join('')).join('');
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const est = (id, nom, ppr, rpr) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nom}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  return zip([
    ['[Content_Types].xml', H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'],
    ['_rels/.rels', H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels', H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['word/styles.xml', H + `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:sz w:val="23"/><w:lang w:val="es-AR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="340" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${est('Title', 'Title', '<w:spacing w:after="600"/>', '<w:b/><w:sz w:val="48"/>')}${est('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="560" w:after="200"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="30"/>')}${est('Corte', 'Corte', '<w:spacing w:before="320" w:after="320"/><w:jc w:val="center"/>', '')}</w:styles>`],
    ['word/document.xml', H + `<w:document ${NS}><w:body>${cuerpo}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`],
  ]);
}
async function deWord(buf) {
  const b = new Uint8Array(buf), v = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('no es un .docx');
  let o = v.getUint32(e + 16, true), xml = null;
  for (let k = v.getUint16(e + 10, true); k--;) {
    const ln = v.getUint16(o + 28, true), nom = new TextDecoder().decode(b.subarray(o + 46, o + 46 + ln));
    if (nom === 'word/document.xml') {
      const met = v.getUint16(o + 10, true), tam = v.getUint32(o + 20, true), l = v.getUint32(o + 42, true), d = l + 30 + v.getUint16(l + 26, true) + v.getUint16(l + 28, true), crudo = b.subarray(d, d + tam);
      xml = met ? await new Response(new Blob([crudo]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(crudo); break;
    }
    o += 46 + ln + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
  }
  if (xml === null) throw Error('el .docx no tiene texto');
  const lee = s => s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  xml = xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '');
  return [...xml.matchAll(/<w:p(?: [^>]*)?(?:\/>|>([\s\S]*?)<\/w:p>)/g)].map(m => {
    const p = m[1] || '', est = (p.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || '';
    const tr = []; let it = false; // tramos de texto, con o sin cursiva
    for (const x of p.matchAll(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>|<w:(tab|br|cr)(?: [^>]*)?\/>|<w:(r)(?: [^>]*)?>|<w:i(?: w:val="([^"]*)")?\s*\/>/g)) {
      if (x[3]) it = false; else if (x[0].startsWith('<w:i')) it = !/^(0|false|off)$/.test(x[4] || '');
      else { const s = x[2] ? (x[2] === 'tab' ? '\t' : '\n') : lee(x[1]), u = tr[tr.length - 1]; if (u && u.it === it) u.s += s; else tr.push({ it, s }); }
    }
    const t = tr.map(x => x.it && !x.s.includes('*') ? x.s.replace(/[^\n]+/g, l => l.replace(/^(\s*)(.*\S)(\s*)$/, '$1*$2*$3')) : x.s).join('');
    if (/^(title|t[ií]?tulo|puesto)$/i.test(est) && t.trim()) return '\u0001' + t.replace(/\*/g, '');
    return /^(heading|t[ií]?tulo|ttulo)\d/i.test(est) && t.trim() ? '# ' + t.replace(/\*/g, '') : t;
  }).join('\n');
}

// Nombres que suenan de un mismo lugar: raíces latinas gastadas por la misma serie de cambios.
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const SUS = 'mOnte monte m|pOnte puente m|kAmpu campo m|kAstru castillo m|pOrtu puerto m|vIku aldea m|lAku lago m|kOlle colina m|rIpa orilla f|sIlva selva f|vAlle valle f|pƐtra piedra f|vIlla villa f|tUrre torre f|Akwa agua f|fOnte fuente f|plAja playa f|Insula isla f|krUke cruz f|sAle sal f'.split('|').map(s => s.split(' '));
const ADJ = 'Alt alto alta|nƆv nuevo nueva|Alb blanco blanca|nIgr negro negra|lOng largo larga|bƐll hermoso hermosa|klAr claro clara|frIgd frío fría|sIkk seco seca|plAn llano llana|vƐkl viejo vieja|sAnt santo santa|pƐrd perdido perdida|sOl solo sola'.split('|').map(s => s.split(' '));
const GENTE = 'mArku klAwdju juljAnu aurƐlju sevEru lukIlju oktAvju fabrItju valƐrju kornƐlju tibƐrju vitAle florƐntju maksimIlju basIlju adrjAnu silvAnu ursIku konstAntju lawrƐntju mArkja klAwdja juljAna aurƐlja sevEra lukIlja oktAvja fabrItja valƐrja kornƐlja tibƐrja vitAlja florƐntja emIlja basIlja adrjAna silvAna ursIla konstAntja lawrƐntja'.split(' ');
function habla(semilla) {
  const M = root.Motor, rnd = azar(semilla), L = M.REGLAS.filter(r => !r.dura && r.id !== 'apaga' && r.id !== 'h_0'), R = [];
  while (R.length < 15) { let s = rnd() * L.reduce((a, r) => a + r.peso, 0), k = 0; while ((s -= L[k].peso) > 0) k++; R.push(L.splice(k, 1)[0]); }
  const di = w => { for (const r of R) { const n = M.aplica(r, w); if (n.length > 2) w = n; } return M.escribe(w).normalize('NFC').replace(/[ãẽĩõũ]/g, (c, i, t) => c.normalize('NFD')[0] + (/[aeiouáéíóúbp]/.test(t[i + 1] || '') && /[bp]/.test(t[i + 1]) ? 'm' : 'n')).replace(/ë/g, 'e'); };
  const G = s => s[0].toUpperCase() + s.slice(1), usa = new Set();
  const lugares = [], gente = [], lex = M.LEX.map(l => [l.es, di(l.p)]);
  for (let n = 0; lugares.length < 12 && n < 400; n++) {
    const s = SUS[rnd() * SUS.length | 0], a = ADJ[rnd() * ADJ.length | 0], f = s[2] === 'f'; if (usa.has(s[0] + a[0]) || (usa.has(s[0]) && n < 200)) continue;
    let p = s[0].toLowerCase(); if (/^[AEIOUƐƆ]/.test(a[0])) p = p.replace(/[aeiouɛɔ]$/, '');
    const w = G(di(p + a[0] + (f ? 'a' : 'u'))); if (w.length > 11) continue;
    usa.add(s[0] + a[0]); usa.add(s[0]); lugares.push({ n: w, es: s[1] + ' ' + a[(f && s[1] !== 'valle') || s[1] === 'aldea' ? 2 : 1] });
  }
  const T = [...GENTE]; while (gente.length < 16 && T.length) { const w = G(di(T.splice(rnd() * T.length | 0, 1)[0])); if (w.length > 2 && !gente.some(g => g.n === w)) gente.push({ n: w }); }
  return { lugares, gente, lex };
}
root.Texto = { firma, destino, rastro, llana, CURSIVA, desarma, buscador, candidatos, frase, huecos, palabras, corre, rasgos, parte, aWord, deWord, habla };
})(typeof window === 'undefined' ? globalThis : window);
