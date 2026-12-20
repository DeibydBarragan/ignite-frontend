# Playlists de Ignite

En **Música → Playlists** puedes crear una lista privada vacía o importar una lista pública de YouTube o Spotify. Las listas personales también aparecen en Inicio y en Mis favoritos. El editor y la biblioteca funcionan sin el bot cuando la sesión y Supabase están disponibles.

## Editar y reproducir

- **Añadir canciones** permite seleccionar varios favoritos y buscar en YouTube. También puedes usar **Añadir a playlist** desde el menú de una canción o de una selección en favoritos.
- **Editar** cambia nombre y descripción, permite quitar canciones y guarda el orden al arrastrar o pulsar las flechas. Borra el filtro para volver a ordenar. Cancelar descarta el borrador.
- La duración suma los tiempos conocidos. El contador de canciones incluye las que no tienen duración.
- **Encolar todo** procesa la lista en orden e indica cuántas canciones llegaron a la cola. Necesitas conexión al bot y los permisos de voz habituales.
- Si alguien guarda una revisión más reciente desde otra sesión, vuelve a abrir la lista antes de editarla. La versión anterior no puede reemplazarla.

## Importar y sincronizar

| Opción | Resultado |
| --- | --- |
| Copia independiente | Lista personal que se puede editar sin consultar de nuevo al proveedor. |
| Sincronizada | Lista personal con una referencia al original. Pulsa **Sincronizar** para revisar los cambios. |
| Guardar solo enlace para Discord | Acceso al enlace original mediante el comando de playlists del bot. Conserva el funcionamiento de las antiguas listas externas. |

Al sincronizar, Ignite compara los identificadores actuales con los de la última revisión aceptada. Las novedades se añaden al final, respetando tu orden. Puedes conservar las canciones que el proveedor retiró o confirmar que también quieres quitarlas. Los cambios locales nunca se envían al proveedor. Si la respuesta es parcial, se omiten las bajas. Si falla o llega vacía, se conserva la copia anterior. Desvincular conserva las canciones e interrumpe futuras consultas.

## Compartir

Cada lista personal empieza como privada. En **Compartir** puedes generar un enlace para cualquier usuario autenticado con Discord o limitarlo a los miembros de tu servidor. Al abrir el enlace de servidor se vuelve a verificar que el propietario y el destinatario siguen siendo miembros. La consulta requiere un bot conectado y actualizado.

El enlace abre una vista de solo lectura. Guardar una copia crea otra lista privada e independiente. Reemplazar el enlace, revocarlo o eliminar la playlist impide consultas posteriores. Las copias y el contenido ya recibido siguen disponibles para quien los guardó.

## Generar un mix

Abre **Más opciones → Crear playlist desde esta canción**. Elige 10, 20, 30 o 50 canciones contando la base. La variedad favorece intérpretes distintos y la prioridad de audio oficial se estima por el título y el canal. Para Spotify se busca una coincidencia en YouTube. La vista previa muestra cuántas recomendaciones se encontraron. Solo se guarda la selección al confirmarla.

## Compatibilidad

Las listas personales viven en el campo JSON de `favorite_playlists` con las reglas privadas de la migración 003. La propiedad opcional `revision` controla escrituras concurrentes. La ausencia de `share` significa privada y la de `sync` significa independiente. Las listas externas anteriores permanecen en `user_playlists`.

La lectura compartida pasa por el servidor de Next.js y el servicio de música. El panel verifica la identidad de Discord asociada a la sesión. El bot consulta el enlace vigente y solo devuelve nombre, descripción y datos musicales. La generación consulta el endpoint de recomendaciones por vídeo sin iniciar una reproducción.
