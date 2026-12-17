# Encargo: animaciones, foto en las comidas guardadas y entrenador más rápido

Proyecto NutriAI (React + Vite + Capacitor, en `C:\Users\Diego\OneDrive\Documentos\Aplicaciones\NutriAI`). Lee antes `docs/informe-rediseno.md`, `docs/ESTADO.md` y `docs/inventario-funciones.md`. El rediseño (fases 0–5) está terminado en la rama `rediseno-ui`.

## Reglas que no se tocan

- Trabaja en una rama nueva cortada desde `rediseno-ui`: `rediseno-animaciones`. No toques `rediseno-ui` ni `main`. Sin push.
- **Todo funciona igual que ahora.** Ninguna clave `nai:*` cambia de nombre ni de significado. El formato de las copias de seguridad sigue siendo compatible hacia atrás y hacia delante: los campos nuevos son opcionales y una copia antigua sigue importando bien.
- Sin dependencias nuevas (nada de framer-motion, lottie, etc.). Solo CSS y React.
- Todo texto nuevo, en los 5 idiomas de `src/lib/i18n.jsx`.
- Usa los tokens de `src/styles/tokens.css` (`--ease`, `--dur-fast`, `--dur-base`, `--dur-slow`…). Si hacen falta tokens de movimiento nuevos, añádelos allí. Ningún valor suelto en los CSS de pantallas y componentes.
- No subas la versión (`VERSION_APP`), no toques `android/local.properties` ni `android/keystore.properties`, no compiles el APK. Eso lo hago yo después.
- Un commit por bloque (A, B, C), con mensaje en español. Los mensajes de commit terminan con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Bloque A. Animaciones en toda la app

Objetivo: que se sienta profesional y cuidada, no recargada. Movimiento corto, con propósito, coherente en todas las pantallas.

1. Define un pequeño vocabulario de movimiento (en tokens y en `src/styles/base.css` o un `motion.css`): aparición con fundido y ligero desplazamiento, entrada escalonada de listas, pulsación de botones y tarjetas, transición de pantalla, apertura y cierre de hojas y diálogos, cambio de pestaña en la barra inferior.
2. Aplícalo a **todas** las pantallas y componentes de `src/components/` (alta, Hoy, Analizar, Aclaración, Resultado, Historial, Recetas, Entrenador y chat, Avisos, Perfil, Copia de seguridad, Ajustes, Comidas frecuentes) y a los componentes base (`Button`, `Card`, `BottomSheet`, `ConfirmDialog`, `Toast`, `BottomNav`, `ProgressRing`, `MacroBar`, `Skeleton`, `ListRow`, `Switch`, `Chip`, `SegmentedControl`…). Ideas concretas que debe haber como mínimo:
   - Transición entre pantallas y entre pestañas.
   - Entrada escalonada de las listas (comidas de Hoy, historial, recetas, conversaciones, avisos).
   - Los anillos y barras de macros se llenan animados al aparecer y al cambiar el valor (con números que cuentan hasta su valor).
   - Al guardar una comida, la comida nueva aparece en Hoy con un destello o entrada destacada, y el anillo de calorías se actualiza con animación.
   - Los mensajes del chat entran con suavidad; el indicador de «escribiendo» es animado.
   - Estados vacíos, carga (`Skeleton` con brillo) y errores con entrada suave.
   - Interruptores, chips y selectores con transición de estado.
3. **Rendimiento en el WebView de Android**: anima solo `transform` y `opacity` (nunca `width`, `height`, `top`, `left`, `box-shadow` grande ni `filter` pesado). Sin `will-change` permanente. Nada de animaciones infinitas fuera de las de carga. La app debe ir fluida en un móvil de gama media.
4. **Accesibilidad**: respeta `prefers-reduced-motion` (los tokens de duración ya valen 0 en ese caso; comprueba que ninguna animación se quede fuera de ese mecanismo, incluidas las de `@keyframes` y los contadores de números en JS). El foco, el orden de lectura y los `aria-live` no cambian por culpa del movimiento. Una animación nunca retrasa que un botón sea pulsable.
5. Nada de animación decorativa que bloquee: ningún paso debe obligar al usuario a esperar a que termine.

## Bloque B. Al guardar una comida, que salga la foto que se hizo

Hoy la foto solo existe mientras se ve el Resultado (`datosImagen` en `PantallaResultado.jsx`); `guardarComida` en `src/App.jsx` guarda la comida sin ella, así que en Hoy, el Historial y el detalle sale el icono vacío de `FoodImage`.

