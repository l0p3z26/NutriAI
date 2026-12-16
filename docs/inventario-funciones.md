# Inventario de funciones de NutriAI (antes del rediseño)

Escrito en la fase 0 sobre el código de la versión **1.5.2** (rama `main`, commit `f11e80a`). Es la referencia para comprobar, al final de cada fase, que todo sigue haciendo lo mismo.

Cómo leerlo: cada pantalla lista sus acciones con **qué hace**, **qué guarda** (claves `nai:*` de `src/lib/storage.js`), **adónde lleva** y **qué hace el atrás de Android**. Al final hay un apartado de fallos y rarezas que vi al leer el código.

Convenciones:

- **Web/APK**: no existe `window.nutriai`. Cada usuario pone su clave de Gemini. Es la versión Android (Capacitor) y la web.
- **Escritorio**: Electron, con `window.nutriai`. La clave va incrustada, no hay pantalla de conexión y el almacenamiento va por IPC a `electron-store`.
- **Android**: Capacitor nativo en Android (atrás, notificaciones, icono, optimización).
- "Atrás" = botón o gesto atrás de Android (`backButton` de `@capacitor/app`). En web y escritorio no existe.

---

## 0. Comportamiento global (`App.jsx`)

### 0.1 Arranque

1. Pantalla `cargando` (spinner + "Cargando NutriAI...").
2. `migrarModeloAuto()`: si `nai:modelo_migr` < 2, la pone a 2 y, si `nai:modelo` es `gemini-3.6-flash`, `gemini-3.5-flash` o `gemini-2.5-flash`, la deja vacía (= automático).
3. Lee `nai:perfil` y `nai:objetivos`.
4. `limpiarComidasAntiguas()`: borra de `nai:comidas` las de hace más de 90 días (solo escribe si hubo cambios). Las comidas en memoria son las de hoy (`createdAt` con la misma `toDateString()`).
5. Web/APK: comprueba si hay alguna clave usable (`nai:apikeys`, migrando `nai:apikey` antigua si hace falta). Escritorio: siempre hay clave.
6. Con perfil y objetivos:
   - Si hay `birthDate` y la edad calculada cambió: actualiza `age`, recalcula objetivos y guarda `nai:perfil` y `nai:objetivos`. Siempre reprograma la notificación de cumpleaños (Android).
   - Va a `dashboard` si hay clave, o a `conexion` (modo onboarding) si no.
7. Sin perfil: va a `bienvenida`.
8. `revisarCoachNotif`: consume los avisos nativos del entrenador. Si hay resumen pendiente, pone `nai:coach_unread = true`, `nai:resumen_pendiente = true` y enciende el punto rojo. Si se abrió tocando el botón "Ver resumen" de la notificación y hay perfil, va a `notificaciones`.
9. Con perfil: `autoAnadirFrecuentes()` añade las comidas frecuentes que tocan hoy (ver §13) a `nai:comidas` y al estado.

### 0.2 Otros efectos globales

- **Aviso de actualización** (solo Android): al arrancar consulta `version.json` de GitHub (HTTP nativo). Si el `build` remoto es mayor que el instalado, muestra una banda fija arriba con título, versión, mensaje, botón "Actualizar" (abre la URL con `window.open(url, "_system")`) y una ✕ que la oculta hasta el siguiente arranque (no se guarda). No aparece en `cargando`.
- **Punto rojo del entrenador**: cada vez que se entra en `dashboard` se relee `nai:coach_unread`. Entrar en `dashboard` también apaga `enOnboarding`.
- **Clave inválida** (web/APK): si `gemini-client.js` se queda sin claves (evento `nutriai:clave-invalida`), la app marca que no hay clave y abre `conexion` en modo onboarding.
- **Al volver a primer plano** (Android, `appStateChange` activo): reprograma recordatorios y resumen del entrenador (sin pedir permiso), revisa avisos del entrenador (igual que al arrancar, incluida la apertura de `notificaciones`), relee el punto rojo y, con perfil, añade comidas frecuentes.
- **Permiso de notificaciones** (Android): al montar la app, si el permiso no está concedido lo pide. Si se concede, programa recordatorios y resumen; si no, cancela los recordatorios.
- **Menú lateral**: componente siempre montado; se abre desde la hamburguesa de Hoy.
- **Contenedor**: columna de 430 px de ancho máximo, centrada, fondo `#06080F`.

### 0.3 Barra inferior

Visible cuando hay perfil y la pantalla **no** es ninguna de: `bienvenida`, `perfil`, `profile_edit`, `cargando`, `clarificacion`, `conexion`, `optimizacion`, `cuenta`, `ajustes`, `chat`, `notificaciones`, `comidasfijas`, `preparando`.

Es decir, se ve en `dashboard`, `analyze`, `crear`, `summary` y `resultado`.

| Pestaña | Icono | Destino | Notas |
|---|---|---|---|
| Inicio | Home | `dashboard` | |
| Analizar | Camera | `analyze` | Al pulsarla borra `analisis`, `datosImagen` y `tipoComida` de App. |
| Crear | ChefHat | `crear` | |
| Registro | List | `summary` | |
| Perfil | User | `cuenta` | Activa también en `profile_edit`, aunque ahí la barra no se ve. |

La pestaña activa va en color acento con una rayita arriba. Pulsar la pestaña actual vuelve a montar la misma pantalla (no la reinicia salvo que cambie de pantalla).

### 0.4 Mapa del botón atrás de Android

Primero se pregunta a los interceptores registrados con `useAtras`, del último al primero; si alguno devuelve `true`, se para ahí. Si no:

| Pantalla | Atrás lleva a |
|---|---|
| `dashboard`, `bienvenida`, `cargando` | Sale de la app (`exitApp`) |
| `analyze`, `crear`, `summary`, `cuenta`, `ajustes`, `chat`, `notificaciones`, `comidasfijas` | `dashboard` |
| `clarificacion` | `analyze` (formulario vacío) |
| `resultado` | `origenResultado` (siempre `analyze`; formulario vacío) |
| `optimizacion` | `dashboard` |
| `perfil`, `profile_edit` | En onboarding → `bienvenida`; si hay perfil → `cuenta`; si no → `bienvenida`. **No** retrocede de paso. |
| `conexion` | Desde Ajustes → `ajustes`; en onboarding → `perfil`; con perfil → `dashboard`; sin perfil → `bienvenida` |
| `preparando` | Nada (no está en el mapa) |

