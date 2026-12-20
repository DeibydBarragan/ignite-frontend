# Escucha en grupo

## Configurar un servidor

Selecciona el servidor de Discord, abre el menú de tu cuenta y pulsa **Administración del servidor**. El servicio comprueba el permiso de administrador de Discord. Cada servidor tiene sus propios ajustes y registro. El modo de desarrollador de Ignite no concede acceso.

En **General** puedes ver el número de canciones en cola, los oyentes y las acciones registradas. Los accesos a Soundboard y Comandos de voz abren sus vistas habituales, con sus permisos propios.

### Votación para saltar

El modo está desactivado al principio. Al activarlo se proponen el 50 % y un mínimo de dos votos. Se redondea el porcentaje hacia arriba y se utiliza el requisito más alto. Con cinco personas y esos ajustes hacen falta tres votos. Con una persona hacen falta dos, salvo que pueda saltar directamente.

- Solo cuentan las personas presentes en el canal del bot. Salir del canal retira el voto.
- El botón del reproductor, el botón de Discord, `/skip` y la orden de voz comparten la votación. Repetir un voto no aumenta el total.
- Puedes conceder el salto directo a los administradores y a quien pidió la canción. Ambas excepciones requieren estar en el canal.
- El cambio de canción y el guardado de reglas reinician los votos. El servicio rechaza los botones de votaciones anteriores.
- Quien debe votar puede encolar una canción. Reemplazar la pista activa, saltar a otra posición de la cola, volver a la anterior o buscar el último segundo requieren una excepción mientras se vota. Pausar, detener y buscar otra posición siguen disponibles.

## Equilibrar la cola

En **Cola de reproducción**, pulsa **Equilibrar cola**. El bot deja intacta la pista actual y alterna solicitantes en el orden en que aparecen. Por ejemplo, A1, A2, B1, C1 se convierten en A1, B1, C1, A2. Las canciones sin solicitante conocido comparten un grupo.

Es una acción puntual. **Deshacer** está disponible durante dos minutos, con la misma pista en reproducción y mientras las canciones reorganizadas sigan en el mismo orden relativo. Las nuevas conservan sus posiciones. Si alguien retira una canción, Ignite evita restaurar una lista obsoleta. El administrador puede reservar ambas acciones a administradores presentes en el canal.

## Registro de actividad

El registro privado conserva las últimas 100 acciones por servidor en el directorio de datos del servicio. Incluye la hora, el identificador del usuario, la acción y el nivel cuando se cambia el volumen. El nombre visible se obtiene de Discord al consultar el registro. No se guardan audios, búsquedas, mensajes, enlaces ni transcripciones en este registro.

Los ajustes y el registro se conservan al reiniciar. Las votaciones y el orden que permite deshacer son temporales. El reproductor recibe actualizaciones por eventos y vuelve a consultar el estado periódicamente. En servidores gestionados por otro proceso del bot, los cambios pueden tardar hasta la siguiente consulta.

## Comprobación en Discord

1. En un servidor de pruebas, usa dos cuentas humanas y el bot en el mismo canal. Añade dos canciones seguidas por persona.
2. Activa el 50 % y dos votos. Desactiva temporalmente las dos excepciones.
3. Vota en el panel y repite con la misma cuenta desde Discord. Debe mostrarse un voto. Vota con la segunda cuenta y comprueba que avanza una sola pista.
4. Prueba **Equilibrar cola**, añade otra canción y deshaz. Comprueba la conservación del orden y del tema añadido.
5. Revisa el registro como administrador y comprueba que una cuenta sin permisos no puede consultarlo. Restablece las preferencias previas.