1. Al guardar una comida analizada con foto, guarda también una **miniatura** dentro de la propia comida (campo opcional, por ejemplo `foto`): JPEG reescalado (lado mayor unos 320–480 px, calidad ~0,7), como data URL, pensada para pesar pocas decenas de KB. Genera la miniatura con un canvas, reutilizando o ampliando `src/lib/image.js`. No guardes la imagen de 1024 px.
2. Muéstrala con `FoodImage` en: la fila de la comida en Hoy (`ComidaFila.jsx`), el detalle (`DetalleComida.jsx`), el Historial y cualquier otro sitio donde se liste una comida guardada. Las comidas sin foto (texto, comida fija, receta, las antiguas) siguen mostrando el hueco con icono como ahora. Si hay foto y la comida se re-guarda o se edita, la foto se conserva.
3. Piensa en el almacenamiento (`src/lib/storage.js`, `limpiarComidasAntiguas`): las comidas viven en `localStorage`/`electron-store`, con límite. Mide el peso real, evita que el guardado falle por cuota (si falla al guardar la foto, la comida se guarda igualmente sin ella) y comprueba que la copia de seguridad (`src/lib/backup.js`) exporta e importa el campo nuevo, y que una copia antigua sin él sigue importando.
4. Deshacer un borrado (comida o reinicio del día) debe reponer la comida con su foto.
5. Que se note el momento: al guardar, la miniatura se anima hasta su sitio en Hoy (coherente con el bloque A).
6. No cambies cómo se envía la imagen a la IA ni la compresión de 1024 px que ya existe.

## Bloque C. El entrenador personal tarda mucho en prepararse

Pantalla: `src/components/screens/PantallaPreparando.jsx`, función `prepararEntrenador` en `src/lib/coach.js`, llamada `chatCoach` en `src/lib/gemini-client.js` (hay una copia equivalente en `electron/`; mantén ambas en sintonía si tocas la lógica).

Primero **mide dónde se va el tiempo** (llamada a la IA, reintentos y cambio de modelo por saturación, rotación de claves, `maxOutputTokens: 8192`, el pensamiento por defecto de Gemini 3.x, el tamaño del contexto) usando `scripts/probar-modelos.mjs` o un script propio con la clave de `.env` (nunca imprimas la clave). Después reduce la espera sin cambiar el resultado para el usuario. Direcciones a evaluar, en este orden:

1. Bajar el coste de la llamada: salida más corta, nivel de razonamiento bajo si el modelo lo admite con salida estructurada (recuerda la nota del código: Gemini 3.x rechaza `thinkingBudget: 0` con `responseSchema`; mira si `thinkingLevel` bajo sí funciona y con qué modelos), `maxOutputTokens` ajustado, instrucción más corta.
2. Que el usuario **no tenga que esperar**: el botón «Continuar» debe poder pulsarse al momento y la preparación terminar en segundo plano (el saludo y la memoria inicial se guardan cuando llegue la respuesta, sin duplicarse si el usuario entra antes al Entrenador). Si la IA falla o tarda, el comportamiento sigue siendo el de hoy: se puede continuar y la ficha se construye con el uso.
3. Un tiempo máximo razonable para la llamada, con el reintento o el cambio de modelo que ya existe, y un estado visible y honesto mientras tanto (usa las animaciones del bloque A, con un progreso por pasos si ayuda).
4. Comprueba si el mismo cuello de botella afecta al primer mensaje del chat y al resumen diario, y arréglalo allí también si es el mismo motivo y es seguro.

Anota en el informe los tiempos de antes y de después.

## Cómo comprobar

- `npx vite build` pasa.
- Repite los recorridos automáticos y las capturas (`docs/ESTADO.md`: `npx vite --port 5175` y `node scripts/capturas.mjs http://localhost:5175/ docs/despues`). Mira `scripts/` para los recorridos existentes y actualízalos si cambian los pasos (por ejemplo, ya no se espera a la preparación). Añade una captura o un recorrido que compruebe que una comida con foto la muestra tras guardar y tras recargar la página.
- Prueba la miniatura con una foto grande real y mide el peso guardado. Prueba la cuota llena de almacenamiento.
- Auditoría de movimiento con `prefers-reduced-motion: reduce` activado: nada se mueve y todo sigue siendo usable.
- Mantén lo ya cumplido: 360×640 en los 5 idiomas con letra al 130 % sin desbordes, zonas táctiles de 48 px o más, contraste AA, sin `window.confirm`, sin colores ni tamaños sueltos.

## Entrega

Escribe `docs/informe-fase6.md` con: qué has hecho en cada bloque, tiempos del entrenador antes y después, peso medio de la miniatura, qué has comprobado y qué no (lo que solo se puede verificar en el móvil), y cualquier decisión que dejes en mis manos. Deja el árbol de trabajo limpio y dime el nombre de la rama y los commits.
