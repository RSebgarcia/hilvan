// node prueba.js
require('./motor.js'); require('./texto.js'); const T = Texto, A = require('assert');
const c = (t, en = [], ig = []) => T.candidatos([].concat(t), en, ig), n = (...a) => c(...a).map(x => x.nombre + ':' + x.tipo).join(' ');
let r = c('Nélida Barros llegó a Punta Rezago. Cuando Nélida bajó, Tobías dijo que no. Entró Tobías al Faro. Nunca vio nada. Barros se rió.');
A.deepEqual(r.map(x => x.nombre).sort(), ['Faro', 'Nélida Barros', 'Punta Rezago', 'Tobías']);
A.deepEqual(r.find(x => x.nombre === 'Nélida Barros').otros.sort(), ['Barros', 'Nélida']);
A.equal(r.find(x => x.nombre === 'Punta Rezago').tipo, 'lugar');
A.equal(n('Entró. Miró. Salió. Entró otra vez. Entró de nuevo.'), '');
A.equal(n('—Hola —dijo Ema—. ¿Venís?\n—Sí. Ya voy.'), 'Ema:persona');
A.equal(n('Fuimos a Puerto de la Cruz en junio.'), 'Puerto de la Cruz:lugar');
A.equal(n('Vino Ema.', [], ['ema']), '');
A.equal(c('Vino Ema Ruiz.', [{ id: 'x', nombre: 'Ema' }])[0].de, 'x');
A.equal(c('Fue a Punta Negra.', [{ id: 'x', nombre: 'Punta Rezago' }])[0].de, null);
A.deepEqual(T.buscador([{ id: 1, nombre: 'Ana' }, { id: 2, nombre: 'Ana María' }])('Ana, Anabel y Ana María. Mariana').map(m => m.id), [1, 2]);
// marcas
const m = (a, b, i, f) => { const k = { i, f, frase: a.slice(i, f) }; T.corre([k], a, b); return k; };
A.equal(m('uno dos tres', 'cero uno dos tres', 4, 7).frase, 'dos');
A.equal(m('uno dos tres', 'uno doXs tres', 4, 7).frase, 'doXs');
A.equal(m('uno dos tres', 'uno dos tres y más', 4, 7).frase, 'dos');
let k = m('uno dos tres', 'uno  tres', 4, 7); A(k.rota); T.corre([k], 'uno  tres', 'uno dos tres'); A(!k.rota && k.i === 4);
// contradicciones
const g = [{ id: 't', nombre: 'Tobías', tipo: 'persona' }, { id: 'n', nombre: 'Nélida', tipo: 'persona' }];
let q = T.rasgos([{ id: 1, texto: 'Tobías tenía los ojos verdes. Nélida, los ojos negros.' }, { id: 2, texto: 'Tobías la miró. Los ojos eran negros.' }], g);
A.equal(q.length, 1); A.equal(q[0].ente, 't'); A.equal(q[0].b.e, 2);
A.equal(T.rasgos([{ id: 1, texto: 'Tobías, ojos grises. Tobías, ojos gris.' }], g).length, 0);
// partir
A.deepEqual(T.parte('Capítulo 1\nHola.\n\n***\n\nChau.\n# Final\nFin').map(e => e.titulo + '/' + e.texto), ['Capítulo 1/Hola.', '/Chau.', 'Final/Fin']);
A.deepEqual(T.parte('1\nUno.\nTenía 2\n2\nDos.\nIII\nTres.').map(e => e.titulo), ['1', '2', 'III']);
A.equal(T.parte('Contó:\n3\ny siguió.\n1\nFin').length, 1);
A.equal(T.parte('Parte de la culpa era suya.\nSiguió.').length, 1);
A.equal(T.huecos('fue [averiguar qué] y').length, 1); A.equal(T.palabras('—Sí —dijo 2 veces.'), 4);
for (const s of [1, 2, 3, 4]) { const h = T.habla(s); console.log(s, h.lugares.map(x => x.n).join(' '), '|', h.gente.map(x => x.n).join(' ')); }
(async () => { const w = T.aWord('Título & más', [{ titulo: 'Uno', texto: '—Hola <che>\n\nFue *muy raro*, dijo 2 * 3 * 4.\nFin' }, { titulo: '', texto: 'Dos' }]);
  const t = await T.deWord(w.buffer); console.log(JSON.stringify(t)); A(t.includes('—Hola <che>')); A(t.includes('Fue *muy raro*, dijo 2 * 3 * 4.')); A(new TextDecoder().decode(w).includes('<w:i/></w:rPr><w:t xml:space="preserve">muy raro</w:t>')); require('fs').writeFileSync(process.env.TEMP + '/hilvan.docx', w);
  const g = Array.from({ length: 300 }, (_, i) => `Escena. Llegó Nélida Barros a Punta Rezago con Tobías ${i}. `.repeat(60)); const t0 = Date.now(); T.candidatos(g, [], []); console.log('200 mil palabras', Date.now() - t0, 'ms'); console.log('todo bien'); })();
