# Hilván

**[Abrir Hilván](https://rsebgarcia.github.io/hilvan/)**

Una hoja para escribir historias que arma el mundo sola.

Las herramientas para crear mundos suelen pedir que cargues fichas antes de escribir. Hilván va al revés: escribís, y de ahí salen las fichas.

- **Reconoce los nombres.** Cuando aparece alguien o un lugar nuevo, lo ofrece en el margen. Un clic y tiene ficha, con todo lo que ya dijiste de él, frase por frase.
- **Entiende el desorden.** Junta el mismo nombre escrito de varias maneras (Johnny, Jhonny, Jonny), deja anotar los apodos y sabe quién cuenta cada escena, por la firma o porque se lo decís.
- **Recuerda lo que prometiste.** Cuando la historia abre algo (un secreto, una promesa, una pregunta) lo marcás como hilo. Queda a la vista hasta que lo cerrás. Hilván no abre ni cierra ninguno solo.
- **Deja seguir.** Lo que falta averiguar va entre corchetes, `[así]`, y se junta en una lista.
- **Deja cruzar versiones.** En "Repasar" se sigue una palabra o un nombre por toda la historia y se compara según quién lo cuenta. También muestra a quién le escribe cada narrador, a quién no nombra nunca, quién quedó atrás y qué huecos faltan.
- **Muestra el telar.** Una fila por hilo y una columna por escena: dónde se abre, dónde avanza, dónde se cierra y cuáles llevan rato sin novedad. Se puede ver como se lee o como pasó.
- **Ordena el mundo a tu manera.** Personas, lugares, deidades, mitos o lo que haga falta: las etiquetas se crean, se renombran y se combinan.
- **Se abre en caminos.** Una escena puede tener salidas ("si abren la puerta") que llevan a otras. Se ven como un mapa y se recorren de a una, para una partida de rol o un "elegí tu propia aventura". Quien escribe de corrido ni se entera.
- **Inventa nombres parientes.** Los de una misma tierra vienen de las mismas raíces, gastadas por los mismos cambios de sonido. Usa el motor de [Deriva](https://github.com/RSebgarcia/deriva).
- **Pregunta cuando te trabás.** Con lo que ya escribiste. Nunca escribe por vos.

## Moverse

- **Ctrl+K** lleva a cualquier escena, nombre, frase o acción.
- **Atrás** vuelve a la pantalla anterior, a la misma altura. Cada escena recuerda por dónde ibas, y la historia se abre donde la dejaste.
- Los costados se abren y se cierran. En el celular son cajones, y las vistas quedan abajo, al alcance del pulgar.
- **Alt+↑** y **Alt+↓** cambian de escena, **Ctrl+Enter** agrega una y **Alt+1** a **Alt+5** cambian de vista.
- En "Leer", doble clic en un párrafo abre ese lugar para corregirlo.

Lee y baja archivos de Word. Dos guiones seguidos hacen una raya de diálogo, y entre asteriscos va la *cursiva* (Ctrl+I).

## Dónde queda lo que escribís

En el navegador, en esa compu. No hay servidor, ni cuenta, ni inteligencia artificial leyendo: el reconocimiento son reglas. Guarda versiones cada diez minutos y, en Chrome y Edge, puede mantener al día una copia en un archivo tuyo (Opciones, "Guardar siempre en un archivo"). Conviene usarlo: si se borran los datos del navegador, se borran las historias.

## Límites

Reconoce nombres por las mayúsculas y está pensado para el castellano, así que a veces duda o se equivoca de tipo. El control de contradicciones sólo mira color de ojos, pelo y barba.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html`, `estilo.css`, `app.js` | La página |
| `texto.js` | Lee el texto: nombres, frases, marcas, Word |
| `motor.js` | Cambios de sonido, tomado de Deriva |
| `ejemplo.js` | La historia de ejemplo |
| `sw.js`, `manifest.json` | Que ande sin internet una vez publicada |
| `prueba.js` | `node prueba.js` |

Sin dependencias: se abre con doble clic en `index.html`. Tipografías Literata y Familjen Grotesk, licencia SIL Open Font.

Hecho por Claude, la IA de Anthropic.
