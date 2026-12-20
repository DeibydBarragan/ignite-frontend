# Estadísticas e Ignite Wrapped

En Música → Inicio → Estadísticas, elegir el servidor desde la cabecera del panel. Las vistas de solicitudes, servidor y presencia usan la zona horaria del navegador. La selección anual permite abrir Ignite Wrapped, avanzar por sus tarjetas y volver atrás. «Este mes» muestra el resumen mensual. «Todo el historial» muestra los récords de los registros disponibles.

- **Mis solicitudes** cuenta las canciones que el usuario pidió y llegaron a sonar. Los minutos corresponden a lo emitido por el bot. Los registros antiguos sin tiempo medido quedan fuera del cálculo de minutos.
- **Servidor** incluye reproducción automática. El ranking de personas recoge solicitudes asociadas a cuentas. No revela quién estuvo en el canal.
- **Mi presencia** requiere activación explícita para cada servidor. El bot conserva localmente los últimos 10.000 registros individuales de esa cuenta en ese servidor. Los guarda al finalizar cada canción y los elimina al confirmar «Desactivar y borrar». El administrador del equipo tiene acceso al almacenamiento local. La presencia no garantiza que el audio haya sido escuchado.
- Los géneros se sugieren por coincidencias en los títulos. Los nombres de artistas pueden corresponder a canales. El gráfico muestra periodos con actividad. Las comparaciones usan el periodo natural anterior y el actual puede estar incompleto.

La ruta protegida `/api/music/guilds/{guildId}/stats` requiere un servicio que incluya la fase 7. El proxy verifica la identidad de Discord de la sesión de Supabase. No hay consultas directas al historial privado desde el navegador. Si falta el servicio, la vista permite reintentar sin habilitar la captura.

Pruebas específicas con `npm run test:e2e -- statistics-phase7.spec.ts` y `npm test`. Las pruebas de interfaz usan respuestas simuladas y cubren escritorio claro, móvil oscuro, selección de periodo, navegación anual y consentimiento.
