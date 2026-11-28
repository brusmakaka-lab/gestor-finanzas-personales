# Gestor de Finanzas Personales

Aplicación full-stack para registrar ingresos y gastos, visualizar hábitos de consumo y controlar presupuestos mensuales. Interfaz en español, adaptable a escritorio y móvil, con importes en pesos argentinos (ARS).

**[Abrir aplicación](https://gestor-finanzas-personales-sepia.vercel.app) · [Probar demo](https://gestor-finanzas-personales-sepia.vercel.app/login) · [Despliegue](DEPLOYMENT.md)**

## Cuenta demo

| Campo | Valor |
| --- | --- |
| Correo | `demo.portafolio@example.com` |
| Contraseña | `FinanzasDemo2026!` |

Contiene datos ficticios de ingresos, gastos y presupuestos. Es una cuenta pública y compartida: los cambios serán visibles para otros visitantes. Para registrar información personal, crea tu propia cuenta. La cuenta demo pertenece a producción y no se copia a la base local.

El backend usa Render Free; después de un período de inactividad, la primera solicitud puede tardar alrededor de un minuto. Los datos se conservan en PostgreSQL.

## Capturas

Capturas reales de la aplicación publicada, con datos ficticios de la demo.

| Modo claro | Modo oscuro |
| --- | --- |
| ![Resumen financiero, gráficos y presupuestos en modo claro](docs/screenshots/dashboard-claro.png) | ![Resumen financiero, gráficos y presupuestos en modo oscuro](docs/screenshots/dashboard-oscuro.png) |

## Funcionalidades

- Registro, inicio de sesión y restauración de sesión mediante JWT.
- Creación, edición y eliminación de ingresos y gastos, con validación y confirmaciones.
- Balance total, ingresos acumulados y gastos acumulados.
- Gráfico de dona con distribución de gastos por categoría.
- Búsqueda y filtros combinables por tipo y categoría.
- Presupuestos por mes y categoría: verde hasta el 80%, amarillo al superar el 80% y rojo al superar el 100%.
- CSV de los movimientos filtrados, compatible con Excel: UTF-8 con BOM, separador `;`, coma decimal, escapes y protección frente a fórmulas.
- Tema claro y oscuro persistente, sincronizado entre pestañas.
- Diseño responsive, estados vacíos y mensajes de error.

## Stack tecnológico

| Capa | Tecnologías |
| --- | --- |
| Frontend | React 19, Vite 7, Tailwind CSS 4, React Router DOM, Axios |
| Visualización | Recharts, Lucide React |
| Backend | Node.js, Express 5, Prisma ORM 6 |
| Seguridad | JWT, bcryptjs, validación de entradas, CORS |
| Datos | PostgreSQL en Neon para producción; SQLite para desarrollo |
| Despliegue | Vercel para frontend; Render para API |
| Verificación | Node.js Test Runner, Playwright y Chrome |

## Arquitectura

```mermaid
flowchart LR
    UI[React · Vercel] -->|HTTPS · Axios · JWT| API[Express · Render]
    API -->|Prisma ORM| DB[(PostgreSQL · Neon)]
```

El monorepo separa cliente y servidor. El backend organiza rutas, controladores, middleware de autenticación y acceso a datos. Cada operación de movimientos y presupuestos comprueba el usuario propietario.

```text
backend/
  prisma/           # Esquema y migraciones PostgreSQL
  prisma-sqlite/    # Esquema y migraciones SQLite
  src/
    controllers/
    middlewares/
    routes/
    lib/
  scripts/
  test/
frontend/
  src/
    components/
    context/
    pages/
    services/
    lib/
  test/             # Recorridos E2E
  unit/             # CSV y cálculo de presupuestos
docs/screenshots/
```

## Ejecutar localmente

Requisitos: **Node.js 22.12 o posterior** y npm. Verificado con Node.js 24.13.1. SQLite funciona sin instalar un servidor de base de datos.

Clona el repositorio y levanta el backend:

```powershell
git clone https://github.com/brusmakaka-lab/gestor-finanzas-personales.git
cd gestor-finanzas-personales/backend
npm ci
npm run setup
npm run dev
```

`setup` crea el `.env` local si falta, genera Prisma Client y aplica las migraciones SQLite sin borrar datos existentes. La base se guarda en `backend/prisma/dev.db`.

En otra terminal, desde la raíz del repositorio:

```powershell
cd frontend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Abre **[http://localhost:5173](http://localhost:5173)**. La API local escucha en `http://localhost:4000/api`. Crea una cuenta local desde la interfaz.

Los `.env`, bases de datos, clientes generados y `node_modules` están excluidos de Git. Las plantillas incluyen valores de desarrollo; las credenciales de Neon y el secreto JWT de producción se configuran exclusivamente en el servidor.

## API

Las solicitudes con cuerpo usan JSON. Las rutas protegidas requieren `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/api/auth/register` | Crear una cuenta y obtener una sesión |
| POST | `/api/auth/login` | Iniciar sesión |
| GET | `/api/auth/me` | Obtener el usuario autenticado |
| GET / POST | `/api/transactions` | Listar o crear movimientos propios |
| PUT / DELETE | `/api/transactions/:id` | Editar o eliminar un movimiento propio |
| GET / POST | `/api/budgets` | Listar o crear presupuestos propios |
| DELETE | `/api/budgets/:id` | Eliminar un presupuesto propio |
| GET | `/api/health` | Comprobar disponibilidad HTTP |
| GET | `/api/ready` | Comprobar conexión con la base de datos |

Los movimientos admiten filtros `category` y `type`; los presupuestos, `month` y `year`. Categorías: Comida, Transporte, Vivienda, Ocio, Salario y Otros. Tipos: `INCOME` y `EXPENSE`.

Las contraseñas se hashean con bcrypt (12 rondas). Los JWT usan HS256, vencen a los siete días y se conservan en `localStorage`. La API restringe las operaciones al usuario autenticado y nunca devuelve el hash de contraseña. Los presupuestos son únicos por usuario, categoría, mes y año.

## Pruebas y compilación

Desde `backend`:

```powershell
npm run check
npm test
```

Desde `frontend`:

```powershell
npm run test:unit
npm run build
npm run test:e2e
```

La suite contiene **18 pruebas de backend**, **5 pruebas unitarias de frontend** y **2 recorridos E2E**. Cubre autenticación, aislamiento entre usuarios, CRUD, filtros, validación, persistencia, presupuestos, CSV y temas. El backend usa SQLite temporal en las pruebas; también admite PostgreSQL aislado con `TEST_DATABASE_URL` y `TEST_DATABASE_DIRECT_URL`.

Los E2E necesitan Chrome instalado y los puertos 4000 y 5173 libres. Playwright administra sus servidores y elimina las cuentas temporales. El despliegue publicado también se verificó desde un navegador real: registro, movimientos, persistencia, CORS, presupuestos, CSV y modo oscuro.

## Despliegue y monitoreo

Consulta [DEPLOYMENT.md](DEPLOYMENT.md) para variables, migraciones y configuración de Render y Vercel. El frontend se compila desde `frontend`; la API aplica las migraciones PostgreSQL antes de arrancar. Los historiales SQLite y PostgreSQL se mantienen separados.

La configuración opcional de un monitor HTTP está en [docs/MONITORING.md](docs/MONITORING.md). El tráfico periódico consume horas gratuitas y no garantiza disponibilidad continua.

## Autor

Desarrollado por [brusmakaka-lab](https://github.com/brusmakaka-lab).
