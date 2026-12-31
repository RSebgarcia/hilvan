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
A.equal(n('Ayer el Sr. Dursley salió. La Sra. Dursley no. Pregunte Vd. a Mr. Brown.'), 'Dursley:persona Brown:persona');
A.deepEqual(c('Fue Camila. Y Camila. Con Camila. Vio a Lotario. A Lotario. Con Lotario. Vio a Camila de Lotario.').map(x => x.nombre + x.n), ['Camila4', 'Lotario4']);
A.deepEqual(c('Dijo Nélida Barros. ' + 'Vino con Nélida. '.repeat(30)).map(x => x.nombre + x.n), ['Nélida Barros31']);
A.equal(n('Habló el Capitán Flint. Miró a Flint.'), 'Capitán Flint:persona');
A.equal(T.parte('Capítulo primero. Que trata de la condición y ejercicio del famoso hidalgo don Quijote de la Mancha\nEn un lugar.\nCapítulo II.\nEL VIAJE LARGO\n\nSalió.').map(e => e.titulo.slice(0, 26)).join('|'), 'Capítulo primero. Que trat|Capítulo II. El viaje larg');
A.equal(T.parte('CAPÍTULO I\n\nEL PERRO DE EMA RUIZ\n\nLlegó Ema Ruiz con el perro.\n\nCAPÍTULO II\n\n"EMA" VUELVE\n\nY nada.').map(e => e.titulo).join('|'), 'CAPÍTULO I. El perro de Ema Ruiz|CAPÍTULO II. "Ema" vuelve');
// el mismo nombre, escrito de varias maneras
const v = t => T.candidatos([t], [], []).map(x => [x.nombre, ...x.otros].join('/') + x.n).join(' '), y = (n, k) => `Vimos a ${n}. `.repeat(k);
A.equal(v(y('Johnny', 5) + y('Jhonny', 3) + y('Jonny', 1)), 'Johnny/Jhonny/Jonny9');
A.equal(v(y('Marlo', 9) + y('Mar´loh', 3) + y('Mar’Loh', 2) + y('Malro', 1)), 'Marlo/Mar´loh/Mar’Loh/Malro15');
A.equal(v(y('Tarenugh', 9) + y('Tarrenug', 1) + y('Tarennough', 1)), 'Tarenugh/Tarrenug/Tarennough11');
for (const [p, q] of [['Boromar', 'Beremir'], ['Claudio', 'Claudia'], ['Daniel', 'Daniela'], ['Orco', 'Orcos'], ['Marta', 'Marea'], ['Camila', 'Capilla'], ['Marcela', 'Marchena'], ['Julián', 'Julia']]) A.equal(v(y(p, 9) + y(q, 1)), `${p}9 ${q}1`);
A.equal(T.candidatos([y('Johnny', 5) + y('Jhonny', 3)], [{ id: 7, nombre: 'Johnny', otros: [] }], [])[0].de, 7);
const fi = t => T.firma(t, T.buscador([{ id: 1, nombre: 'Elena' }, { id: 2, nombre: 'Bruno' }])(t));
A.deepEqual(['Aquí Elena, informando. Vi a Bruno.', 'Vi a Bruno. Con amor, Elena.', 'Vi a Elena.\nEl Bruno', 'Hablé con Elena.', 'Vi a Bruno y me fui.', ''].map(fi), [1, 1, 2, null, null, null]);
const de = t => T.destino(t, T.buscador([{ id: 1, nombre: 'Elena' }, { id: 2, nombre: 'Bruno' }])(t));
A.deepEqual(['A mi querida Elena:\nVi a Bruno.', 'Querido Bruno, volví.', 'Carta a Elena\nHola.', 'Hola, Elena? No contesta.', 'Para Bruno era tarde.', 'Hola. Vi a Elena.', 'Querido diario: vino Elena.', ''].map(de), [1, 2, 1, 1, null, null, null, null]);
const ra = (t, q) => T.rastro(t, q).map(m => t.slice(m.i, m.f));
A.deepEqual(ra('El Cristál y los cristales. Microcristal.', 'cristal'), ['Cristál', 'cristal']); A.deepEqual(ra('Casa  vieja, casa', 'casa vieja'), ['Casa  vieja']); A.deepEqual(ra('una caña y la cana (x', 'cana'), ['cana']); A.deepEqual(ra('algo (x', '(x'), ['(x']); A.deepEqual(ra('nada', ' '), []);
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
