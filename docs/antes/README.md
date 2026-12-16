# Capturas de antes del rediseño

Versión 1.5.2, a 360×800 (densidad 2). Las que acaban en `-completa`, y las pantallas largas, son de página entera.

Se generan con `node scripts/capturas.mjs http://localhost:5174/ docs/antes` sobre `npx vite --port 5174`. Los datos son inventados y la IA está simulada dentro de la página (no se usa ninguna clave real).

| Archivo | Pantalla |
|---|---|
| 01, 02 | Bienvenida y selector de idioma |
| 03-07 | Perfil, pasos 1 a 4 |
| 08 | Conectar la IA (alta) |
| 09, 10 | Preparando al entrenador: cargando y listo |
| 11, 12, 13, 14 | Hoy: con comidas, menú lateral, objetivo superado y vacío |
| 20-22 | Analizar: foto vacía, foto con datos, analizando |
| 23, 24, 24b | Resultado, edición de un alimento y lista corregida |
| 25, 26, 27 | Analizar por texto, Aclaración y error sin conexión |
| 30-33 | Crear: preferencias, despensa, ideas y detalle |
| 40 | Registro |
| 41, 42 | Perfil y edición |
| 50-53 | Ajustes, idioma, historial y conectar la IA desde ajustes |
| 60-63 | Entrenador: lista, conversación, pensando y respuesta |
| 64 | Avisos del entrenador |
| 65, 66 | Comidas frecuentes y editor |
| 90, 91 | Hoy en francés y en portugués |

## Lo que no se puede capturar en web

Solo existen en Android nativo, así que no aparecen aquí: la pantalla de optimización del onboarding, la sub-vista de notificaciones de Ajustes, el selector de icono, el aviso de actualización y las notificaciones del sistema. Tampoco la pantalla de error (`ErrorBoundary`), que solo sale si React falla. Lo nativo habrá que revisarlo en el móvil.
