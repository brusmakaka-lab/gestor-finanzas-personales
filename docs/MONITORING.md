# Monitor HTTP opcional

Estado: configuración preparada; no se ha creado un monitor en una cuenta externa.

## Configuración en Cron-job.org

En una cuenta propia de [Cron-job.org](https://cron-job.org/), crea un trabajo con estos valores:

| Campo | Valor |
| --- | --- |
| Nombre | Gestor de Finanzas · API |
| URL | `https://gestor-finanzas-personales-api.onrender.com/api/health` |
| Método | `GET` |
| Frecuencia | Cada 14 minutos |
| Autenticación | Ninguna |
| Cuerpo y cabeceras especiales | Ninguno |
| Respuesta correcta | HTTP `200` |

Si la interfaz pide una expresión cron, `*/14 * * * *` tiene un intervalo máximo de 14 minutos: ejecuta en los minutos 0, 14, 28, 42 y 56 de cada hora. El último intervalo dura 4 minutos; para intervalos uniformes usa el selector de frecuencia del proveedor si lo ofrece. Utiliza la prueba manual y comprueba una respuesta `200` antes de habilitarlo. Las notificaciones por correo son opcionales y se configuran en tu propia cuenta.

`/api/health` comprueba HTTP sin consultar Neon en cada petición. `/api/ready` también consulta PostgreSQL; úsalo para diagnosticar disponibilidad completa cuando sea necesario. Ninguna de las dos rutas requiere JWT ni claves de base de datos.

## Límites

Render Free suspende servicios tras 15 minutos sin tráfico entrante y concede 750 horas gratuitas al mes, compartidas por los servicios del workspace. Mantener una sola instancia activa durante un mes de 31 días consume hasta 744 horas; otras instancias y las cuotas de tráfico o compilación comparten sus propios límites. Un monitor puede reducir los arranques en frío, pero no impide reinicios, incidencias o suspensiones por cuota.

No hay procesos de auto-ping dentro de la aplicación, tareas locales que dependan de mantener esta computadora encendida ni claves de monitoreo guardadas en el repositorio.

Fuentes: [Render Free](https://render.com/docs/free), [Cron-job.org](https://cron-job.org/en/), [documentación de la API de Cron-job.org](https://docs.cron-job.org/rest-api.html).
