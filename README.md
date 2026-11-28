# Gestor de Finanzas Personales

Aplicación full-stack local en español para registrar ingresos y gastos. Incluye registro e inicio de sesión, balance, gráfico por categoría, búsqueda, filtros, edición y eliminación con confirmación, presupuestos mensuales con alertas, exportación CSV y modo oscuro persistente. Diseño adaptable a escritorio y móvil con montos en pesos argentinos (ARS).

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

Para crear futuras migraciones de SQLite, edita `backend/prisma-sqlite/schema.prisma` y ejecuta `npm run db:migrate -- --name nombre_del_cambio` desde `backend`. Mantén los modelos equivalentes en el esquema PostgreSQL (`backend/prisma/schema.prisma`). Una prueba verifica que ambos motores mantienen los mismos modelos.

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

## Presupuestos mensuales

La sección **Presupuestos del Mes** permite elegir un mes, definir límites por categoría y eliminarlos con confirmación. Cada usuario puede tener un único presupuesto por categoría, mes y año; un duplicado devuelve 409. Los límites son importes positivos con hasta dos decimales. Mes y año deben ser enteros entre 1–12 y 1970–9999, respectivamente.

| Método | Ruta                              | Comportamiento                                                                   |
| ------ | --------------------------------- | -------------------------------------------------------------------------------- |
| GET    | `/api/budgets`                    | Presupuestos propios del mes y año actuales                                      |
| GET    | `/api/budgets?month=11&year=2026` | Presupuestos propios del período elegido                                         |
| POST   | `/api/budgets`                    | Recibe `category`, `limitAmount`, `month`, `year`; crea un límite y devuelve 201 |
| DELETE | `/api/budgets/:id`                | Elimina un presupuesto propio; devuelve 204                                      |

Las barras suman exclusivamente los gastos de esa categoría en el mes y año seleccionados. Se actualizan al crear, editar o eliminar movimientos y no dependen de los filtros de la lista. Hasta el 80% se muestran verdes; al superar el 80% se muestran amarillas; al superar el 100% se muestran rojas con el importe excedido. Exactamente el 100% mantiene la advertencia amarilla. El progreso visual se limita al ancho de la barra, mientras el texto conserva el gasto real.

La migración SQLite `add_budgets` añade el modelo `Budget`, la relación con `User`, la restricción de unicidad y el índice por usuario y período. Está aplicada en la base local. En una copia recién descargada, `npm run setup` selecciona el esquema por `DATABASE_URL` y aplica sus migraciones sin borrar los movimientos existentes.

## Exportar a Excel

**Exportar CSV** descarga únicamente los movimientos que cumplen los filtros de tipo, categoría y búsqueda activos. El archivo contiene Fecha, Título, Categoría, Tipo y Monto; usa UTF-8 con BOM, separador `;` declarado mediante `sep=;`, finales de línea CRLF y coma decimal. Los títulos con comillas, separadores o saltos de línea se escapan; los textos que podrían interpretarse como fórmulas se exportan como texto. El botón se desactiva si no hay filas para exportar. Es un archivo CSV compatible con Excel, sin conversión a `.xlsx`.

## Modo oscuro

El botón de sol/luna de la barra de navegación alterna el tema. `frontend/tailwind.config.js` declara `darkMode: "class"` y se carga desde el CSS mediante `@config`, conservando Tailwind 4. `ThemeProvider` aplica la clase `dark` en `<html>` y guarda la preferencia en `localStorage` (`finanzas.theme.v1`). El tema se restaura antes del primer render y se sincroniza entre pestañas. Las pantallas de acceso, tarjetas, controles, gráfico, tabla, presupuestos y modales tienen estilos oscuros; no se necesitan nuevas variables de entorno ni dependencias.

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

## PostgreSQL y despliegue gratuito

El esquema principal `backend/prisma/schema.prisma` usa PostgreSQL. Sus migraciones están en `backend/prisma/migrations`. El esquema y las migraciones anteriores de SQLite se conservan en `backend/prisma-sqlite`; la base local sigue en `backend/prisma/dev.db`. `DATABASE_URL="file:./dev.db"` continúa funcionando sin servicios externos.

Los scripts `setup`, `db:migrate`, `db:deploy` y `db:generate` seleccionan el motor según `DATABASE_URL`. Los clientes Prisma se generan por separado en `backend/generated`, una carpeta ignorada por Git. Para PostgreSQL, `DATABASE_URL` contiene la conexión agrupada de Neon y `DIRECT_URL` la conexión directa de las migraciones.

El repositorio incluye `render.yaml` (servicio gratuito, generación del cliente y migraciones al arrancar) y `frontend/vercel.json` (Vite y redirección de las rutas de React Router). Consulta **[DEPLOYMENT.md](DEPLOYMENT.md)** para la configuración exacta y las comprobaciones de producción.

La migración PostgreSQL inicial crea los tres modelos desde cero. `migrate deploy` aplica ese SQL versionado; no genera tablas a partir de un esquema sin migraciones. Las cuentas y datos locales no se copian automáticamente a la base pública.

## Verificación

Backend:

```powershell
npm run check
npm test
npm audit
```

Las 18 pruebas del backend incluyen las 15 pruebas de integración en una base SQLite temporal, consistencia de ambos esquemas y validación de configuración de producción. El flujo de integración también admite `TEST_DATABASE_URL` y `TEST_DATABASE_DIRECT_URL` de una base PostgreSQL de pruebas aislada; elimina únicamente las cuentas que crea. No uses una base compartida para pruebas. Se verifican contraseñas, registro, credenciales, JWT, CRUD, filtros, validación, persistencia, aislamiento, JSON, CORS, disponibilidad de la base y presupuestos.

Frontend:

```powershell
npm run build
npm run test:unit
npm run test:e2e
npm audit
```

La prueba E2E usa Google Chrome instalado. Inicia y detiene sus propios servidores en los puertos 4000 y 5173: deben estar libres antes de ejecutarla. Para ejecutarla en un equipo sin Chrome, instala Chrome o adapta `channel` en `frontend/playwright.config.js` al navegador disponible.

Las 5 pruebas unitarias verifican el formato del CSV, acentos, escapes, protección de fórmulas, umbrales exactos de presupuestos y selección de gastos por categoría y período. Los dos recorridos reales en Chrome verifican el flujo original de autenticación y movimientos, más creación y eliminación de presupuestos, actualización inmediata de alertas, descarga del CSV filtrado y persistencia de ambos temas. También comprueban el modal oscuro y la vista móvil sin desbordamiento. Guardan capturas y un CSV en `work/qa/`. Crean y eliminan únicamente sus cuentas temporales de prueba.

Referencias de las mejoras: [modo oscuro de Tailwind](https://tailwindcss.com/docs/dark-mode), [CSV UTF-8 en Excel](https://support.microsoft.com/en-us/excel/opening-csv-utf-8-files-correctly-in-excel).

Fuentes técnicas consultadas: [Tailwind con Vite](https://tailwindcss.com/docs/installation/using-vite), [Prisma Migrate 6](https://www.prisma.io/docs/orm/v6/prisma-migrate/getting-started), [limitaciones al cambiar de motor](https://www.prisma.io/docs/orm/v6/prisma-migrate/understanding-prisma-migrate/limitations-and-known-issues).
