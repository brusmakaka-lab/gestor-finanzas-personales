# Gestor de Finanzas Personales

Aplicación full-stack local en español para registrar ingresos y gastos. Incluye registro e inicio de sesión, balance, gráfico por categoría, búsqueda, filtros, edición y eliminación con confirmación. Diseño adaptable a escritorio y móvil con montos en pesos argentinos (ARS).

## Ubicación y requisitos

Proyecto creado en `E:/Codex/Proyectos/gestor-finanzas-personales-20251125`.

- Node.js 22.12 o posterior y npm. Verificado con Node.js 24.13.1.
- SQLite funciona sin instalar un servidor de base de datos.
- Dependencias instaladas, archivos `.env` configurados y migración inicial aplicada.

## Iniciar en esta computadora

Abre dos terminales de PowerShell.

Backend:

```powershell
cd E:/Codex/Proyectos/gestor-finanzas-personales-20251125/backend
npm run dev
```

Frontend:

```powershell
cd E:/Codex/Proyectos/gestor-finanzas-personales-20251125/frontend
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173). La API responde en [http://localhost:4000/api/health](http://localhost:4000/api/health). Detén cada servidor con `Ctrl+C`.

La base inicial está vacía: crea una cuenta desde la interfaz. Las cuentas y movimientos usados en las pruebas se eliminan automáticamente.

## Instalar desde una copia del código

En `backend`:

```powershell
npm ci
npm run setup
npm run dev
```

`setup` crea `.env` a partir de `.env.example` si falta, crea el archivo SQLite si todavía no existe, aplica las migraciones versionadas y genera Prisma Client. Conserva los datos existentes. La base local se guarda en `backend/prisma/dev.db`.

En otra terminal, dentro de `frontend`:

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

El comando `Copy-Item` solo es necesario si falta `.env`. El paquete entregado incluye los `.env` de desarrollo solicitados.

Para crear futuras migraciones de SQLite, edita `backend/prisma/schema.prisma` y ejecuta `npx prisma migrate dev --name nombre_del_cambio` desde `backend`. La migración inicial se creó con `npx prisma migrate dev --name init`.

## Stack y organización

```text
backend/
  prisma/schema.prisma
  prisma/migrations/
  src/controllers/auth.controller.js
  src/controllers/transaction.controller.js
  src/middlewares/auth.middleware.js
  src/routes/auth.routes.js
  src/routes/transaction.routes.js
  src/lib/
  src/config.js
  src/app.js
  src/index.js
  scripts/
  test/api.test.js
  .env.example
  package.json
frontend/
  src/components/Navbar.jsx
  src/components/TransactionForm.jsx
  src/components/TransactionList.jsx
  src/components/SummaryCards.jsx
  src/components/ExpenseChart.jsx
  src/components/AuthForm.jsx
  src/components/AuthLayout.jsx
  src/components/DeleteDialog.jsx
  src/context/AuthContext.jsx
  src/pages/Login.jsx
  src/pages/Register.jsx
  src/pages/Dashboard.jsx
  src/services/api.js
  src/lib/format.js
  src/App.jsx
  src/main.jsx
  src/index.css
  test/finanzas.spec.js
  .env.example
  package.json
