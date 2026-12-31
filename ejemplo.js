// La historia de ejemplo. Está sin terminar a propósito.
window.EJEMPLO = {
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
};