Interceptores (`useAtras`):

| Dónde | Comportamiento |
|---|---|
| Menú lateral | Si está abierto, lo cierra. Siempre montado, así que se consulta en todas las pantallas. |
| Crear | `detalle` → `opciones`; `opciones` → `form`; en `form` deja el atrás global. |
| Ajustes | Sub-vista (`idioma`, `historial`, `notificaciones`) → `menu`; en `menu` deja el atrás global. |
| Chat | Con conversación abierta → lista; en la lista llama a `onVolver` (→ `dashboard`). Siempre lo maneja. |
| Notificaciones | Llama a `onVolver` (→ `dashboard`). |
| Comidas frecuentes | Con editor abierto lo cierra (y limpia el análisis IA); si no, `onVolver` (→ `dashboard`). |

### 0.5 Flujo de alta (onboarding)

`bienvenida` → (Empezar: `enOnboarding = true`) → `perfil` (4 pasos) → al guardar:

- Web/APK sin clave → `conexion` → al validar → `preparando` → Continuar → `optimizacion` (Android) o `dashboard`.
- Web/APK con clave → `preparando` → igual.
- Escritorio → `optimizacion` si es Android (nunca en escritorio) o `dashboard`.

`optimizacion` → `dashboard` (con "Continuar" o "Activar más tarde").

---

## 1. Cargando

- Spinner + texto `app.cargando`. También es el `fallback` de `Suspense` mientras se descarga una pantalla diferida.
- Atrás: sale de la app.

## 2. Bienvenida (`PantallaBienvenida`)

- **Selector de idioma** (arriba a la derecha): botón con globo + nombre del idioma + flecha. Abre un menú con los 5 idiomas; elegir uno cambia el idioma en vivo, guarda `nai:idioma` y cierra el menú. Volver a pulsar el botón lo cierra. No se cierra tocando fuera.
- Logo (degradado con icono Activity), "NutriAI", título, subtítulo y tres píldoras con emoji (📸 🎯 📊) y texto.
- **Empezar** (`bienvenida.boton`): activa el onboarding y va a `perfil`.
- Nota de privacidad `bienvenida.local`.
- Atrás: sale de la app.

## 3. Perfil (`PantallaPerfil`, pantallas `perfil` y `profile_edit`)

Formulario en 4 pasos con cabecera ("Paso n de 4", título), barra de 4 segmentos, descripción del paso y botón inferior.

Valores por defecto (perfil nuevo): sexo hombre, actividad moderada, 3 días, 45 min, sin entrenamiento, objetivo mantener, ritmo normal, sin dieta, sin alergias. En edición parte del perfil guardado.

| Paso | Campos | Validación |
|---|---|---|
| 1 | Fecha de nacimiento (DD / MM / AAAA, tres campos numéricos con salto automático al siguiente al completar 2 dígitos), Sexo (select: hombre/mujer), Altura (cm, number), Peso (kg, number) | Fecha válida, edad entre 10 y 100 (si no, aviso rojo "perfil.edad_rango"), altura > 0, peso > 0 |
| 2 | Nivel de actividad (select de 5), Días de ejercicio por semana, Minutos por día, Tipo de entrenamiento (select de 10) | Siempre válido |
| 3 | Objetivo (select de 6), Ritmo (select de 3), aviso informativo | Siempre válido |
| 4 | Preferencia de dieta (select de 6), Alergias (texto con pista) | Siempre válido |

- **Volver** (cabecera): en el paso 1 → `onVolver` (`cuenta` si hay perfil, `bienvenida` si no); en otros pasos retrocede un paso.
- **Continuar**: deshabilitado si el paso no es válido; avanza un paso.
- **Calcular mi plan** (último paso): construye el perfil (`birthDate`, `age` calculada, `sex`, `heightCm`, `weightKg`, `activityLevel`, `exerciseDaysPerWeek`, `exerciseMinutesPerDay`, `trainingType`, `goal`, `targetSpeed`, `dietPreference` solo si no es `none`, `allergies` solo si hay) y llama a `guardarPerfil`:
  - Calcula objetivos (`calcTargets`: kcal mínimo 1200, `lowWarn` si queda en 1200, proteína, grasa y carbohidratos).
  - Guarda `nai:perfil` y `nai:objetivos`; programa el cumpleaños (Android).
  - Onboarding: ver §0.5. Edición: va a `dashboard`.
- Atrás de Android: ver §0.4 (no retrocede de paso).

## 4. Conectar la IA (`PantallaConexion`, solo web/APK)

Dos modos: **onboarding** (`modoAjustes = false`) y **ajustes** (`true`, se abre desde Ajustes → IA).

Al abrir: lee la clave activa y el modelo. Si el modelo es de la lista, lo selecciona; si no, elige "Otro" y escribe el ID a mano. Carga la lista de claves. No pinta nada hasta terminar.

Contenido:

- Cabecera con volver (si hay `onVolver`; siempre lo hay), antetítulo y título distintos en cada modo.
- Onboarding: icono de llave e introducción.
- Tarjeta "tutorial" con 4 pasos numerados y enlace **Abrir Google AI Studio** (`https://aistudio.google.com/apikey`, `target=_blank`).
- Aviso amarillo `conexion.aviso` renderizado con `dangerouslySetInnerHTML` (lleva HTML en la traducción).
- Modo ajustes: **lista de claves** guardadas, enmascaradas (solo los 4 últimos caracteres), con estado (activa, agotada, inválida) y botón **Quitar** (borra la clave de `nai:apikeys` sin confirmación). Si no hay, texto `conexion.sin_claves`. Nota sobre la rotación.
- **Campo de clave** (contraseña, con botón ver/ocultar). En onboarding, si ya había clave y el campo está vacío, el placeholder la muestra enmascarada y aparece la nota `conexion.ya_clave`.
- **Desplegable de modelo** (`<select>`): Gemini 3.7 Flash (recomendado), Gemini 3.6 Flash, Otro. **Elegir uno de la lista lo guarda al momento** en `nai:modelo` (vacío si es el recomendado). "Otro" muestra un campo para escribir el ID y una nota.
- Mensajes de error (rojo) y éxito (verde, solo ajustes).
- Botón principal y nota de privacidad.

