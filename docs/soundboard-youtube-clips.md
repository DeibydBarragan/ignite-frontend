# Soundboard: clips de YouTube — fase 1

## Objetivo y recorrido

Una persona con sesión iniciada abre **Añadir sonido**, elige **Desde YouTube**, busca un video o pega su enlace, selecciona un resultado, fija inicio y fin, escucha el recorte, completa nombre, emoji, categoría y alcance, y confirma. El sonido aparece en el catálogo con un archivo reproducible en el navegador y en Discord. La opción actual de subir un archivo sigue disponible.

La búsqueda reutiliza `igniteApi.searchVideos` y el contrato de resultados `Song`. `ignite-music` consulta YouTube, extrae el audio y recorta el fragmento con su configuración existente de yt-dlp, proxy y PO token. `ignite-sound` recibe únicamente el MP3 terminado y lo almacena mediante su ruta de subida. El navegador no descarga ni transforma el video.

## Límites acordados para la implementación

| Campo | Regla |
| --- | --- |
| Fuente | Un video público de YouTube identificado por su ID de 11 caracteres. El frontend puede aceptar enlaces `youtube.com/watch` y `youtu.be`, pero envía solo el ID al servicio de recorte. No se aceptan playlists como fuente. |
| Duración de la fuente | Debe ser conocida y finita. Se rechazan directos y videos sin pista de audio. La duración se comprueba de nuevo en el servidor; los datos de búsqueda solo orientan la interfaz. |
| Inicio y fin | Segundos numéricos finitos, `startSeconds >= 0`, `endSeconds > startSeconds` y `endSeconds <= duración real del video`. |
| Duración del clip | De 1 a 30 segundos, incluidos. Los tiempos se guardan con precisión de décimas de segundo; la duración persistida puede redondearse a segundos para el catálogo actual. |
| Archivo final | MP3 generado y normalizado por el servidor; máximo 5 MB. El límite se comprueba después de generar el archivo. |
| Metadatos | Nombre de 1 a 60 caracteres después de recortar espacios; emoji opcional; categoría dentro de `memes`, `gaming`, `reactions`, `sfx`, `anime`; alcance `mine` o `all`. |
| Carga de trabajo | Una generación activa por usuario, dos generaciones simultáneas en el bot, 90 segundos por generación y 100 MB de archivos temporales como máximo. Las vistas previas sin guardar vencen a los 10 minutos. Estos valores se podrán configurar en el bot. |

El botón **Guardar sonido** permanece deshabilitado hasta que haya un video, un intervalo válido y una vista previa lista para guardar. Cambiar de video o de tiempos invalida la vista previa anterior.

## Contrato HTTP propuesto

El frontend usa rutas locales `/api/music/...` para consultar y generar clips. El BFF llama a `/api/v1/...` de `ignite-music` con el secreto de servicio. Estas rutas requieren sesión de usuario verificada en el BFF. Para las operaciones de escritura, el bot recibe el ID de Discord desde una cabecera construida por el BFF, nunca desde `userId` enviado por el navegador. La persistencia final se hace en `ignite-sound` mediante la subida del MP3 ya generado.

### Crear vista previa

`POST /api/music/soundboard/clips/youtube/previews` (fase de guardado pendiente)

```json
{
  "videoId": "dQw4w9WgXcQ",
  "startSeconds": 12.3,
  "endSeconds": 17.8
}
```

Respuesta `201`:

```json
{
  "previewId": "uuid-opaco",
  "duration": 5.5,
  "expiresAt": "2026-11-28T20:10:00.000Z",
  "audioUrl": "/api/music/soundboard/clips/youtube/previews/uuid-opaco/audio"
}
```

El servidor valida el ID, consulta metadatos de la fuente y comprueba el intervalo antes de extraer. La vista previa es el mismo MP3 temporal que se guardará. El identificador es opaco, está asociado al usuario y no expone rutas del sistema de archivos.

### Escuchar la vista previa

`GET /api/music/soundboard/clips/youtube/previews/{previewId}/audio` devuelve `audio/mpeg` con `Cache-Control: no-store`. Requiere la misma sesión y pertenencia de la vista previa. Si expiró, devuelve `410 PREVIEW_EXPIRED`. Esta ruta corresponde a una fase futura; la vista previa actual devuelve el MP3 directamente en el `POST`.

