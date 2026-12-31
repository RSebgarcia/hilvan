// Deriva, motor linguistico. Un caracter = un sonido. Mayuscula = vocal tonica.
// Una "ː" al final de la palabra dice que su vocal tonica es larga: "pAlaː" es paala.
(function (root) {
const VOC = 'aeiouɛɔyøəãẽĩõũ', V = VOC + 'AEIOUƐƆYØÃẼĨÕŨ', T = 'AEIOUƐƆYØÃẼĨÕŨ';
const C = 'ptkbdgfvszθʃʒxhʧʤʦmnɲlʎrʁʝ', FR = 'eɛiyjEƐIYẽẼĩĨ';
const R = s => new RegExp(s.replace(/@/g, `[${V}]`).replace(/#/g, `[${C}]`).replace(/~/g, `[${FR}]`), 'g');
const ABIERTA = '(?!ll|rr)(?=[' + C + ']?[rlwj]?[' + V + '])';
const NAS = { a: 'ã', e: 'ẽ', ɛ: 'ẽ', ə: 'ã', i: 'ĩ', o: 'õ', ɔ: 'õ', ø: 'ẽ', u: 'ũ', y: 'ũ' };
const ORAL = { ã: 'a', ẽ: 'e', ĩ: 'i', õ: 'o', ũ: 'u' };
const caso = (m, f) => c => { const l = c.toLowerCase(), r = m[l] || l; return c === l ? r : r.toUpperCase(); };
const nasal = caso(NAS), oral = caso(ORAL);
const sust = (...p) => { const L = []; for (let i = 0; i < p.length; i += 2) L.push([R(p[i]), p[i + 1]]); return s => L.reduce((a, [x, y]) => a.replace(x, y), s); };
const mapa = (de, a) => { const M = Object.fromEntries([...de].map((c, i) => [c, [...a][i]])); return (_, p, c) => p + M[c]; };

const LIBRE = new RegExp('[' + T + ']' + ABIERTA), SONORA = new RegExp('[' + T + '][bdgvzʒrʁlmn]$'), FINAL = /[eioɛɔu]$/;
const corta = w => w.endsWith('ː') ? w.slice(0, -1) : w;
// peso = que tan comun es que un pueblo empiece a hacerlo
const REGLAS = [
 ['sonoriza', 'p, t, k entre vocales se ablandan en b, d, g', 'amicum, amigo', 6, sust('(@)([ptk])(?=[rw]|@)', mapa('ptk', 'bdg'))],
 ['b_v', 'la b entre vocales pasa a v', 'caballum, cavallo', 3, sust('(@)b(?=r|@)', '$1v')],
 ['cae_dg', 'la d y la g entre vocales desaparecen', 'vitam, vie en francés', 3, sust('(@)[dg](?=@)', '$1')],
 ['kt_jt', 'el grupo ct se afloja en it', 'noctem, noite en portugués', 5, sust('(@)kt', '$1jt')],
 ['kt_tt', 'el grupo ct se iguala en tt', 'noctem, notte en italiano', 4, sust('(@)kt', '$1tt')],
 ['kt_pt', 'el grupo ct pasa a pt', 'noctem, noapte en rumano', 2, sust('(@)kt', '$1pt')],
 ['jt_ch', 'it se junta en ch', 'noite, noche en castellano', 4, sust('jt', 'ʧ')],
 ['k_ch', 'la k ante e, i pasa a ch', 'caelum, cielo en italiano', 6, sust('([^s]|^)k(?=~)', '$1ʧ', 'g(?=~)', 'ʤ')],
 ['sk_sh', 'sc ante e, i pasa a sh', 'piscem, pesce en italiano', 3, sust('sk(?=~)', 'ʃ', 'sʧ', 'ʃ')],
 ['ka_cha', 'la k ante a pasa a ch', 'capram, chèvre en francés', 2, sust('([^s]|^)k(?=[aA])', '$1ʧ')],
 ['ch_ts', 'la ch se adelanta a ts', 'castellano medieval', 3, sust('ʧ', 'ʦ')],
 ['ch_sh', 'la ch se ablanda en sh', 'francés, portugués, andaluz', 3, sust('ʧ', 'ʃ')],
 ['ts_s', 'la ts se simplifica en s', 'América y Andalucía', 4, sust('s?ʦ', 's')],
 ['ts_z', 'la ts pasa a la z de Madrid', 'caelum, cielo en Castilla', 2, sust('s?ʦ', 'θ')],
 ['dzh', 'la dy pierde el golpe inicial', 'gentem, gens en francés', 4, sust('(@)ʤ[eiɛ]$', '$1j', 'ʤ', 'ʒ')],
 ['zh_sh', 'la sh sonora se ensordece', 'castellano del siglo XVI', 3, sust('ʒ', 'ʃ')],
 ['sh_j', 'la sh se va al fondo y pasa a j', 'así nació la jota castellana', 2, sust('ʃ', 'x')],
 ['dipt_cast', 'e y o abiertas se parten en ie, ue', 'mortem, muerte en castellano', 4, sust('([ʧʎʃʒ])Ɛ', '$1E', 'Ɛ(?![jʎʒʧ])', 'jE', 'Ɔ(?![jʎʒʧ])', 'wE')],
 ['dipt_ital', 'e y o abiertas se parten en ie, uo si la sílaba es libre', 'focum, fuoco en italiano', 3, sust('Ɛ' + ABIERTA, 'jE', 'Ɔ' + ABIERTA, 'wO')],
 ['ue_oe', 'ue se funde en una vocal redondeada', 'focum, feu en francés', 2, sust('w[EO]', 'Ø')],
 ['cierra', 'e y o abiertas se confunden con las cerradas', 'sardo', 3, sust('Ɛ', 'E', 'Ɔ', 'O', 'ɛ', 'e', 'ɔ', 'o')],
 ['e_ei', 'la e tónica en sílaba libre pasa a ei', 'francés antiguo', 2, sust('([^jw]|^)E' + ABIERTA, '$1Ej')],
 ['ei_ua', 'ei pasa a ua', 'roi en francés', 2, sust('Ej', 'wA')],
 ['a_e', 'la a tónica en sílaba libre pasa a e', 'salem, sel en francés', 2, sust('([^wj]|^)A(?=[^nmkw' + V + ']?[rl]?[' + V + '])', '$1E')],
 ['u_ü', 'la u se adelanta a ü', 'lunam, lune en francés', 2, sust('U', 'Y')],
 ['apoc_e', 'la e final se pierde tras l, r, n, s, z', 'salem, sal', 5, sust('(@)([lrnszθ])e$', '$1$2')],
 ['apoc', 'caen todas las vocales finales menos la a', 'catalán, francés, rumano', 3, sust('([' + V + 'jw]#|[nmrls][ptkbdgʧʦ]|(#)\\2)[eiouɛɔ]$', '$1')],
 ['a_schwa', 'la a final se apaga', 'capram, capră en rumano', 3, sust('a$', 'ə')],
 ['cae_schwa', 'la vocal final apagada deja de sonar', 'lune en francés', 3, sust('([' + V + 'jw]#|[nmrls]#|(#)\\2|#[rl])ə$', '$1')],
 ['u_o', 'la u final se abre en o', 'filium, hijo', 6, sust('u$', 'o')],
 ['o_u', 'la o final se cierra en u', 'portugués, asturiano', 1, sust('o$', 'u')],
 ['atonas', 'e y o antes del acento se cierran en i, u', 'portugués, catalán oriental', 2, s => s.replace(R('^(#+)([eo])(?=.*[' + T + '])'), (_, a, b) => a + (b === 'e' ? 'i' : 'u'))],
 ['pl_ll', 'cl, pl, fl al empezar pasan a ll', 'clavem, llave', 3, sust('^[kpf]l', 'ʎ')],
 ['pl_pi', 'cl, pl, fl al empezar pasan a chi, pi, fi', 'clavem, chiave en italiano', 3, sust('^([kpf])l', '$1j')],
 ['pl_sh', 'cl y pl al empezar pasan a sh', 'clavem, chave en portugués', 2, sust('^[kp]l', 'ʃ')],
 ['yod', 'li y cl en medio de palabra pasan a ll', 'oculum, olho en portugués', 6, sust('lj', 'ʎ', '(@)[kg]l(?=@)', '$1ʎ', 'nj', 'ɲ', 'vj(?=@)', 'vj')],
 ['ll_zh', 'la ll se roza y pasa a sh sonora', 'filium, fijo en castellano medieval', 3, sust('ʎ', 'ʒ')],
 ['yeismo', 'la ll pasa a y', 'casi toda América', 3, sust('ʎ', 'ʝ')],
 ['sheismo', 'la y pasa a sh', 'Buenos Aires y Montevideo', 3, sust('ʝ', 'ʃ')],
 ['ll_dobla', 'la l doble se moja en ll', 'caballum, caballo', 3, sust('ll', 'ʎ')],
 ['nn_ñ', 'nn y mn se mojan en ñ', 'annum, año', 3, sust('nn|mn', 'ɲ')],
 ['mn_nn', 'mn se iguala en nn', 'somnum, sonno en italiano', 3, sust('mn', 'nn')],
 ['simplifica', 'las consonantes dobles se hacen simples', 'todo el occidente', 5, sust('([ptkbdgfvszmnlʧʤʃ])\\1', '$1')],
 ['f_h', 'la f al empezar se vuelve un soplo', 'filium, hijo', 2, sust('^f(?=@|j)', 'h')],
 ['h_0', 'el soplo de la h desaparece', 'castellano moderno', 4, sust('h', '')],
 ['cae_n', 'la n entre vocales se pierde y deja la vocal nasal', 'lunam, lua en portugués', 2, s => s.replace(R('(@)n(?=@)'), (_, a) => nasal(a))],
 ['nasaliza', 'la vocal se traga la n que cierra la sílaba', 'francés, portugués', 3, s => s.replace(R('(@)[nm](?=[ptkbdgfvszʧʤʦθʃʒx]|$)'), (_, a) => nasal(a))],
 ['desnasal', 'la vocal nasal se limpia ante otra vocal', 'portugués moderno', 4, s => s.replace(R('([ãẽĩõũÃẼĨÕŨ])(?=@)'), (_, a) => oral(a))],
 ['cae_l', 'la l entre vocales desaparece', 'caelum, céu en portugués', 2, sust('(@)l(?=@)', '$1')],
 ['l_r', 'la l entre vocales pasa a r', 'salem, sare en rumano', 2, sust('(@)l(?=@)', '$1r')],
 ['l_u', 'la l al cerrar sílaba pasa a u', 'sal en Brasil', 3, sust('(@)l(?=[ptkbdgfvszʧʦ]|$)', '$1w')],
 ['au_o', 'au se funde en o', 'aurum, oro', 6, sust('Aw', 'O', 'aw', 'o')],
 ['ai_e', 'ai se funde en e', 'lactem, leche', 4, sust('Aj(?=t)', 'Ej', 'Aj', 'E', 'aj', 'e')],
 ['v_b', 'b y v se confunden', 'castellano, gallego, sardo', 3, sust('v', 'b')],
 ['v_w', 'la v se afloja en u', 'novum, nou en rumano', 1, sust('(@)v(?=@|$)', '$1w')],
 ['ensord', 'la consonante final pierde la voz', 'novum, neuf en francés', 3, s => s.replace(/[bdgvzʒʤ]$/, c => 'ptkfsʃʧ'['bdgvzʒʤ'.indexOf(c)])],
 ['kw_p', 'cu ante a pasa a p', 'aquam, apă en rumano', 1, sust('kw(?=[aA])', 'p', 'gw(?=[aA])', 'b')],
 ['kw_k', 'cu y gu pierden la u ante a', 'quattuordecim, catorce', 2, sust('([kg])w(?=[aA])', '$1')],
 ['gorgia', 'la k entre vocales se vuelve un soplo', 'la casa en Florencia', 1, sust('(@)k(?=@)', '$1h')],
 ['s_h', 'la s al cerrar sílaba se vuelve un soplo', 'Andalucía, Caribe, el Plata', 2, sust('(@)s(?=[ptkbdgmnlrʧ]|$)', '$1h')],
 ['r_gutural', 'la r se va a la garganta', 'francés, Puerto Rico', 1, sust('r+', 'ʁ')],
 ['cae_r', 'la r final deja de sonar', 'catalán, andaluz', 1, sust('(@)[rʁ]$', '$1')],
 // duracion: estas reglas reciben tambien la marca de vocal larga
 ['alarga', 'la vocal tónica se estira si la sílaba es libre', 'pala, con a más larga que palla, en italiano', 4, (s, l) => l || LIBRE.test(s) ? s + 'ː' : s, 1],
 ['alarga_fin', 'la vocal tónica se estira ante una consonante sonora final', 'francés, friulano', 2, (s, l) => l || SONORA.test(s) ? s + 'ː' : s, 1],
 ['acorta', 'las vocales largas se acortan', 'así perdió el latín su cantidad', 2, s => s, 1],
 ['apaga', 'el acento pega tan fuerte que apaga las vocales finales', 'napolitano', 2, s => s.replace(FINAL, 'ə')],
].map(([id, ley, real, peso, f, dura]) => ({ id, ley, real, peso, f, dura }));
const POR_ID = Object.fromEntries(REGLAS.map(r => [r.id, r]));

function limpia(s) {
  s = s.replace(/jj+/g, 'j').replace(/ww+/g, 'w').replace(/j(?=[iI])/g, '').replace(/([iI])j(?![' + V + '])/g, '$1').replace(/w(?=[uU])/g, '').replace(/([uU])w/g, '$1');
  let o = '';
  for (const c of s) { const p = o[o.length - 1]; if (p && p.toLowerCase() === c.toLowerCase() && V.includes(c)) { if (T.includes(c)) o = o.slice(0, -1) + c; } else o += c; }
  return o;
}
function aplica(r, w) {
  const s = corta(w), larga = s !== w;
  if (r.dura) return r.f(s, larga);
  const n = limpia(r.f(s));
  if (n === s) return w;
  // una palabra no se gasta hasta volverse irreconocible: siempre queda tonica y algo mas
  if (n.length < 2 || !R('[' + T + ']').test(n)) return w;
  return larga ? n + 'ː' : n;
}

const LEX = `noche|noctem|nƆkte|nOʧe|nOjte|nƆtte|nwI|nwApte
leche|lactem|lAkte|lEʧe|lEjte|lAtte|lE|lApte
agua|aquam|Akwa|Agwa|Agwa|Akkwa|O|Apə
fuego|focum|fƆku|fwEgo|fOgu|fwƆko|fØ|fOk
ojo|oculum|Ɔklu|Oxo|Oʎu|Ɔkkjo|Øj|Okj
hijo|filium|fIlju|Ixo|fIʎu|fIʎo|fIs|fIu
mujer|mulierem|muljƐre|muxEr|muʎƐr|mOʎe||mujEre
piedra|petram|pƐtra|pjEdra|pƐdra|pjƐtra|pjƐʁ|pjAtrə
cielo|caelum|kƐlu|θjElo|sƐw|ʧƐlo|sjƐl|ʧEr
cabra|capram|kApra|kAbra|kAbra|kApra|ʃƐvʁ|kAprə
lobo|lupum|lOpu|lObo|lObu|lUpo|lU|lUp
llave|clavem|klAve|ʎAbe|ʃAve|kjAve|klE|kjAje
lluvia|pluviam|plOvja|ʎUbja|ʃUva|pjƆʤʤa|plwI|plwAje
sal|salem|sAle|sAl|sAl|sAle|sƐl|sAre
pan|panem|pAne|pAn|pÃw|pAne|pẼ|pIne
luna|lunam|lUna|lUna|lUa|lUna|lYn|lUnə
mano|manum|mAnu|mAno|mÃw|mAno|mẼ|mInə
vida|vitam|vIta|bIda|vIda|vIta|vI|
muerte|mortem|mƆrte|mwErte|mOrte|mƆrte|mƆʁ|mwArte
nieve|nivem|nEve|njEbe|nEve|nEve||nEa
caballo|caballum|kabAllu|kabAʎo|kavAlu|kavAllo|ʃəvAl|kAl
rey|regem|rEge|rEj|rEj|rE|ʁwA|rEʤe
oro|aurum|Awru|Oro|Oru|Ɔro|Ɔʁ|Awr
nuevo|novum|nƆvu|nwEbo|nOvu|nwƆvo|nØf|nOw
año|annum|Annu|Aɲo|Anu|Anno|Ã|An
viejo|veclum|vƐklu|bjExo|vƐʎu|vƐkkjo|vjØ|vEkj
pez|piscem|pEske|pEθ|pEjʃe|pEʃʃe||pEʃte
flor|florem|flOre|flOr|flOr|fjOre|flØʁ|flwAre
sueño|somnum|sƆmnu|swEɲo|sOnu|sOnno||sOmn
amigo|amicum|amIku|amIgo|amIgu|amIko|amI|
ocho|octo|Ɔkto|Oʧo|Ojtu|Ɔtto|wIt|Opt
cien|centum|kƐntu|θjEn|sẼ|ʧEnto|sÃ|
hoja|foliam|fƆlja|Oxa|fOʎa|fƆʎa|fØj|fwAje
hierro|ferrum|fƐrru|jErro|fƐrru|fƐrro|fƐʁ|fjEr
viento|ventum|vƐntu|bjEnto|vẼtu|vEnto|vÃ|vInt`.split('\n').map(l => { const p = l.split('|'); return { es: p[0], lat: p[1], p: p[2], reales: p.slice(3) }; });
const REALES = ['castellano', 'portugués', 'italiano', 'francés', 'rumano'];

// distancia entre sonidos: rasgos articulatorios
const CON = {}, VOW = {};
// lugar 0 labio .. 6 glotis, modo, voz
Object.entries({ p: [0, 0, 0], b: [0, 0, 1], t: [2, 0, 0], d: [2, 0, 1], k: [5, 0, 0], g: [5, 0, 1], f: [.5, 2, 0], v: [.5, 2, 1], θ: [1.5, 2, 0], s: [2, 2, 0], z: [2, 2, 1], ʃ: [3, 2, 0], ʒ: [3, 2, 1], x: [5, 2, 0], h: [6, 2, 0], ʧ: [3, 1, 0], ʤ: [3, 1, 1], ʦ: [2, 1, 0], m: [0, 4, 1], n: [2, 4, 1], ɲ: [4, 4, 1], l: [2, 5, 1], ʎ: [4, 5, 1], r: [2, 5.6, 1], ʁ: [5.5, 4.8, 1], ʝ: [4, 2.6, 1], j: [4, 3.4, 1], w: [2.6, 3.4, 1] }).forEach(([k, v]) => CON[k] = v);
Object.entries({ i: [0, 0, 0, 0], y: [0, .3, 1, 0], e: [1, 0, 0, 0], ø: [1, .3, 1, 0], ɛ: [1.6, 0, 0, 0], a: [3, 1, 0, 0], ə: [1.6, 1, 0, 0], ɔ: [1.6, 2, 1, 0], o: [1, 2, 1, 0], u: [0, 2, 1, 0], ã: [3, 1, 0, 1], ẽ: [1, 0, 0, 1], ĩ: [0, 0, 0, 1], õ: [1, 2, 1, 1], ũ: [0, 2, 1, 1] }).forEach(([k, v]) => VOW[k] = v);
function costo(a, b) {
  if (a === b) return 0;
  const A = CON[a], B = CON[b];
  if (A && B) return Math.min(1, Math.abs(A[0] - B[0]) * .14 + Math.abs(A[1] - B[1]) * .17 + Math.abs(A[2] - B[2]) * .15);
  const P = VOW[a], Q = VOW[b];
  if (P && Q) return Math.min(1, Math.abs(P[0] - Q[0]) * .2 + Math.abs(P[1] - Q[1]) * .22 + Math.abs(P[2] - Q[2]) * .1 + Math.abs(P[3] - Q[3]) * .3);
  return 1;
}
const quita = c => 'jwəh'.includes(c) ? .5 : 1;
const memo = new Map();
function dist(a, b) {
  if (a === b) return 0;
  const k = a < b ? a + ' ' + b : b + ' ' + a;
  let r = memo.get(k); if (r !== undefined) return r;
  const x = corta(a).toLowerCase(), y = corta(b).toLowerCase(), n = y.length, largo = a.endsWith('ː') !== b.endsWith('ː') ? .35 : 0;
  let p = [0]; for (let j = 0; j < n; j++) p.push(p[j] + quita(y[j]));
  for (const c of x) { const q = [p[0] + quita(c)]; for (let j = 0; j < n; j++) q.push(Math.min(p[j + 1] + quita(c), q[j] + quita(y[j]), p[j] + costo(c, y[j]))); p = q; }
  r = Math.min(1, (p[n] + largo) / Math.max(x.length, n)); memo.set(k, r); return r;
}
function distHabla(A, B) { let s = 0, n = 0; for (let i = 0; i < LEX.length; i++) if (A[i] && B[i]) { s += dist(A[i], B[i]); n++; } return s / n; }
const habla = i => LEX.map(l => l.reales[i]);

const NASALES = 'ãẽĩõũ';
// escritura legible para quien lee castellano
function escribe(w) {
  const larga = w.endsWith('ː'); w = corta(w);
  const l = w.toLowerCase(), E = { ʧ: 'ch', ʃ: 'sh', ʒ: 'zh', ʤ: 'dy', ʦ: 'ts', θ: 'z', ʎ: 'll', ɲ: 'ñ', ʝ: 'y', x: 'j', ɛ: 'e', ɔ: 'o', y: 'ü', ø: 'ö', ə: 'ë', ʁ: 'r' };
  const nuc = [...w].map((c, i) => V.includes(c) ? i : -1).filter(i => i >= 0), ton = [...w].findIndex(c => T.includes(c));
  const ult = l[l.length - 1], esperado = nuc.length < 2 ? ton : (V.includes(ult) || ult === 'n' || ult === 's') ? nuc[nuc.length - 2] : nuc[nuc.length - 1];
  const AG = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', ɛ: 'é', ɔ: 'ó' };
  let o = '';
  for (let i = 0; i < l.length; i++) {
    const c = l[i], s = l[i + 1] || '', a = l[i - 1] || '', frente = 'eɛiyøjẽĩ'.includes(s) && s;
    if (i === ton && larga && !NASALES.includes(c)) o += ((E[c] || c) + '\u0304').normalize('NFC'); // raya de vocal larga, como en los diccionarios de latin
    else if (i === ton && ton !== esperado && AG[c]) o += AG[c];
    else if (c === 'k') o += s === 'w' ? 'c' : frente ? 'qu' : 'c';
    else if (c === 'g') o += s === 'w' ? 'g' : frente ? 'gu' : 'g';
    else if (c === 'j') o += !a || (V.includes(a) && (!s || V.includes(s))) ? 'y' : 'i';
    else if (c === 'w') o += (!a || V.includes(a)) && V.includes(s) && s ? 'w' : (a === 'g' && 'eɛi'.includes(s) ? 'ü' : 'u');
    else o += E[c] || c;
  }
  return o;
}
const IPA = { ʧ: 'tʃ', ʤ: 'dʒ', ʦ: 'ts', g: 'ɡ' };
function ipa(w) { const larga = w.endsWith('ː'); w = corta(w); // acento antes de la silaba tonica, aproximado al arranque consonantico
  const t = [...w].findIndex(c => T.includes(c)); let k = t;
  while (k > 0 && 'jw'.includes(w[k - 1])) k--;
  if (k > 0 && C.includes(w[k - 1])) { k--; if (k > 0 && 'rl'.includes(w[k]) && 'ptkbdgf'.includes(w[k - 1])) k--; }
  return [...w.toLowerCase()].map((c, i) => (i === k && t !== -1 && w.length > 1 ? 'ˈ' : '') + (IPA[c] || c) + (larga && i === t ? 'ː' : '')).join('');
}
root.Motor = { REGLAS, POR_ID, LEX, REALES, aplica, dist, distHabla, habla, escribe, ipa, V, T };
})(typeof window === 'undefined' ? globalThis : window);