Botón principal:

- Si "Otro" está vacío → error `conexion.err_modelo`.
- **Onboarding** ("Continuar"): usa la clave escrita o la ya guardada; sin ninguna → error `conexion.err_clave`. Valida con una llamada real (`validarClaveYModelo`, "ping", `maxOutputTokens: 8`, `thinkingBudget: 0`). Si falla, muestra el error traducido. Si va bien, añade la clave a `nai:apikeys`, guarda el modelo y llama a `onListo`.
- **Ajustes** ("Añadir clave"): guarda el modelo. Si no hay clave escrita → mensaje "modelo guardado". Si la hay, la valida; si va bien la añade, vacía el campo y muestra "clave añadida".
- `onListo`: marca que hay clave. Desde ajustes → `ajustes`; en onboarding → `preparando`; si no → `dashboard`.
- Volver: ajustes → `ajustes`; onboarding → `perfil`; con perfil → `dashboard`; si no → `bienvenida`.

## 5. Preparando al entrenador (`PantallaPreparando`, solo web/APK en onboarding)

- Al montar llama a `prepararEntrenador`: pide a Gemini un saludo y hechos del perfil; añade los hechos a `nai:memoria` y, si no hay conversaciones, crea una de bienvenida en `nai:chats` con el saludo.
- Estados: cargando (spinner sobre icono de mancuerna, título y texto de espera, botón deshabilitado "Espera…"), listo (check, título, texto) y error (texto `preparando.error_sub`; se puede continuar igual).
- **Continuar**: `optimizacion` en Android, `dashboard` en el resto.
- Atrás: no hace nada.

## 6. Optimización de Android (`PantallaOptimizacion`, solo Android en onboarding)

- Icono ⚙️, título y texto.
- Dos tarjetas (`OptimizacionAndroid`): **Inicio automático** (🚀) y **Batería sin restricciones** (🔋). Cada una con estado "Pendiente" o "Activado" y botón:
  - Inicio automático: abre la pantalla de autoarranque del fabricante (plugin `Sistema`). Al volver a la app se marca como hecho en `nai:optim.inicioHecho` (no se puede detectar).
  - Batería: abre el diálogo de ignorar optimización. El estado se detecta de verdad.
  - Se refrescan al volver a primer plano.
- **Continuar**: solo habilitado si las dos están activadas; si no, dice "Esperando…". → `dashboard`.
- **Activar más tarde**: → `dashboard`.
- Atrás: `dashboard`.

## 7. Hoy (`PantallaInicio`, pantalla `dashboard`)

Cabecera con degradado:

- Fecha larga en el idioma actual y título `inicio.titulo`.
- **Botón de avisos** (icono de bocadillo `MessageCircle`): abre `notificaciones`. Lleva punto rojo si `coachNoLeido`.
- **Botón de menú** (hamburguesa): abre el menú lateral.

Cuerpo:

- Tarjeta de calorías: consumidas (grande), "/ objetivo kcal", restantes a la derecha (si se pasa, `+exceso` en rojo) y barra (roja si supera el 100 %).
- Tres chips de macros (proteína, carbohidratos, grasa) con consumido, "Xg objetivo" (texto sin traducir) y barra.
- Si `objetivos.lowWarn`: aviso amarillo `inicio.low_warn`.
- **Analizar comida** (botón principal): → `analyze`. A diferencia de la pestaña, **no** borra `analisis`, `datosImagen` ni `tipoComida` de App.
- Aviso gris `inicio.info` (las estimaciones son aproximadas).
- Título "Comidas de hoy" en mayúsculas y, si hay comidas, **Reiniciar día**: borra de `nai:comidas` todas las de hoy, sin confirmación ni deshacer.
- Sin comidas: 🍽️, `inicio.sin_comidas` y `inicio.empezar`.
- Con comidas, una tarjeta por comida en orden de inserción:
  - Insignia de tipo (emoji + nombre traducido) si tiene `mealType`, nombre, insignia de confianza (alta, media, baja; sin valor = baja).
  - kcal, P, C, G y hora.
  - **Eliminar** (papelera): borra la comida de `nai:comidas` y del estado, sin confirmación ni deshacer.
  - **Saciedad** ("¿Cómo te quedaste?"): 4 botones (hambre, normal, bien, lleno). Pulsar uno guarda `satiety` en esa comida de `nai:comidas`. Pulsar el ya elegido no lo quita.
- Atrás: sale de la app.

## 8. Menú lateral (`MenuLateral`)

- Fondo oscuro (tocarlo cierra) y panel que entra desde la derecha. Bloquea el scroll del fondo mientras está abierto.
- Cabecera "NutriAI", subtítulo y botón cerrar.
- Destinos (cierran el menú y navegan):
  - **Entrenador** → `chat` (abre la lista, borra `chatConvId`).
  - **Comidas frecuentes** → `comidasfijas`.
  - **Ajustes** → `ajustes`.
- Atrás: lo cierra.

## 9. Analizar (`PantallaAnalizar`, pantalla `analyze`)

Todo el estado es local: se pierde al salir de la pantalla.

- Cabecera con **volver** (→ `dashboard`), título y subtítulo según el modo.
- **Modo** (segmentado): Foto | Texto. Cambiar de modo borra el error; ir a Texto borra la foto; ir a Foto borra la descripción. No toca la nota ni los macros.
- **Tipo de comida** (chips con emoji): desayuno 🍳, comida 🍽️, merienda 🍎, cena 🌙, postre 🍰. Ninguno preseleccionado. Pulsar el activo lo desmarca.
- **Modo foto**:
  - Sin foto: zona punteada con 📷, texto, formatos, **Cámara** (input con `capture="environment"`) y **Galería** (input normal).
  - Con foto: vista previa (máx. 280 px) con botones superpuestos Cámara, Galería y quitar (✕).
  - La imagen se comprime en el cliente (máx. 1024 px de lado, JPEG 0,85). Si falla, muestra el error de `comprimirImagen` (en español fijo).
  - Campo **Detalles** (textarea, 3 filas) con ejemplo.
