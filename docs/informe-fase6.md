# Informe de la fase 6 · animaciones, foto de la comida, entrenador y análisis más rápidos

Rama `rediseno-animaciones`, cortada desde `rediseno-ui`. Sin push. Versión
(`VERSION_APP`) sin tocar, sin compilar el APK, sin tocar `android/local.properties`
ni `android/keystore.properties`. Ninguna clave `nai:*` cambia de nombre ni de
significado; sin dependencias nuevas.

| Bloque | Commit |
|---|---|
| A · Animaciones en toda la app | `396e207` |
| B · La foto de la comida se guarda y se ve | `b452dcd` |
| C · El entrenador ya no hace esperar | `339279c` |
| D · Análisis de comida más rápido y cancelable | (ver `git log`) |

---

## A · Animaciones

- **Vocabulario de movimiento** en `src/styles/tokens.css`: curvas (`--ease-out`,
  `--ease-in`, `--ease-emph`), duraciones (`--dur-enter` 320 ms, `--dur-exit`
  160 ms, `--dur-count` 700 ms, `--dur-fly` 560 ms, `--dur-highlight`,
  `--dur-spin`, `--dur-shimmer`, `--dur-typing`), escalonado (`--stagger` 40 ms),
  desplazamientos (`--shift-sm/md/lg`) y escalas (`--scale-press`,
  `--scale-press-sm`, `--scale-pop`, `--scale-in`). Con «reducir movimiento»
  todo vale 0 y `base.css` además anula animaciones, transiciones y retrasos.
- Clases globales en `src/styles/motion.css` (`.nai-pantalla`, `.nai-entra`,
  `.nai-entra-escala`, `.nai-escalonada`, `.nai-destacada`, `.nai-foto-vuelo`)
  y utilidades JS en `src/lib/motion.js` (`useContador`, `usePresencia`,
  `volarFoto`, `duracion`, `reducirMovimiento`) más el componente `Contador`.
- Cambio de pantalla con fundido (solo opacidad: un `transform` en el contenedor
  rompería la barra de acción fija). Contenido que entra con desplazamiento
  corto y listas escalonadas en todas las pantallas.
- Componentes: pulsación con escala en botones, tarjetas, chips y opciones;
  interruptor con rebote; control segmentado con indicador que se desliza;
  barra inferior con píldora y badge que aparece; esqueleto con brillo por
  `transform`; hojas, diálogos y avisos con salida animada (antes desaparecían
  de golpe); anillo, barras de macros y cifras de kcal que cuentan desde el
  valor anterior; barra de reparto que crece por segmentos; fotos que aparecen
  al cargar; chat con «escribiendo…» de tres puntos y burbujas que entran.
- Al guardar una comida, Hoy cuenta desde las cifras de antes y la fila nueva
  se resalta.
- Solo se anima `transform` y `opacity`. **Excepción**: el anillo de progreso
  cambia `stroke-dashoffset` (dibujado desde JS con `requestAnimationFrame`, no
  con transición CSS); y se mantienen las transiciones de color que ya había.

## B · Foto de la comida

- Al guardar desde el Resultado una comida analizada con foto, se guarda dentro
  de la comida un campo **opcional** `foto`: miniatura JPEG como data URL, 360 px
  de lado mayor y calidad 0,7 (`crearMiniatura` en `src/lib/image.js`), hecha a
  partir de la imagen de 1024 px que ya se tenía. Se prepara al abrir el
  Resultado, así «Guardar» no espera.
- Se ve en la fila de la comida (Hoy e Historial) y en el detalle; las comidas
  sin foto siguen con su icono. Valorar la saciedad, deshacer un borrado o
  deshacer el reinicio del día la conservan. Al guardar, la foto «vuela» del
  Resultado a su fila en Hoy (nada con reducir movimiento).
- **Peso de la miniatura**, medido pasando 19 fotos reales (fondos de
  fotografía de Windows, 0,5–1,6 MB, 1920–3840 px) por el mismo camino que la
  app: **media ≈ 7,6 KB** (10,1 K caracteres en base64), máximo ≈ 14 KB. Con
  una foto sintética de 4000×3000 con ruido (5,5 MB): 5,8 KB.
