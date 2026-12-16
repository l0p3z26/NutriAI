# Informe final del rediseño de NutriAI

Rama `rediseno-ui` (sin push). Fases 0 a 5 hechas. El detalle de cada pantalla, con lo que cambia y lo que no, está en `docs/inventario-funciones.md` («Estado tras la fase 3» y «Estado tras la fase 4»). Las capturas están en `docs/antes/` y `docs/despues/`, con los mismos nombres para comparar. Las cifras de contraste están en `docs/contraste.md`.

## Qué ha cambiado

- **Sistema de diseño propio**: tokens (`src/styles/tokens.css`), CSS Modules y unos 30 componentes en `src/components/ui/`. Sin dependencias nuevas. Fuera `theme.js`, los estilos en línea y los componentes antiguos.
- **Navegación**: barra inferior Hoy · Historial · Analizar · Recetas · Entrenador, raíl lateral en escritorio, sin menú lateral. Campana y avatar en Hoy. Mapa de atrás de Android revisado.
- **Todas las pantallas rediseñadas** con la misma lógica: alta (Bienvenida, perfil en 4 pasos, Conectar IA, Preparando, Optimización), Hoy, Analizar, Aclaración (hoja), Resultado, Historial, Recetas, Entrenador, Avisos, Perfil, Copia de seguridad, Ajustes y Comidas frecuentes.
- **Fase 1**: los 9 fallos de la sección 3 y la renovación de modelos (3.8 Flash por defecto), probada con tu clave real.
- **Confirmaciones**: ya no hay `window.confirm`. Borrar conversación, aviso, comida fija o clave, importar, restaurar copia y reiniciar el día piden confirmación con un diálogo propio. Borrar una comida o reiniciar el día se puede deshacer.
- **Accesibilidad**: `lang` del documento según el idioma, etiquetas en todos los controles e iconos, `aria-live` en cargas y errores, foco visible, grupos de opciones como `radiogroup`, nada de `role=button` dentro de un botón.
- **Móvil**: zonas seguras, `100dvh`, la barra inferior se oculta con el teclado y en conversaciones y sub-vistas de Recetas, y los botones fijos quedan encima del teclado.
- **Textos**: sin emojis como iconos. Las cadenas nuevas están en los 5 idiomas, incluidos los errores de imagen, los nombres de icono y los marcadores de fecha.

## Comprobado

- `npx vite build` pasa.
- Cinco recorridos automáticos en Chrome sin cabeza con IA simulada (alta, Hoy, Analizar, Resultado, Aclaración, errores, Historial, Recetas, Entrenador, Avisos, Perfil, copia de seguridad, Comidas frecuentes, Ajustes y notificaciones simulando Android): todos correctos.
- Auditoría de cada pantalla a 360×640 en los 5 idiomas, con la letra al 100 % y al 130 %: sin desbordes ni recortes, todas las zonas táctiles de 48 px o más y ningún texto por debajo de 12 px.
- Contraste AA con cifras (`docs/contraste.md`).
- Ningún color, radio ni tamaño suelto en los CSS de pantallas y componentes, ni `window.confirm` ni `dangerouslySetInnerHTML`.
- Datos: no se ha cambiado ninguna clave `nai:*` ni el formato de las copias. Las pruebas cargan datos con el formato antiguo y exportan e importan.

## Lo que no he podido verificar (pruébalo en el móvil)

1. **Cámara y galería** en Analizar, Recetas (despensa) y Comidas frecuentes.
2. **Gesto de atrás**: desde cada pestaña vuelve a Hoy. Ajustes vuelve a Perfil. Copia de seguridad vuelve a Perfil. Una conversación vuelve a la lista. Ideas y detalle de receta vuelven atrás un paso. Las hojas inferiores se cierran.
3. **Teclado**: en el chat, en Conectar IA y en el perfil, el campo activo y el botón principal deben quedar a la vista.
4. **Notificaciones**: el permiso, los recordatorios a sus horas, el resumen del entrenador, y los avisos que abren la pantalla de Avisos.
5. **Cambio de icono** (Ajustes → Icono de la app).
6. **Optimización** (batería y alarmas exactas) al final del alta y en Ajustes → Notificaciones.
7. **Letra grande del sistema** y **modo de navegación por botones** (zona segura inferior).
8. **Restaurar una copia de seguridad real** de la versión anterior.

## Pendiente de tu decisión (no lo he cambiado)

- **Hora de las notificaciones**: se sigue escribiendo HH:MM (el código lo hace así a propósito). El encargo hablaba de un selector de hora.
- **Atrás de Android en el perfil por pasos**: sale del perfil desde cualquier paso. La flecha de la pantalla sí retrocede un paso.
- **Fuentes**: Sora y DM Sans se cargan de Google Fonts, como antes. Servirlas desde la app evitaría depender de internet la primera vez.
- **Escritorio (Electron)**: Recetas falla siempre (`crearComida` sin `macrosObjetivo`) y no hay respaldo por saturación (503). Lo dijiste de baja prioridad.
- **Recetas** guarda la comida con el tipo del último análisis sin guardar (normalmente vacío).
- **El error de Analizar** antes salía en bruto. Desde la fase 3 se muestra con la explicación traducida, como en el resto de la app (sin conexión, cuota, saturación…), con «Reintentar». Si prefieres el texto en bruto, se revierte.
- **IA de reserva (Groq)**: aprobada para después del rediseño.

## Ideas opcionales (sección 7 bis): ninguna implementada

- Historial de 90 días con selector de día, vista semanal y racha.
- Cancelar un análisis en curso.
- «Con esto te quedan X kcal» en el resultado.
- Ingredientes marcables en las recetas.
- En el entrenador: abrir la última conversación, sugerir preguntas y mostrar negritas y listas.
- Editar un dato del perfil sin repetir los cuatro pasos.
- Ver el plan calculado al final del alta.
- Botón «Pegar» para la clave.
- Pedir el permiso de notificaciones con contexto, en vez de al arrancar.

Dime cuáles quieres y las hago en otra rama.