- **Modo texto**: campo **Descripción** (textarea, 5 filas) con ejemplo.
- **¿Conoces los valores?** (`PreguntaCalorias`): No / Sí. "No" borra los cuatro valores. "Sí" muestra calorías y proteína, carbohidratos, grasa (todos opcionales) con notas.
- **Analizar con IA**: deshabilitado sin foto (modo foto) o sin descripción (modo texto) o mientras analiza (spinner + "Analizando…").
  - Construye los macros del usuario solo si "Sí" está marcado y hay alguno relleno.
  - **Modo texto con los 4 macros**: no llama a la IA. Crea un resultado con nombre = descripción (máx. 80), resumen y nota de salud fijos, confianza alta y un alimento "manual". → `resultado`.
  - **Resto**: llama a `analizarIA` (foto o texto). Los macros del usuario son definitivos. Si la confianza es baja → `clarificacion`; si no → `resultado`. En ambos casos App guarda `analisis`, `datosImagen` ({ b64, mime, nota, macros }) y `tipoComida`.
  - Error: tarjeta roja con título y el mensaje del error (crudo, sin `traducirError`). No se pierde lo introducido.
- Pie `analizar.footer`.
- Atrás: `dashboard`.

## 10. Aclaración (`PantallaClarificacion`)

Solo se llega con un análisis de confianza baja.

- Cabecera con volver (→ `analyze`, formulario vacío), título y subtítulo.
- Aviso amarillo de confianza baja.
- Tarjeta de **alimentos inciertos** (los de confianza baja), con cantidad.
- Tarjeta de **notas de incertidumbre** de la IA.
- `PreguntaCalorias` prerrellenado con los macros que el usuario puso antes (y en "Sí" si había alguno).
- Campo **Aclaración** (textarea).
- **Reanalizar**: deshabilitado si la aclaración está vacía o está cargando. Llama a `analizarIA` con la misma foto, la nota original + aclaración + "La IA no estaba segura sobre: …" y los macros. → `resultado` con el nuevo análisis. **App borra `datosImagen`** al pasar a resultado.
- **Usar la estimación actual**: → `resultado` con el análisis inicial (también borra `datosImagen`).
- Error en rojo. Pie.
- Atrás: `analyze`.

## 11. Resultado (`PantallaResultado`)

- Cabecera con volver (→ `analyze`, formulario vacío), nombre (una línea, con elipsis) e insignia de confianza.
- Resumen.
- Tarjeta de calorías grande y los 3 macros.
- **Información extra** (fibra, azúcar, sodio): se muestra si alguno es "verdadero"; cada chip solo si no es `null`.
- **Alimentos detectados** (si hay), con "Pulsa para editar":
  - Cada fila: nombre, cantidad, confianza y botón editar (lápiz).
  - Editor en línea: nombre, cantidad, **Confirmar** (guarda en el estado local; vacío conserva el valor anterior), **Cancelar**, **Eliminar alimento** (papelera).
  - Si la lista difiere de la original aparece **Reanalizar con estas correcciones**: llama a `analizarIA` con la foto, la nota original + "Corrección del usuario sobre los alimentos: …" y los macros; sustituye `analisis` en App manteniendo la lista corregida. Sin foto, la función sale sin hacer nada.
- **Notas de incertidumbre** (amarillo), **Consejos** (Target) y **Notas de salud** (CheckCircle), cada bloque si tiene contenido.
- **Guardar** (`resultado.guardar`): `guardarComida(analisis)` → añade `mealType` (el del objeto o el elegido al analizar), lo guarda en `nai:comidas`, limpia `analisis` y `tipoComida` y va a `dashboard`.
- **Nueva comida**: borra `datosImagen` y va a `analyze` (formulario vacío).
- Atrás: `analyze`.

## 12. Crear (`PantallaCrear`, pantalla `crear`)

Tres vistas en la misma pantalla, con estado local.

**Formulario**:

- Cabecera con volver (→ `dashboard`), título y subtítulo.
- Modo (segmentado): Preferencias | Despensa. Cambiar borra el error.
- **Preferencias**:
  - Tipo de comida (segmentado: desayuno, comida, cena), preseleccionado por la hora (<12 desayuno, <19 comida, resto cena).
  - Ligera o pesada (segmentado, por defecto ligera).
  - Tipo de dieta (select de 6, por defecto la del perfil). Cambiarla vacía las exclusiones.
  - **Evitar** (chips): 12 categorías; las de origen animal se ocultan con dieta vegana o vegetariana. Activas en rojo con "✕ ".
- **Despensa**: textarea de productos, ejemplo y botones **Cámara** / **Galería** para una foto (vista previa con ✕).
- **Generar ideas**: en despensa sin texto ni foto → error `crear.despensa_vacia`. Llama a `analizarDespensaIA` o `crearComidaIA`. Si no hay ideas → error. Si hay → vista **opciones**.
- Error en rojo y pie.

**Opciones** ("Elige una idea"):

- Cabecera con volver (→ formulario, conserva lo elegido).
- Una tarjeta por idea: nombre, confianza, resumen, kcal y "P · C · G", y botón **Elegir esta** → **detalle**.
- **Más ideas** (ghost): vuelve a generar con los mismos parámetros y sustituye las opciones.
- Error.

**Detalle**:

- Cabecera con volver (→ opciones), insignia de confianza, resumen, calorías y macros, **Ingredientes** con cantidad, **Pasos** numerados y **Notas de salud**.
- **Guardar como comida**: `guardarComida({ ...receta, createdAt: ahora })` → `nai:comidas`, `dashboard`. El `mealType` sale del `tipoComida` que tenga App (ver fallos).
- **Volver a las ideas**: → opciones.

Atrás: detalle → opciones → formulario → `dashboard`.

## 13. Comidas frecuentes (`PantallaComidasFijas`, pantalla `comidasfijas`)

Al abrir lee `nai:comidas_fijas`.