### Guardar el sonido

`POST /api/music/soundboard/clips/youtube` (fase de guardado pendiente)

```json
{
  "previewId": "uuid-opaco",
  "name": "Mi clip",
  "emoji": "🔊",
  "category": "memes",
  "scope": "mine"
}
```

Respuesta `201`: `{ "success": true, "sound": SoundboardTrack }`, con `hasFile: true`, `duration` real del clip y `uploadedBy` igual al usuario autenticado para `mine` o `null` para `all`. `ignite-music` entrega el MP3 terminado a la ruta de subida de `ignite-sound`; `ignite-sound` no consulta YouTube. Guardar consume la vista previa: un segundo intento con el mismo ID no crea otro sonido. El catálogo, el archivo y sus metadatos deben quedar consistentes; si falla el guardado, se elimina el archivo temporal y no aparece un sonido sin audio.

### Errores esperados

| Código | Situación |
| --- | --- |
| `INVALID_VIDEO` | ID o enlace no admitido. |
| `VIDEO_UNAVAILABLE` | Video privado, eliminado, restringido o sin audio. |
| `INVALID_RANGE` | Inicio, fin o duración del clip fuera de los límites. |
| `PREVIEW_EXPIRED` | Vista previa vencida o ya consumida. |
| `CLIP_TOO_LARGE` | El MP3 final supera 5 MB. |
| `EXTRACTION_FAILED` | Descarga, recorte o normalización fallida. |
| `CLIP_BUSY` | El usuario ya tiene una generación en curso o se alcanzó el límite global. |

Se usan `400` para datos inválidos, `401/403` para autenticación o pertenencia, `404/410` para recursos inexistentes o vencidos, `413` para tamaño excesivo, `429` para límites de trabajo y `502/503` para fallos del extractor o de la fuente. Los mensajes visibles al usuario estarán en español.

## Integración y dependencias detectadas

### Vista previa disponible durante la implementación

Mientras se construye el guardado con `previewId`, el editor usa `POST /api/music/soundboard/clips/youtube/preview` para recibir un MP3 temporal desde `ignite-music` y reproducirlo en el navegador cuando YouTube impide la reproducción incrustada. `GET /api/music/soundboard/clips/youtube/metadata?id=...` obtiene título y duración de enlaces pegados. Ambos endpoints requieren sesión verificada por el BFF. `ignite-sound` solo recibirá el MP3 final mediante su ruta de subida existente. Esta vista previa no crea un sonido ni conserva el archivo para guardarlo; el botón de guardar permanece deshabilitado hasta implementar esa fase.

- La búsqueda actual está en `igniteApi.searchVideos` y consulta al bot de música. Los resultados incluyen URL, duración y marca `isLive`; la extracción verifica esos datos por su cuenta.
- `AddSoundModal` hoy admite archivo opcional y `soundApi.uploadSound` envía `multipart/form-data` al bot de sonido. La nueva fuente usa rutas JSON y mantiene el flujo de archivo existente.
- `ignite-music` ya tiene yt-dlp, selección de proxy y PO token. Las rutas de consulta y extracción se implementan allí y se documentan en su `openapi.yaml`.
- La ruta BFF de música verifica la sesión para `soundboard/clips` y construye la identidad de Discord comprobada para sus operaciones de escritura.
- El soundboard distingue `mine` y `all` mediante `uploadedBy` y una preferencia local. Para clips nuevos, la propiedad real se fija en el servidor; el frontend sincroniza el resultado sin inventar un usuario alternativo.

## Criterios de aceptación de la fase 1

1. Quedan definidos los campos, límites, respuestas, errores y propiedad de las tres operaciones del clip.
2. El recorte que se escucha es el archivo que se guarda y puede reproducirse en Discord.
3. Una vista previa vencida, de otro usuario o consumida no puede crear un sonido.
4. El plan de implementación reconoce los cambios necesarios en `ignite-frontend`, `ignite-music` y `ignite-sound`.

Esta fase fija el contrato. La UI, los endpoints y la extracción se implementan en las fases siguientes.
