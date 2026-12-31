// Las historias de ejemplo. El cuento está sin terminar a propósito.
window.EJEMPLOS = [{
  titulo: 'La tabla de mareas',
  escenas: [
    ['La marea de las cuatro', 'Marzo', `Nélida Barros llegó a Punta Rezago con la marea de las cuatro, que según la tabla era a las cuatro y diez.

—Acá la tabla no se equivoca —dijo Tobías, y ató la Medusa al muelle sin mirar el nudo—. Se equivoca el mar.

Tobías tenía los ojos verdes de la gente que vive mirando agua, y no le preguntó a qué venía. En Punta Rezago ya lo sabían todos: venía a ocupar la silla de Ovidio Lanza.

La oficina era un cuarto con una ventana, un mareógrafo y un cajón cerrado con llave. De la llave nadie le dijo nada. Nélida tampoco preguntó.`],
    ['El renglón de más', 'Esa noche', `Ovidio Lanza había calculado cuarenta años de mareas a mano. La letra era chica y pareja, sin una sola tachadura, como si el mar le hubiera dictado.

Nélida abrió la tabla del año siguiente para aprender el método. Enero estaba bien. Junio estaba bien. Entre el treinta de noviembre y el primero de diciembre había un renglón de más.

Treinta y uno de noviembre. Pleamar a las 03:12. Altura: [averiguar cuánto sube de verdad una marea grande].

Lo leyó tres veces. Pensó en un error, y le pareció una falta de respeto pensarlo.

Afuera sonó la campana del muelle. No había viento.`],
    ['El invierno de Ovidio', 'Doce años antes', `La noche que se llevó a Julia, el agua subió hasta donde no tenía que subir.

Ovidio había hecho la cuenta esa misma mañana. La hizo de nuevo a la luz de una vela, y otra vez cuando amaneció, y las tres veces le dio lo mismo: a esa hora, en ese muelle, el agua tenía que estar bajando.

Podía aceptar que el mar fuera injusto. Lo que no podía aceptar era que no hubiera avisado.

Como no encontró en el almanaque un día en el que eso pudiera haber pasado, hizo uno.`],
    ['Lo que sabe Tobías', 'Abril', `—La campana la toco yo —dijo Tobías—. Cada vez que la tabla acierta. Se lo prometí a Ovidio.

—¿Y si no acierta?

Tobías levantó la vista de la red. A esa hora los ojos eran negros.

—Todavía no me pasó.

Nélida miró la Medusa, que subía y bajaba contra las gomas del muelle con una paciencia de animal. Contó los meses que faltaban para noviembre. Después contó los días, y se dio cuenta de que había contado treinta y uno.`],
    ['Treinta de noviembre', 'Treinta de noviembre', `A las once de la noche todo Punta Rezago estaba en su casa con la luz prendida.

Nélida se sentó en la silla de Ovidio, que ya era un poco la suya, y puso el reloj sobre la mesa. Faltaba una hora para que fuera diciembre.

[acá tiene que decidir si se queda]`],
  ],
  crono: [2, 0, 1, 3, 4],
  entes: [
    { nombre: 'Nélida Barros', otros: ['Nélida'], tipo: 'persona', nota: 'Tiene cuarenta y uno. Dejó un puesto mejor en la capital y todavía no le contó a nadie por qué.' },
    { nombre: 'Ovidio Lanza', otros: ['Ovidio'], tipo: 'persona', nota: 'Padre de Julia. Nadie en el pueblo dice que está muerto: dicen que no volvió.' },
    { nombre: 'Tobías', otros: [], tipo: 'persona', nota: '' },
    { nombre: 'Punta Rezago', otros: [], tipo: 'lugar', nota: 'Un muelle, una oficina y treinta casas. Se llega solamente por agua, en la Medusa.' },
  ],
  hilos: [
    { de: [0, 'un cajón cerrado con llave'], nota: '¿Qué guardaba Ovidio?' },
    { de: [1, 'Treinta y uno de noviembre'], nota: '¿Llega ese día o no llega?' },
    { de: [1, 'sonó la campana del muelle'], a: [3, 'La campana la toco yo'] },
  ],
  datos: [[0, 0, 'venía a ocupar la silla de Ovidio Lanza'], [1, 2, 'Como no encontró en el almanaque un día en el que eso pudiera haber pasado, hizo uno.'], [2, 3, 'Se lo prometí a Ovidio.']],
}, {
  titulo: 'Cinco tazas',
  escenas: [
    ['Cinco tazas', 'Once de la noche', `Los cuatro llegan al Refugio Quillén con la nieve por las rodillas. La puerta está sin llave y la salamandra, prendida.

En la mesa hay cinco tazas servidas. Todavía humean.

En el libro de visitas, con fecha de hoy, están anotados sus cuatro nombres. La letra es de cada uno. Debajo hay un quinto renglón, mojado, que no se alcanza a leer.

Dejalos recorrer. No expliques nada. Si preguntan por las tazas, preguntales cuál elegirían.`, [['Si alguien toma de una taza', 1], ['Si revisan el altillo', 2]]],
    ['La taza que sobra', 'Once y media', `Es té con mucha azúcar, como lo tomaba alguien que conocen. Que cada uno diga quién. Van a nombrar a la misma persona, y ninguno se va a acordar de la cara.

Desde la cocina llega un chasquido. Es la radio, que no está enchufada.`, [['Si atienden la radio', 3], ['Si alguien sale a buscar señal', 4]]],
    ['El altillo', 'Once y media', `Hay cinco bolsas de dormir extendidas. Una está tibia.

Clavada en la viga, una foto: los cuatro en la puerta del refugio, riéndose, y en el medio un lugar vacío donde todos apoyan el brazo sobre los hombros de nadie.

*Atrás dice: volvemos a buscarte.* Es la letra de uno de los cuatro. Que decidan de quién.`, [['Si bajan con la foto', 3], ['Si alguien se queda solo arriba', 4]]],
    ['La radio de Ibarra', 'Medianoche', `La voz es de Ibarra, el guardaparque. Suena cansado, como si repitiera esto desde hace horas.

—Refugio Quillén, confirmen cuántos son. Me anotaron cinco a la subida.

Si dicen cuatro, Ibarra se queda callado. Después pregunta quién es, entonces, el que está hablando con él por el otro canal.`, [['Si dicen que son cinco', 5], ['Si dicen que son cuatro', 4]]],
    ['Las huellas', 'Una de la mañana', `Afuera hay huellas que salen del refugio y no vuelven. Son de cinco personas. A los cien metros son de cuatro.

Acá cada paso cuesta un tirón de la torre: por el frío, por la linterna, por no mirar para atrás.

Al final de las huellas hay alguien sentado de espaldas, con la campera que uno de ellos dio por perdida.`, [['Si le dicen por su nombre', 5], ['Si cae la torre', 6]]],
    ['Son cinco', 'Amanece', `No hace falta que se acuerden del nombre. Alcanza con que le hagan lugar.

A la mañana Ibarra los encuentra dormidos junto a la salamandra. Cuenta cinco, tilda la planilla y baja a buscar la camioneta.

Pregunta final para la mesa: ¿de qué se van a tener que hacer cargo ahora que volvió?`, 'fin'],
    ['Cuatro tazas', 'Amanece', `La puerta está sin llave y la salamandra, prendida. En la mesa hay cuatro tazas servidas.

Ibarra anota tres nombres a la bajada y siente que se olvida de algo.

[pensar qué se lleva a casa el que perdió, si alguien quiere jugar ese epílogo]`, 'fin'],
  ],
  crono: [0, 1, 2, 3, 4, 5, 6],
  entes: [
    { nombre: 'Los cuatro', otros: ['los cuatro'], tipo: 'grupo', nota: 'Los personajes de la mesa. Antes de empezar, cada uno contesta: ¿Por qué dijiste que sí a este viaje, si no querías venir? ¿Qué le debés a otro del grupo y todavía no le dijiste? ¿Qué escuchaste el invierno pasado que hiciste de cuenta que era viento?' },
    { nombre: 'Ibarra', otros: [], tipo: 'persona', nota: 'Guardaparque. Es buena gente y no miente nunca. Por eso da miedo.' },
    { nombre: 'Refugio Quillén', otros: ['Quillén'], tipo: 'lugar', nota: 'Una pieza abajo, un altillo, una radio. El camino se corta con la primera nevada. Huele a té con azúcar.' },
  ],
  hilos: [
    { de: [0, 'un quinto renglón, mojado, que no se alcanza a leer'], nota: 'El nombre lo ponen ellos.' },
    { de: [0, 'cinco tazas servidas'], a: [6, 'cuatro tazas servidas'] },
    { de: [2, 'Es la letra de uno de los cuatro'], nota: '¿Quién lo dejó acá?' },
  ],
  datos: [[1, 3, 'Me anotaron cinco a la subida.']],
}];