- Cabecera con volver (→ `dashboard`) y texto explicativo.
- Cinco franjas: desayuno 🍳 08:00–11:00, media mañana 🥪 11:00–13:00, comida 🍽️ 13:00–15:00, merienda 🍎 17:00–19:00, cena 🌙 21:00–23:00. Cada una muestra nombre, horario y "nombre · kcal" o "sin configurar".
- **Quitar** (papelera, si está configurada): `window.confirm` y borra la franja de `nai:comidas_fijas`.
- **Configurar / Editar**: abre el editor de esa franja (solo una a la vez):
  - **Rellenar con IA**: vista previa de foto (con ✕), textarea, **Cámara**, **Galería** y **Analizar**. Analizar (con foto o texto) llama a `analizarIA` sin macros y rellena el formulario con nombre y valores redondeados. Error traducido con `traducirError`.
  - Nombre, kcal, P (g), C (g), G (g) (solo dígitos; las etiquetas P/C/G están escritas a mano).
  - **Guardar** (requiere nombre y kcal): guarda `{ mealName, caloriesKcal, proteinG, carbohydratesG, fatG, desde: ahora }` en la franja y cierra.
  - **Cancelar**: cierra y limpia.
- Comportamiento automático (`autoAnadirFrecuentes`, al arrancar y al volver a primer plano): para cada franja configurada que haya empezado hoy, que no se haya añadido ya hoy (`nai:frec_added`) y que se configurase antes del inicio de hoy, crea una comida a la hora de inicio con `mealType` de la franja y `frecuenteId`, confianza alta. Si el usuario la borra no se vuelve a añadir ese día.
- Atrás: cierra el editor o va a `dashboard`.

## 14. Registro (`PantallaRegistro`, pantalla `summary`)

- Cabecera: título, fecha y botones **Importar** y **Exportar** (sistema propio, distinto del de Perfil).
  - **Exportar**: descarga `nutriai-AAAA-MM-DD.json` con `{ version: 1, exportadoEn, perfil, objetivos, comidas }` (todas las comidas). Por blob y `<a download>`, también en Android.
  - **Importar** (`.json`): exige `perfil` y `objetivos`. **Sobrescribe sin confirmar** `nai:perfil`, `nai:objetivos` y `nai:comidas`, muestra "Importado" y recarga la página a los 1,2 s. Error en rojo si falta algo o no es JSON.
- **Totales de hoy**: calorías, proteína, carbohidratos y grasa, con consumido, objetivo y barra.
- "Comidas (n)" y, por comida: nombre, confianza, rejilla kcal/P/C/G, nota del usuario en cursiva, hora, **Eliminar** (sin confirmación) y **Saciedad** (igual que en Hoy).
- Sin comidas: 📋 y texto.
- Atrás: `dashboard`.

## 15. Perfil / Cuenta (`PantallaCuenta`, pantalla `cuenta`)

- Cabecera con volver (→ `dashboard`) y título.
- **Tu perfil**: insignia, objetivo diario de kcal, chips de proteína, carbohidratos y grasa, y datos (edad, sexo, altura, peso, actividad, objetivo). **Editar perfil** → `profile_edit`.
- **Copia de seguridad** (sistema bueno, `lib/backup.js`):
  - **Qué exportar**: casillas de perfil, comidas, entrenador, ajustes y claves (esta desmarcada por defecto, marcada en amarillo y con aviso cuando se marca).
  - **Exportar** (deshabilitado sin selección o mientras exporta): `{ app: "NutriAI", version: 2, exportadoEn, datos }` con las claves de las categorías elegidas. Android: escribe en caché y abre el diálogo de compartir. Web/escritorio: descarga `nutriai-backup-AAAA-MM-DD.json`. Mensaje de éxito o error.
  - **Importar**: lee el archivo; si no es JSON o no tiene `app: "NutriAI"`, error. Si vale, muestra un aviso con la fecha de la copia y **Restaurar** / **Cancelar** (y oculta las casillas). Restaurar escribe cada clave presente y no nula; si no hay ninguna, error. Tras restaurar: recarga perfil, objetivos, comidas de hoy y clave, reprograma notificaciones y va a `dashboard`.
  - Nota de privacidad.
- Atrás: `dashboard`.

## 16. Ajustes (`PantallaAjustes`, pantalla `ajustes`)

**Menú**:

- Cabecera con volver (→ `dashboard`).
- Logo (el del icono activo), "NutriAI", "por l0p3z.26" y versión.
- **Configuración**:
  - **IA** (solo web/APK) → `conexion` en modo ajustes.
  - **Idioma** → sub-vista idioma.
  - **Notificaciones** (solo Android) → sub-vista notificaciones (solo si ya cargó la config).
- **Sobre la app**:
  - **Desarrollador** → abre el portfolio.
  - **Historial de versiones** (subtítulo "1.0.0 - 1.5.2") → sub-vista historial.
  - **Código fuente** → abre GitHub.
  - **Donar** → abre PayPal.Me.
- **Icono de la app** (solo Android): desplegable con Clásico y Hoja (nombres sin traducir). Elegir uno llama al plugin, guarda `nai:icono`, reprograma los recordatorios si están activos y muestra éxito o error. Aviso al pie.
- Texto de contacto pulsable → portfolio.

**Idioma**: lista de los 5 idiomas; el activo con check. Pulsar cambia el idioma al momento y guarda `nai:idioma`. No vuelve solo al menú.

**Historial**: acordeón de versiones (1.5.2 … 1.0.0). Se abre la más nueva al entrar; solo una abierta a la vez; la marcada como nueva lleva insignia y fondo de acento al abrirse.

**Notificaciones** (Android):

- Texto explicativo.
- Si falta el permiso: aviso amarillo con **Permitir** (pide permiso y, si se concede, reprograma).
- Interruptor **Recordatorios** (botón con un interruptor pintado): al activar sin permiso lo pide; si no se concede, no activa. Guarda `nai:notif` y reprograma.
- Con recordatorios activos: lista de horas (por defecto 09:30, 14:00, 21:30) con **Eliminar** cada una (sin confirmación); si no hay, texto. Campos HH : MM con salto automático y **Añadir** (deshabilitado si la hora no es válida). Añadir una hora repetida solo vacía los campos. Si falta permiso, lo pide antes. Ordena y guarda.
- **Abrir ajustes de Android** (notificaciones de la app o, si falla, ajustes de la app).
- **Resumen del entrenador**: interruptor (pide permiso igual) y, si está activo, hora HH : MM (por defecto 21:00) que se guarda al perder el foco de cada campo o con **Guardar**. Guarda `nai:notif_coach` y reprograma.
- **Optimización**: las mismas dos tarjetas que en el onboarding.

