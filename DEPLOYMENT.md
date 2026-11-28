# Despliegue: Neon + Render + Vercel

La aplicación mantiene SQLite para desarrollo y usa PostgreSQL para producción. No hay que borrar `dev.db` ni el historial SQLite.

## Neon

Proyecto dedicado: `gestor-finanzas-personales` (`lingering-pine-14926569`), organización gratuita de Bruno, región AWS us-east-1.

- Rama de producción: `production`.
- Rama aislada de comprobación: `deployment-validation`.
- Base: `finanzas`.
- `DATABASE_URL`: conexión agrupada (`-pooler`) para la API.
- `DIRECT_URL`: conexión directa, sin `-pooler`, para migraciones.

Las URL con contraseña se configuran solo como variables del backend. No deben ponerse en Vercel ni en variables `VITE_*`. La migración PostgreSQL inicial crea `User`, `Transaction` y `Budget`, sus índices y relaciones. Se verificó primero en la rama aislada y después se aplicó en producción.

## Render gratuito

Servicio publicado: [gestor-finanzas-personales-api](https://gestor-finanzas-personales-api.onrender.com/api/health). Está vinculado a la rama `main` del repositorio de GitHub y tiene auto-deploy habilitado.

`render.yaml` declara el servicio y sus variables. En el dashboard, usando raíz `backend`, la configuración equivalente es:

| Campo          | Valor                                   |
| -------------- | --------------------------------------- |
| Runtime        | Node                                    |
| Plan           | Free                                    |
| Región         | Virginia                                |
| Root Directory | `backend`                               |
| Build Command  | `npm ci --include=dev && npm run build` |
| Start Command  | `npm run start:production`              |
| Health Check   | `/api/ready`                            |

Si el servicio se crea mediante una integración que no permite configurar Root Directory, los comandos equivalentes desde la raíz del repositorio son `cd backend && npm ci --include=dev && npm run build` y `cd backend && npm run start:production`.

Configurar `NODE_ENV=production`, `HOST=0.0.0.0`, `NODE_VERSION=24.13.1`, `DATABASE_URL`, `DIRECT_URL`, un `JWT_SECRET` aleatorio de al menos 32 caracteres y `CORS_ORIGINS` con el origen HTTPS exacto del frontend. Render suministra `PORT`; no es necesario fijarlo. El origen de esta instalación es `https://gestor-finanzas-personales-sepia.vercel.app`.

`start:production` aplica `prisma migrate deploy` antes de arrancar Express. En el plan Free no se depende de un pre-deploy command de pago. La API escucha en `0.0.0.0` y usa `PORT`; `/api/health` verifica HTTP y `/api/ready` también consulta PostgreSQL.

## Vercel

Proyecto: `gestor-finanzas-personales`, equipo `brusmakaka-labs-projects`.

- Root Directory: `frontend`.
- Framework: Vite.
- Install: `npm ci`.
- Build: `npm run build`.
- Output: `dist`.
- `VITE_API_URL`: `https://gestor-finanzas-personales-api.onrender.com/api`.

`frontend/vercel.json` dirige las rutas de React Router a `index.html`, por lo que abrir o recargar `/login`, `/register` o `/dashboard` funciona. Los archivos estáticos existentes conservan su resolución normal. La URL de API se incorpora durante la compilación: al cambiarla hay que desplegar una versión nueva.

El proyecto Vercel está conectado a `brusmakaka-lab/gestor-finanzas-personales` mediante la integración de GitHub, con raíz `frontend`. Los cambios en `main` generan despliegues de producción; el despliegue directo original queda en el historial. El repositorio se prepara como portafolio público con capturas reales y una cuenta demo de datos ficticios; sus credenciales están en el README y no dan acceso a otras cuentas.

La configuración opcional del monitor se detalla en [docs/MONITORING.md](docs/MONITORING.md). Crear el trabajo externo requiere una cuenta propia del proveedor; la guía no implica que el monitor esté activado.

## Verificación y límites del plan gratuito

Comprueba HTTPS, `/api/ready`, registro, login, persistencia de movimientos y presupuestos, CORS desde el dominio del frontend, descarga CSV, tema oscuro y recarga de una ruta protegida.

Render Free puede suspender la API por inactividad y tardar en responder a la primera petición. El cliente de producción admite hasta 90 segundos para esa primera conexión. Los registros se guardan en PostgreSQL, no en el disco efímero de Render. Los planes gratuitos tienen cuotas y no garantizan disponibilidad continua; no se habilitan recursos de pago ni se cambia el plan de la cuenta.

## Trabajo local

El `.env` local sigue usando SQLite. Ejecuta `npm run setup` en `backend` después de `npm ci` para generar el cliente SQLite. `npm start` y `npm run dev` conservan su uso local. Para crear nuevas migraciones, cambia los modelos equivalentes en los dos esquemas y genera un historial por motor; nunca ejecutes migraciones SQLite contra PostgreSQL.

Los archivos `.env*` con secretos, `generated`, `.vercel`, bases SQLite y `work/` están ignorados por Git. Solo las plantillas `.env.example` y `.env.production.example` están versionadas.

Fuentes oficiales: [puerto y host en Render](https://render.com/docs/web-services), [Render Free](https://render.com/docs/free), [Blueprints y pre-deploy](https://render.com/docs/blueprint-spec), [migraciones Prisma](https://www.prisma.io/docs/orm/v6/prisma-migrate/workflows/development-and-production), [reescrituras en Vercel](https://vercel.com/docs/routing/rewrites).
