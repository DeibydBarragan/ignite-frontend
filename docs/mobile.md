# Fase 8 · Aplicación y controles móviles

Desde la cuenta, abrir **Apariencia e instalación**. La selección de tema claro, oscuro o del sistema, los siete acentos, el modo compacto, el color de portada y las animaciones usan las preferencias existentes de la cuenta. El modo compacto comparte el ajuste de la biblioteca. El sistema puede reducir aún más el movimiento.

El reproductor calcula en el navegador el color dominante de una muestra de 32 × 32 píxeles. Si el proveedor impide leer la imagen, se conserva la portada difuminada. Con el ajuste desactivado, el reproductor mantiene el fondo del tema.

## Instalación

Abrir Ignite en HTTPS y tocar **Instalar aplicación**. Si el navegador no permite iniciar la instalación desde el panel, este muestra instrucciones. En Safari, usar Compartir y Añadir a pantalla de inicio. El navegador decide si ofrece la instalación y genera la pantalla inicial según la plataforma.

La aplicación instalada abre la raíz para recuperar la pestaña, la vista de música y el estado del reproductor mediante el almacenamiento existente. Los enlaces compartidos y los parámetros de acceso tienen prioridad. Las búsquedas y los formularios sin guardar no se conservan tras una recarga.

La caché de la aplicación conserva los iconos, la página sin conexión y recursos estáticos inmutables de Next.js. Excluye las respuestas de la API, las sesiones, las rutas de autenticación, el HTML del panel y los archivos multimedia. El bot debe estar conectado para controlar Discord.

El servicio de caché se registra solo en compilaciones de producción. Al detectar una nueva versión, la aplicación permite activarla desde Apariencia. Se recomienda guardar cualquier edición antes de confirmar. Si se cierran todas las pestañas, el navegador también puede activar la actualización. Se eliminan solo cachés anteriores del prefijo propio.

## Gestos

| Acción | Resultado |
|---|---|
| Deslizar una tarjeta a la derecha | Encolar una vez si el bot está disponible |
| Deslizar a la izquierda | Abrir las opciones de la canción |
| Mantener pulsado medio segundo | Abrir opciones. En Favoritos inicia la selección múltiple |
| Arrastrar el asa en la cola | Reordenar temas pendientes |
| Deslizar el reproductor minimizado hacia arriba | Expandir los controles |

Los botones siguen disponibles. Los gestos horizontales requieren al menos 52 píxeles de desplazamiento y predominio horizontal. El desplazamiento vertical y los controles internos quedan separados de las acciones de canción.

## Verificación

- Ejecutar `npm run typecheck`, `npm run lint`, `npm test` y `npm run test:e2e -- --workers=4`.
- Para probar el registro automático, la actualización y el modo sin conexión, compilar con `npm run build` y ejecutar la suite móvil con `IGNITE_E2E_BUILD=1`. Playwright usa un servidor local en el puerto 3178.
- En un dispositivo real, comprobar instalación en la pantalla de inicio, apertura, ajustes de accesibilidad y recuperación después de cerrar la aplicación. Verificar la interacción con el bot en un canal de prueba.