Atrás: sub-vista → menú; menú → `dashboard`.

## 17. Entrenador (`PantallaChat`, pantalla `chat`)

Al abrir lee `nai:chats` (migrando `nai:chat` antiguo y reparando respuestas con JSON roto). Si viene con `convInicial`, abre esa conversación.

**Lista**:

- Cabecera fija con volver (→ `dashboard`), título con mancuerna y subtítulo.
- **Nueva conversación**: crea una vacía con título `chat.nueva`, la guarda y la abre.
- Cargando: spinner. Vacío: icono, título y texto.
- Cada conversación (ordenadas por última actividad): título, último mensaje o "vacía", fecha corta y **Borrar** (un `span` con `role="button"` dentro del `button` de la fila): `window.confirm` y borra de `nai:chats`.

**Conversación**:

- Cabecera fija con volver (→ lista), título, subtítulo y **Borrar** (con confirmación, vuelve a la lista).
- Burbujas: usuario a la derecha (acento), entrenador a la izquierda. Texto plano con saltos de línea. Se desplaza al final al abrir y al enviar.
- "Pensando…" mientras espera. Error en rojo (traducido).
- Campo de texto (1 fila, hasta 120 px) y **Enviar** (deshabilitado vacío o enviando). Enter envía; Mayús+Enter hace salto de línea.
- Enviar: pinta el mensaje al momento, llama a `enviarMensajeCoach` (contexto de perfil, objetivos, comidas de hoy, ficha y patrón social; últimos 20 mensajes). Guarda la respuesta, los hechos nuevos en `nai:memoria`, la comida social si la hay, actualiza la fecha y, con el primer mensaje del usuario, el título. Máximo 50 conversaciones y 200 mensajes. Si falla, recarga la conversación guardada (el mensaje optimista desaparece) y muestra el error. Devuelve el foco al campo.

Atrás: conversación → lista; lista → `dashboard`.

## 18. Avisos del entrenador (`PantallaNotificaciones`, pantalla `notificaciones`)

- Al abrir: pone `nai:coach_unread = false`, lee `nai:resumenes` (reparando JSON roto) y, si `nai:resumen_pendiente`, genera el resumen del día con Gemini (spinner "Generando…"), lo guarda (máx. 60), quita el pendiente y añade hechos a `nai:memoria`. Error traducido.
- Cabecera fija con volver (→ `dashboard`), título con bocadillo y subtítulo.
- Cargando: spinner. Vacío: campana, título y texto.
- Cada resumen: icono, "Resumen", fecha larga, **Borrar** (`window.confirm`), texto y **Hablar sobre esto**: crea una conversación con título "sobre el día {fecha}" y el resumen como primer mensaje del entrenador y abre `chat` en ella.
- Atrás: `dashboard`.

## 19. Pantalla de error (`ErrorBoundary`)

- Si React falla: ⚠️, título, texto y **Reiniciar** (recarga la página).

## 20. Notificaciones nativas (Android, plugin `Recordatorios`)

- **Recordatorios de comidas**: a cada hora configurada; mensaje según franja (mañana, mediodía, noche) en el idioma actual; icono pequeño según el icono de app elegido.
- **Cumpleaños**: anual a las 9:00 con la edad que cumple.
- **Resumen del entrenador**: diario a la hora configurada, con botón "Ver resumen". Deja el resumen pendiente y el punto rojo; el botón abre `notificaciones`.
- Sobreviven a reinicios (receptor de arranque nativo).

## 21. Datos que no se tocan

- Claves `nai:*`: `perfil`, `objetivos`, `comidas`, `comidas_fijas`, `frec_added`, `apikey`, `apikeys`, `modelo`, `modelo_migr`, `icono`, `idioma`, `notif`, `optim`, `chat`, `chats`, `resumenes`, `memoria`, `coach_unread`, `notif_coach`, `resumen_pendiente`.
- Comida guardada: `id`, `createdAt`, `userNote`, `mealName`, `summary`, `caloriesKcal`, `proteinG`, `carbohydratesG`, `fatG`, `fiberG`, `sugarG`, `sodiumMg`, `confidence`, `detectedFoods`, `ingredients`, `steps`, `uncertaintyNotes`, `accuracyTips`, `healthNotes`, `mealType`, y opcionalmente `satiety` y `frecuenteId`.
- Valores guardados de tipo de comida: `desayuno`, `comida`, `merienda`, `cena`, `postre`. De saciedad: `hambre`, `normal`, `bien`, `lleno`.
- Formatos de copia: v1 de Registro y v2 (`app: "NutriAI"`) de Perfil. No son intercambiables: un archivo de Registro no se puede importar desde Perfil y al revés.

---

## 22. Fallos y rarezas vistos al leer el código

### Los 9 de la sección 3 del encargo

| # | Confirmado en el código | Dónde exactamente |
|---|---|---|
| 1 | Sí. `alimentos` es estado local de Resultado; `onGuardar` guarda el `analisis` de App, que solo cambia al reanalizar. | `PantallaResultado.jsx:14`, `App.jsx:430` |
| 2 | Sí. `reanalizar` sale si no hay `b64`; el botón solo se deshabilita si tampoco hay `notaOriginal`, que en modo texto siempre existe. | `PantallaResultado.jsx:47,215` |
| 3 | Sí. `onResultado` de aclaración hace `setDatosImagen(null)`. | `App.jsx:421` |
| 4 | Sí. Ni Reiniciar día ni Eliminar comida (en Hoy y en Registro) piden confirmación ni ofrecen deshacer. | `PantallaInicio.jsx:105,142`, `PantallaRegistro.jsx:152`, `App.jsx:285-296` |
| 5 | Sí. `{fmt(objetivo)}g objetivo`. | `ChipMacro.jsx:11` |
| 6 | Sí. `disabled={!clarificacion.trim() \|\| cargando}`. | `PantallaClarificacion.jsx:169` |
| 7 | Sí. Todo el formulario de Analizar es estado local y se desmonta al ir a Resultado o Aclaración. | `PantallaAnalizar.jsx:13-26` |
| 8 | Sí. `(a.fiberG \|\| a.sugarG \|\| a.sodiumMg) &&` pinta `0` si los tres son `0`. | `PantallaResultado.jsx:123` |
| 9 | Sí. Registro importa sin confirmación y recarga; Perfil sí confirma. | `PantallaRegistro.jsx:40` |