- Almacenamiento: `ss` ahora dice si pudo guardar; `guardarComidas` reintenta
  sin la foto nueva si no cabe (la comida se guarda igual, sin foto) y solo se
  conservan las **120 miniaturas más recientes** (≈ 1,2 M caracteres como
  mucho, de los ~5 M que da el WebView); a las comidas más antiguas se les quita
  la foto, no la comida.
- Copias de seguridad: el campo viaja con las comidas; si al importar no cabe,
  se importan sin fotos; una copia antigua sin el campo importa igual.

## C · Entrenador

**Dónde se iba el tiempo** (`scripts/medir-entrenador.mjs`, clave de `.env`,
preparación inicial, 3 repeticiones por modelo y configuración):

| Modelo | Configuración | Tiempos (s) | Razonamiento (tokens) |
|---|---|---|---|
| gemini-3.8-flash | como antes (sin thinkingConfig) | 83,1 · 503 · 503 | 534 |
| gemini-3.8-flash | thinkingLevel LOW | sin respuesta a los 300 · 177,7 · 190,7 | 0 |
| gemini-3.8-flash | thinkingLevel MINIMAL | 400: no admitido | — |
| gemini-3.8-flash | thinkingBudget 0 | 111,1 | 0 |
| gemini-4-hydrogen | como antes | 503 · sin respuesta a los 300 · 4,4 | 815 |
| gemini-4-hydrogen | thinkingLevel LOW | 2,0 · 4,0 · 2,4 | 0–287 |
| gemini-4-hydrogen | thinkingLevel MINIMAL | 400: no admitido | — |
| gemini-3.6-flash | como antes | 22,6 · 23,4 · 30,8 | 323–594 |
| gemini-3.6-flash | thinkingLevel LOW | 86,3 · 12,0 · 10,8 | 0 |

Conclusión: el razonamiento cuesta unos segundos, pero lo que hacía esperar
minutos es **la cola de Google cuando un modelo va cargado** (de 20 a 190 s,
503 frecuentes, y peticiones que no contestan nunca). Antes no había límite de
tiempo. Las respuestas con LOW son igual de largas y del mismo tono.

**Qué se ha hecho**

- La preparación **ya no bloquea el alta**: `prepararEntrenadorEnSegundoPlano`
  arranca al llegar a «Preparando» y sigue en segundo plano. «Continuar» se
  puede pulsar desde el principio. Pasos visibles (perfil leído → ficha con la
  IA → saludo), aviso honesto si tarda más de 12 s. Una sola preparación en
  curso: el saludo y las notas no se duplican. El saludo se guarda en el
  Entrenador cuando llega (con punto de no leído), y la lista del Entrenador
  dice «Tu entrenador está preparando su saludo…» mientras tanto.
- **Relevo de modelo** (`conCarrera` en `src/lib/gemini-client.js`): si el
  modelo elegido no ha contestado en 15 s, se lanza la misma petición con el
  siguiente modelo **sin cortar la primera**; gana la primera que llega y la otra
  se cancela. El 503 sigue cambiando de modelo al momento, como antes, y la
  rotación de claves no cambia. **Límite total** de 75 s con un mensaje claro en
  vez de esperar sin fin.
- `thinkingLevel: LOW` en todas las llamadas del entrenador (chat, primer
  mensaje, resumen diario, preparación). Si un modelo lo rechaza con salida
  estructurada, se repite sin él y se recuerda para ese modelo.
- El primer mensaje del chat y el resumen diario tenían la misma causa: usan la
  misma llamada (`chatCoach`), así que ganan lo mismo.

**Tiempos después**: ver la tabla «Punta a punta» más abajo.

## D · Análisis de comida

Medido el 17-12 con `scripts/medir-analisis.mjs` (texto, misma petición que la app):

| Modelo | Como antes | Razonamiento LOW |
|---|---|---|
| gemini-4-hydrogen | 12,4 s (1902 tokens de razonamiento) | **5,6 s** (479) |
| gemini-3.8-flash | sin respuesta en 60 s (saturado) | 503 / sin respuesta |
| gemini-3.6-flash | 503 y 429 (cuota) | 503 / 429 |