```

Backend: Express 5, Prisma 6, SQLite, JWT, bcryptjs, cors y dotenv. Prisma y Prisma Client usan la misma versión fija; `overrides` fija las dependencias transitivas `effect` y `deepmerge-ts` a versiones corregidas. Frontend: React, Vite, Tailwind CSS 4 con el plugin oficial para Vite, React Router, Axios, Lucide React y Recharts. El gráfico se carga por separado para reducir el JavaScript inicial. Los archivos `package-lock.json` permiten reproducir la instalación con `npm ci`.

## API

Todas las solicitudes con cuerpo usan `Content-Type: application/json`. Las rutas protegidas requieren `Authorization: Bearer <token>`.

| Método | Ruta                                             | Comportamiento                                                      |
| ------ | ------------------------------------------------ | ------------------------------------------------------------------- |
| POST   | `/api/auth/register`                             | Recibe `name`, `email`, `password`; devuelve `{ token, user }`      |
| POST   | `/api/auth/login`                                | Recibe `email`, `password`; devuelve `{ token, user }`              |
| GET    | `/api/auth/me`                                   | Devuelve `{ user }` para restaurar la sesión                        |
| GET    | `/api/transactions`                              | Devuelve un array del usuario, ordenado por fecha e id descendentes |
| GET    | `/api/transactions?category=Comida&type=EXPENSE` | Combina filtros opcionales                                          |
| POST   | `/api/transactions`                              | Crea una transacción; respuesta 201                                 |
| PUT    | `/api/transactions/:id`                          | Actualiza los campos enviados de una transacción propia             |
| DELETE | `/api/transactions/:id`                          | Elimina una transacción propia; respuesta 204                       |
| GET    | `/api/health`                                    | Devuelve `{ "status": "ok" }`                                       |

Ejemplo de transacción:

```json
{
  "title": "Compra del supermercado",
  "amount": 1234.56,
  "type": "EXPENSE",
  "category": "Comida",
  "date": "2026-11-27"
}
```

Tipos: `INCOME`, `EXPENSE`. Categorías: Comida, Transporte, Vivienda, Ocio, Salario, Otros. Los importes son números positivos con hasta dos decimales y máximo 999.999.999. La API acepta fecha `YYYY-MM-DD` o ISO UTC; la interfaz muestra la fecha sin desplazarla por la zona horaria. Los resúmenes suman centavos enteros para evitar errores visibles de coma flotante, manteniendo el modelo `Float` solicitado.

El correo se normaliza en minúsculas, las contraseñas se hashean con bcrypt (12 rondas) y los tokens vencen a los 7 días. Las consultas y escrituras verifican el propietario. La API devuelve errores JSON y nunca devuelve el hash de contraseña. El frontend guarda el JWT en `localStorage`, lo agrega mediante Axios y valida la sesión con `/auth/me` al recargar. Los filtros de la interfaz actúan sobre la lista cargada; las tarjetas y el gráfico siempre muestran todo el historial.

## Variables de entorno

`backend/.env`:

```dotenv
DATABASE_URL="file:./dev.db"
JWT_SECRET="supersecreto123"
PORT=4000
CORS_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"
```

`frontend/.env`:

```dotenv
VITE_API_URL="http://localhost:4000/api"
```

El secreto incluido es el solicitado para desarrollo local. Antes de usar la aplicación fuera de este entorno, reemplázalo por un secreto aleatorio y configura los orígenes y HTTPS de ese despliegue. Si cambias el puerto del frontend, actualiza también `CORS_ORIGINS`.

## Cambiar a PostgreSQL

SQLite es el motor predeterminado. Para una instalación nueva en PostgreSQL:

1. Crea una base PostgreSQL y configura `DATABASE_URL` con `postgresql://usuario:clave@localhost:5432/finanzas?schema=public`.
2. Copia `backend/prisma/schema.prisma` a una carpeta nueva `backend/prisma-postgresql/schema.prisma` y reemplaza `provider = "sqlite"` por `provider = "postgresql"`. Así conservas el historial de SQLite.
3. Desde `backend`, ejecuta `npx prisma migrate dev --schema prisma-postgresql/schema.prisma --name init_postgresql` y `npx prisma generate --schema prisma-postgresql/schema.prisma`.
4. Inicia el backend normalmente. Para las siguientes migraciones y generaciones de PostgreSQL, usa siempre `--schema prisma-postgresql/schema.prisma`. `npm run setup` está preparado para el esquema SQLite predeterminado.

Las migraciones SQL de SQLite no se reutilizan en PostgreSQL. El cambio de motor no transfiere los registros existentes; conserva `prisma/dev.db` si necesitas exportarlos.

## Verificación

Backend:

```powershell
npm run check
npm test
npm audit
```

Las 10 pruebas de integración crean una base SQLite temporal en `backend/work/` y verifican hash de contraseñas, registro duplicado, credenciales, JWT vencido o alterado, CRUD, filtros, validación, persistencia, aislamiento entre usuarios, respuestas JSON y CORS.

Frontend:

```powershell
npm run build
npm run test:e2e
npm audit
```

La prueba E2E usa Google Chrome instalado. Inicia y detiene sus propios servidores en los puertos 4000 y 5173: deben estar libres antes de ejecutarla. Para ejecutarla en un equipo sin Chrome, instala Chrome o adapta `channel` en `frontend/playwright.config.js` al navegador disponible.

El recorrido real verifica registro, login, redirección de ruta protegida, alta de ingresos y gastos, resumen, gráfico, filtros combinados, búsqueda, edición, persistencia al recargar, vista móvil sin desbordamiento, confirmación de borrado y cierre de sesión. Guarda capturas en `work/qa/`. Crea y elimina únicamente su cuenta temporal de prueba.

Fuentes técnicas consultadas: [Tailwind con Vite](https://tailwindcss.com/docs/installation/using-vite), [Prisma Migrate 6](https://www.prisma.io/docs/orm/v6/prisma-migrate/getting-started), [limitaciones al cambiar de motor](https://www.prisma.io/docs/orm/v6/prisma-migrate/understanding-prisma-migrate/limitations-and-known-issues).