### Estado tras la fase 1 (commit «Fase 1: arreglo de los 9 fallos…»)

Los 9 están corregidos y comprobados en el navegador con datos inventados. Lo que cambia respecto a lo descrito arriba:

1. **Resultado → Guardar** guarda la lista de alimentos tal como está en pantalla, incluida una edición abierta sin confirmar. Las calorías y macros no se recalculan (para eso sigue estando «Reanalizar con estas correcciones»).
2. **Reanalizar en modo texto** funciona: manda la descripción original y la corrección, sin imagen.
3. **Tras la Aclaración**, Resultado recibe la foto, la nota (con la aclaración añadida) y los macros indicados, y puede volver a reanalizar. «Usar estimación actual» conserva los datos de antes.
4. **Borrar una comida** (Hoy y Registro) y **Reiniciar día** muestran durante 6 s un aviso con «Deshacer», que repone las comidas tal como estaban guardadas (con su saciedad, tipo, etc.).
5. **«objetivo»** de las tarjetas de macros de Hoy usa `registro.objetivo_suf` (5 idiomas).
6. **Aclaración**: el botón de reanalizar se activa con texto **o** con algún macro indicado.
7. **Analizar** conserva foto, nota, descripción, tipo de comida y macros al volver desde Resultado o Aclaración. Al entrar desde la barra, tras guardar, con «Nueva comida» o al salir a otra pantalla, empieza vacío como antes.
8. Con fibra, azúcar y sodio a 0 ya no aparece un «0» suelto.
9. **Registro → Importar** valida el archivo y pide confirmación («¿Importar este archivo?» + Importar/Cancelar) antes de sobrescribir. Los botones y los archivos son los mismos.

Textos nuevos: `comun.deshacer`, `deshacer.comida`, `deshacer.dia`, `registro.importar_q` (5 idiomas).

### Renovación de modelos (sección 3 bis, fase 1)

- Predeterminado `gemini-3.8-flash` (web/APK y escritorio). Lista y respaldo por saturación: 3.8 Flash (recomendado), 4 Hydrogen, 3.6 Flash, «Otro».
- Migración `nai:modelo_migr` → 3: solo pasan a «auto» los retirados (3.7, 3.5, 2.5); quien eligió 3.6 a mano lo conserva.
- Sin `thinkingConfig` en ninguna llamada (3.8 Flash no permite apagar el razonamiento) y topes de `maxOutputTokens` a 8192 para que el razonamiento no corte el JSON. La validación de clave usa 64 tokens.
- `scripts/probar-modelos.mjs` prueba cada modelo con una clave real (se pide oculta).
- Fallo previo visto en escritorio (no corregido, pendiente de decidir): Crear llama a `crearComida` sin `macrosObjetivo` y falla siempre.

### Otros (no los arreglo sin tu permiso; algunos se resuelven solos al aplicar las reglas de i18n o accesibilidad)

- **Textos escritos a mano**: "P (g)", "C (g)", "G (g)" en Comidas frecuentes; "DD", "MM", "AAAA", "HH", "MM" como placeholder y `aria-label`; nombres de icono "Clásico" y "Hoja" (`appIcon.js`); errores de `comprimirImagen` en español fijo (`image.js`); "por l0p3z.26" y "NutriAI" (nombres propios, se pueden quedar). Los resolveré con claves nuevas en los 5 idiomas, sin cambiar comportamiento.
- **`mealType` de Crear**: una receta guardada desde Crear toma el `tipoComida` que tenga App, que puede venir de un análisis anterior no guardado (Analizar con tipo → Resultado → pestaña Crear → guardar receta). Normalmente es `null`. Lo dejo como está salvo que digas lo contrario.
- **El error de Analizar** se muestra crudo (`e.message`), mientras que Chat, Avisos y Comidas frecuentes usan `traducirError`. Mostrarlo traducido sería un cambio de comportamiento menor; lo propondré.
- **"Analizar comida" de Hoy no limpia** el análisis anterior en App (la pestaña sí). No tiene efecto visible porque Analizar empieza vacío.
- **Escuchas sin uso**: el evento `nutriai:claves-agotadas` no lo escucha nadie.
- **Accesibilidad**: `span role="button"` dentro de `button` en la lista del chat; los `<select>` y los interruptores no tienen etiqueta asociada; el texto de contacto es un `<p>` pulsable; varios botones de icono de 28-34 px.
- **`index.html`**: la CSP solo permite fuentes de `fonts.gstatic.com` y `'self'`. Servir las fuentes desde la app cabe en `'self'`; no hace falta tocar el HTML.

## Estado tras la fase 3 (navegación y flujo principal)

Comprobado en navegador (360×800, IA simulada) con un recorrido automático: todo correcto.

- **Navegación**: barra inferior Hoy · Historial · **Analizar** · Recetas · Entrenador (en escritorio ≥ 900 px, raíl lateral). Se quita el menú lateral; sus destinos siguen accesibles: Entrenador → pestaña; Comidas frecuentes → fila en Perfil y acceso en Hoy si alguna franja está sin configurar; Ajustes → fila en Perfil.
- **Cabecera de Hoy**: campana (avisos del entrenador, con punto si hay nuevos) y avatar (Perfil, desde donde se llega a Ajustes).
- **Atrás de Android**: pestañas → Hoy; Ajustes → Perfil; Comidas frecuentes → de donde se abrió (Hoy o Perfil); Aclaración (hoja) → Analizar; Resultado → Analizar. El resto igual.
- **Hoy**: anillo con kcal restantes, tres barras de macros, comidas agrupadas por tipo; tocar una comida abre su detalle (saciedad y eliminar con Deshacer). "Reiniciar día" está en "Más opciones" y pide confirmación (con Deshacer). El aviso de estimaciones es un icono de información.
- **Analizar**: "Hacer foto" es la acción principal; "Galería" y "Escribir" secundarias. Tipo de comida sin preseleccionar. Detalles y valores conocidos plegados en "Añadir detalles": los campos de valores están a la vista (antes había que pulsar "Sí"); cuentan igual que antes en cuanto tienen algo. Botón Analizar fijo abajo. Mientras analiza, foto a pantalla completa con mensajes de estado. Los errores dicen qué ha pasado (sin conexión, sin cuota, IA saturada…) y ofrecen "Reintentar" sin perder nada.
- **Aclaración**: ahora es una hoja sobre Analizar, con las dudas de la IA, la respuesta y "Usar estimación actual" siempre visible.
- **Resultado**: foto, nombre y confianza; calorías y reparto de macros; alimentos como filas que se editan en una hoja; aviso para recalcular tras cambiar algo; notas plegadas; "Guardar" fijo abajo. Al guardar, confirmación breve y vuelta a Hoy.
- **Pendiente (fase 4)**: la pestaña Entrenador abre todavía la pantalla antigua (sin barra inferior) y el resto de pantallas conservan su diseño anterior.