Conclusión: el razonamiento bajo recorta el tiempo a la mitad, pero el cuello de botella real es la
saturación de Google (503 y esperas sin respuesta). Cambios: razonamiento bajo en el análisis, relevo
a otro modelo a los 6 s (antes 20 s), límite total de 60 s (antes 90 s) y respuesta más concisa.
No se pudo comparar con fotos reales (solo un plato dibujado) porque los modelos fallaban.

---

## Comprobaciones hechas

- `npx vite build` pasa tras cada bloque.
- `node scripts/capturas.mjs http://localhost:5175/ docs/despues`: 50 capturas.
  Los pasos 09/10 (Preparando) siguen valiendo: la 09 muestra ya «Continuar»
  activo y los pasos; la 22 muestra el análisis con pasos y «Cancelar análisis».
- `node scripts/comprobar-fase6.mjs` (nuevo, Chrome sin interfaz y una IA
  simulada; capturas 70–77 en `docs/despues`): 45/45 comprobaciones.
  1. Reducir movimiento: 0 animaciones en Hoy, Historial, hoja de detalle y
     Entrenador; el anillo sale ya con su cifra; la hoja se cierra al momento.
     Con movimiento, ninguna animación pasa de 1,5 s y los botones se pueden
     pulsar mientras entran.
  2. Foto: miniatura guardada (360×270), visible en Hoy, tras recargar, en el
     detalle y en el Historial; se conserva al valorar la saciedad y al deshacer
     un borrado o el reinicio del día; peso con 19 fotos reales.
  3. Almacenamiento lleno: la comida se guarda sin foto y Hoy la muestra.
  4. Copias: exportan e importan la foto; una copia antigua importa igual.
  5. Entrenador: la preparación vuelve al momento, el saludo llega después y se
     guarda una sola vez aunque se pida dos veces.
  6. Tiempos: relevo cuando el modelo no contesta, cambio inmediato con 503,
     error claro al llegar al límite, cancelar corta la petición, LOW en el
     entrenador y repetición sin LOW si el modelo no lo admite. Interfaz del
     análisis: pasos reales, segundos, Cancelar vuelve al formulario con la foto
     y sin error.
  7. Análisis a 360×640 con la letra al 130 % en es, en, fr, it y pt: pasos y
     botón caben sin desbordar; botón de 64 px de alto (≥ 48).
- Textos nuevos en los 5 idiomas; sin `window.confirm`; colores y medidas con
  tokens (los 64 px del icono de texto y los 96/40 px de Preparando ya
  estaban).

## Lo que queda por probar en el móvil

- Fluidez real de las animaciones en un Android de gama media (sobre todo el
  vuelo de la foto y las listas largas del Historial) y con «Quitar
  animaciones» activado en Android.
- La foto con la cámara de verdad y el peso real de la memoria tras semanas de
  uso (120 miniaturas ≈ 1 MB).
- El alta completa con la red del móvil: pulsar Continuar al momento y ver que
  el saludo aparece luego en el Entrenador.
- Cancelar un análisis con mala cobertura y volver a analizar.

## Decisiones para ti

- **120 miniaturas** como máximo (las comidas más antiguas pierden la foto, no
  la comida). Se puede subir o bajar con `MAX_FOTOS` en `src/lib/storage.js`.
- **Relevo de modelo**: cuando un modelo tarda, se hacen dos peticiones a la
  vez. Con la capa gratuita de Gemini la cuota es **por modelo y por día**
  (lo vimos al medir: `GenerateRequestsPerDayPerProjectPerModel-FreeTier`), así
  que el relevo gasta algo de la cuota del otro modelo, solo en las llamadas
  lentas. Los tiempos de relevo y límite están en `TIEMPOS`
  (`src/lib/gemini-client.js`).
- Las claves antiguas `preparando.sub` y `preparando.espera` ya no se usan; se
  han dejado por si se quiere volver atrás.
- Escritorio (Electron): solo se le ha puesto el límite de tiempo (no tiene
  varios modelos ni rotación); cancelar allí descarta la respuesta cuando llega.
