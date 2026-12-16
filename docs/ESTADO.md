# Estado del proyecto (16-12-2026)

**Rediseño terminado** en la rama `rediseno-ui` (sin push ni release). Lee `docs/informe-rediseno.md`.

## Cómo seguir mañana

1. Prueba en el móvil la lista «Lo que no he podido verificar» del informe. Para generar la APK como siempre:
   `npx vite build` y luego `npx cap sync android`, y abre Android Studio.
2. Responde a «Pendiente de tu decisión» y elige las ideas de la sección 7 bis que quieras.
3. Cuando lo des por bueno: fusionar `rediseno-ui` en `main` y, si quieres, subir versión (`VERSION_APP` en `PantallaAjustes.jsx`) y publicar.
4. Después: IA de reserva con Groq (aprobada).

## Para comprobar en el ordenador

- Servidor de desarrollo: `npx vite --port 5175`.
- Capturas del diseño nuevo: `node scripts/capturas.mjs http://localhost:5175/ docs/despues`.
- Prueba de modelos con tu clave (en `.env`): `node scripts/probar-modelos.mjs`.