## Estado tras la fase 4 (resto de pantallas)

Comprobado en navegador (360×800, IA simulada) con cuatro recorridos automáticos (fases 3 y 4): todo correcto. Todas las funciones de las secciones 1-20 siguen ahí; cambia solo cómo se ven y dónde están. Ya no queda ninguna pantalla con el diseño antiguo, ni `window.confirm`, ni `dangerouslySetInnerHTML`, ni `theme.js`.

- **Entrenador** (pestaña): lista de conversaciones con la barra inferior; al abrir una, la barra se oculta y el campo queda justo encima del teclado. Borrar pide confirmación con un diálogo propio (antes `window.confirm`). El botón de borrar ya no es un `span` dentro de otro botón. Errores en un aviso dentro de la conversación.
- **Avisos**: lista por fecha, con «Hablar con tu entrenador sobre el día» y borrar con diálogo de confirmación. Igual que antes: al abrir se marcan como leídos y se genera el resumen pendiente.
- **Historial** (antes «Registro de hoy»): mismos datos (totales del día, comidas de hoy, importar/exportar). Totales con barras (el exceso se dice con texto), comidas como filas densas que abren el mismo detalle que Hoy (saciedad y eliminar). Importar pide confirmación con un diálogo (antes, con un recuadro en la pantalla). En escritorio, dos columnas.
- **Recetas** (antes «Crear comida»): Preferencias/Despensa en un control segmentado; tipo, ligera/pesada y alimentos a evitar como chips; dieta en una hoja de selección. «Generar ideas» fijo abajo. Las ideas son tarjetas comparables (nombre, kcal, proteína y una línea) que se tocan enteras (antes, botón «Seleccionar»). Detalle con ingredientes, pasos numerados, notas plegadas y «Guardar comida» fijo abajo («Volver a las ideas» pasa a ser la flecha de atrás). Ya no tiene botón de volver porque es una pestaña; el atrás de Android hace lo mismo que antes.
- **Perfil**: objetivo diario arriba; tus datos en lista con «Editar perfil»; filas a Comidas frecuentes, Copia de seguridad y Ajustes. **La copia de seguridad es ahora una sub-pantalla** (atrás vuelve a Perfil), con las mismas categorías, el mismo aviso de claves, «Exportar» fijo abajo e «Importar»; restaurar pide confirmación con un diálogo.
- **Comidas frecuentes**: lista de franjas con icono, hora y comida configurada. El editor (IA con foto o texto, nombre y 4 valores) es una hoja inferior. Quitar pide confirmación con un diálogo (antes `window.confirm`). «P (g)», «C (g)», «G (g)» pasan a «Proteína», «Carbos», «Grasa» traducidos.
- **Ajustes**: lista agrupada estándar (Configuración: IA, idioma, notificaciones; Icono de la app plegable; Sobre la aplicación: versión, historial, desarrollador, código, donaciones; enlace de contacto al final). Idioma como lista de opciones. Notificaciones con interruptores; las horas se siguen **escribiendo** en dos campos HH:MM como antes (no he puesto un reloj, ver nota abajo). Los nombres de icono «Clásico»/«Hoja» están traducidos.
- **Bienvenida**: una promesa, un ejemplo de resultado hecho con los componentes reales (fijo, no llama a la IA) y un solo botón. El selector de idioma abre una hoja.
- **Perfil inicial / edición**: barra de progreso de 4 pasos, opciones como tarjetas seleccionables (y chips para listas largas), teclado numérico, error de edad en línea. Fecha de nacimiento igual que antes (DD/MM/AAAA escritos), con marcadores traducidos. Mismos datos guardados y misma validación.
- **Conectar IA**: una frase sobre qué es la clave, 3 pasos con dibujo, botón «Abrir Google AI Studio», error concreto bajo el campo, modelo en «Opciones avanzadas» (abierto en Ajustes). Sin `dangerouslySetInnerHTML`. **Quitar una clave pide ahora confirmación** (antes se quitaba al momento; regla de la sección 10).
- **Preparando** y **Optimización (Android)**: mismos pasos y textos; iconos lucide en lugar de emojis; «Activar más tarde» sigue ahí.
- **Accesibilidad**: `<html lang>` sigue al idioma elegido; tarjetas y chips de opción son `radiogroup`; interruptores con etiqueta; campos con etiqueta visible y error asociado.

Pendiente de tu respuesta (no lo he cambiado):
- **Hora de las notificaciones**: el encargo habla de «selector de hora», pero el código dice a propósito que la hora se escribe («no con reloj»). Lo he dejado escrito.
- **Atrás de Android en el perfil por pasos**: hoy sale del perfil desde cualquier paso (la flecha de la pantalla sí retrocede un paso). Lo he dejado igual.

## Estado tras la fase 5 (accesibilidad, idiomas, escritorio, repaso)

Verificado de nuevo: las funciones siguen igual. Cambios solo de presentación: zonas táctiles de 48 px en +/−, control segmentado, cerrar avisos y acción de los mensajes breves; botones que se apilan cuando el texto no cabe (francés, italiano, letra grande); errores de imagen traducidos; últimos colores y radios pasados a tokens. Informe final en `docs/informe-rediseno.md`.
