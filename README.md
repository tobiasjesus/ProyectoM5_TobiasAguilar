# El Vestuario Deportes — E-commerce (PI M5 · Henry)

SPA de e-commerce para una tienda de ropa deportiva (cliente ficticio: Patagonix Tech). Tiene una experiencia de **cliente** (catálogo, carrito, checkout, órdenes, reseñas) y un **panel de administración** (productos con imágenes en S3, gestión de órdenes en tiempo real, dashboard de ventas).

**Producción:** https://proyecto-m5-tobias-aguilar.vercel.app

**Stack:** React 18 · TypeScript (strict) · Vite · React Router 7 · Tailwind CSS v4 · Context API + `useReducer` · Firebase Auth + Firestore · AWS S3 (presigned URLs) · Vercel Serverless Functions · Recharts · Vitest + React Testing Library.

---

## Índice

1. [Funcionalidades](#funcionalidades)
2. [Instalación y ejecución local](#instalación-y-ejecución-local)
3. [Variables de entorno](#variables-de-entorno)
4. [Arquitectura](#arquitectura)
5. [Modelo de datos (Firestore)](#modelo-de-datos-firestore)
6. [Seguridad: reglas de Firestore](#seguridad-reglas-de-firestore)
7. [Flujo de subida de imágenes (S3)](#flujo-de-subida-de-imágenes-s3)
8. [Decisiones técnicas](#decisiones-técnicas)
9. [Tests](#tests)
10. [Deploy](#deploy)
11. [Limitaciones conocidas](#limitaciones-conocidas)
12. [Bitácora de uso de IA](#bitácora-de-uso-de-ia)

---

## Funcionalidades

### Cliente
- **Registro e inicio de sesión** con email/contraseña o Google (Firebase Auth). El perfil con el rol vive en `users/{uid}`.
- **Catálogo** con filtro por categoría (en la URL), búsqueda por nombre con debounce y paginación ("Cargar más", 12 por página).
- **Detalle de producto** con stock disponible y botón "Agregar al carrito" que respeta el stock.
- **Carrito** (Context + `useReducer`) persistido en `localStorage`; total siempre recalculado; se vacía al cerrar sesión.
- **Checkout** que revalida precios y stock contra Firestore antes de confirmar, con protección contra doble click y creación de orden **idempotente**.
- **Mis órdenes** e historial con detalle (los ítems guardan el precio al momento de la compra).
- **Reseñas** (extra credit): 1 a 5 estrellas + comentario, solo para quien compró el producto, una por usuario, con promedio calculado en el servidor.

### Administrador (`/admin`)
- **Productos:** listado con búsqueda, alta, edición y baja (con confirmación); validación de formularios; subida de imagen a **S3** mediante URL prefirmada.
- **Órdenes:** listado **en tiempo real** (`onSnapshot`), filtro por estado y cambios de estado según una máquina de estados (`pending → processing → completed`, o `cancelled`).
- **Dashboard** (extra credit): ventas totales, cantidad de órdenes, ticket promedio, pendientes, ventas de los últimos 14 días, órdenes por estado y top 5 de productos (las canceladas no suman ventas).
- **Moderación de reseñas:** el admin puede eliminar cualquier reseña.

### Extra credits implementados
| # | Extra credit | Dónde |
|---|---|---|
| EC1 | Dashboard de ventas con gráficos | `src/pages/admin/AdminDashboardPage.tsx`, `src/utils/dashboard.ts` |
| EC3 | Reviews y ratings | `src/components/review/`, `src/services/reviewService.ts`, reglas en `firestore.rules` |

---

## Instalación y ejecución local

Requisitos: **Node.js 22+** (el seed usa `--env-file`) y una cuenta de Firebase.

```bash
git clone https://github.com/tobiasjesus/ProyectoM5_TobiasAguilar.git
cd ProyectoM5_TobiasAguilar
npm install
cp .env.example .env   # completar los valores (ver sección siguiente)
npm run dev            # http://localhost:5173
```

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo de Vite |
| `npm run build` | Chequeo de tipos (`tsc -b`) + build de producción |
| `npm run lint` | Linter (oxlint) |
| `npm test` | Tests (Vitest, una sola corrida) |
| `npm run test:watch` | Tests en modo watch |
| `npm run preview` | Sirve el build de producción |

### Configuración de Firebase (una sola vez)
1. Crear un proyecto en Firebase y habilitar **Authentication** (email/contraseña y Google) y **Firestore**.
2. Publicar las reglas de [`firestore.rules`](firestore.rules) en *Firestore → Reglas* (nunca usar "modo de prueba").
3. Crear los índices compuestos de [`firestore.indexes.json`](firestore.indexes.json) (el link del error de Firestore en consola también los crea).
4. Registrarse en la app y, desde la consola de Firestore, cambiar el `role` de ese usuario a `"admin"` (por diseño, nadie puede darse ese rol desde la app).
5. Cargar productos de ejemplo pasando por las reglas, con la cuenta admin:
   ```bash
   node --env-file=.env scripts/seed-products.ts
   ```

> `/api/presign` es una Vercel Function: con `npm run dev` no se ejecuta. Para probar la subida de imágenes en local se usa `vercel dev`, o se prueba en el deploy.

---

## Variables de entorno

Ver [`.env.example`](.env.example). **`.env` nunca se commitea.**

| Variable | Dónde se usa | ¿Pública? |
|---|---|---|
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Frontend (`import.meta.env`) | Sí. El prefijo `VITE_` hace que Vite las incluya en el bundle. Es configuración pública: la seguridad la dan las reglas de Firestore |
| `AWS_REGION`, `S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Solo `api/presign.ts` (`process.env`, servidor) | **No.** Sin prefijo `VITE_`: nunca llegan al navegador. Se cargan en Vercel → Settings → Environment Variables |
| `FIREBASE_PROJECT_ID` (opcional) | `api/presign.ts` para verificar el token; si no está, usa `VITE_FIREBASE_PROJECT_ID` | — |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Solo el script local de seed | **No.** Nunca se suben a Vercel |

---

## Arquitectura

```
src/
├── types/       Tipos de dominio (Product, Order, CartItem, Review…). Usan Date, no Timestamp.
├── services/    ÚNICA capa que toca Firebase / la API (auth, products, orders, reviews, upload)
│   └── converters/  FirestoreDataConverter: validan y convierten Timestamp ↔ Date
├── contexts/    Estado global: auth, products (catálogo), cart (Context + useReducer)
├── hooks/       useAuth, useCart, useProducts (guard hooks), useAsync, useDebounce, useAdminOrders
├── components/  UI reutilizable por dominio (ui, cart, product, order, review, admin, dashboard, routing)
├── pages/       Una por ruta; las de /admin se cargan con React.lazy
└── utils/       Funciones puras: validación, formato, checkout, dashboard, errores de Firestore
api/
└── presign.ts   Vercel Function: genera la URL prefirmada de S3 (solo admins)
```

**Regla de dependencias:** `pages → components → hooks/contexts → services → types`. Ningún componente importa Firebase directamente; si mañana cambia el backend, se cambia `services/`.

**Providers** (`src/contexts/AppProviders.tsx`): `BrowserRouter > AuthProvider > ProductsProvider > CartProvider`. El carrito va debajo de Auth porque necesita saber cuándo se cierra sesión para vaciarse.

**Rutas protegidas:** `ProtectedRoute` (requiere sesión) y `AdminRoute` (requiere `role: 'admin'`). Ambas esperan `loading` antes de decidir, para no expulsar a un usuario logueado mientras Firebase restaura la sesión. Ocultar links es solo UX: la protección real está en las reglas.

| Ruta | Acceso |
|---|---|
| `/`, `/products`, `/products/:id`, `/cart`, `/login`, `/signup` | Público |
| `/checkout`, `/checkout/success/:orderId`, `/orders`, `/orders/:id` | Usuario logueado |
| `/admin/products`, `/admin/products/new`, `/admin/products/:id/edit`, `/admin/orders`, `/admin/dashboard` | Admin |

---

## Modelo de datos (Firestore)

| Colección | Documento | Campos principales |
|---|---|---|
| `users/{uid}` | Perfil | `uid`, `email`, `displayName`, `role` (`customer` \| `admin`), `createdAt` |
| `products/{id}` | Producto | `name`, `nameLower` (para buscar), `description`, `price`, `stock`, `categoryId`, `imageUrl?`, `createdAt`, `updatedAt` |
| `products/{id}/reviews/{uid}` | Reseña (id = uid del autor → una por usuario) | `userId`, `userName`, `rating` (1-5), `comment`, `orderId` (prueba de compra), `createdAt`, `updatedAt` |
| `orders/{id}` | Orden | `userId`, `userEmail`, `items[]` (snapshot: `productId`, `name`, `priceAtPurchase`, `quantity`), `productIds[]`, `total`, `status`, `createdAt`, `updatedAt` |

**Índices compuestos** (`firestore.indexes.json`): productos por categoría + nombre; órdenes del usuario por fecha; órdenes por estado + fecha.

---

## Seguridad: reglas de Firestore

Archivo: [`firestore.rules`](firestore.rules). Todo lo no listado está denegado.

| Colección | Leer | Crear | Modificar | Borrar |
|---|---|---|---|---|
| `users` | El propio usuario o admin | El propio usuario, **solo con `role: 'customer'`** y su email del token | Nadie | Nadie |
| `products` | Todos | Admin (con validación de campos) | Admin (con validación) | Admin |
| `orders` | El dueño o admin | El propio usuario: `status: 'pending'`, 1–50 ítems, `total > 0`, campos exactos, fechas del servidor | Admin: solo `status` y `updatedAt`, y solo transiciones válidas | Nadie (historial) |
| `reviews` | Todos | Quien **compró** el producto (la regla lee la orden: es del usuario, incluye el producto y no está cancelada) | El autor: solo `rating` y `comment` | El autor o admin |

---

## Flujo de subida de imágenes (S3)

El navegador sube la imagen **directo a S3**, pero solo con un permiso temporal firmado por el servidor:

```
Admin (ProductForm)
  1. valida tipo (JPG/PNG/WEBP) y tamaño (≤ 5 MB)
  2. POST /api/presign  { contentType, size }   + Authorization: Bearer <ID token de Firebase>
        └─ Vercel Function:
           a. verifica la firma del token (jose + claves públicas de Google)
           b. confirma role 'admin' leyendo users/{uid} con el mismo token
           c. valida el body y genera la key en el servidor: products/<uuid>.<ext>
           d. firma un PUT a S3 que vence en 60 s
        ←─ { uploadUrl, publicUrl }
  3. PUT uploadUrl (mismo Content-Type) → S3
  4. guarda publicUrl en products/{id}.imageUrl
```

- Las credenciales de AWS **solo** existen en la Function (variables sin `VITE_`).
- El usuario IAM tiene únicamente `s3:PutObject` sobre `products/*` (mínimo privilegio).
- El bucket permite lectura pública solo de `products/*`; CORS solo acepta `PUT` desde el dominio de Vercel y `localhost:5173`.
- Respuestas de la API: `405` (método), `401` (sin token / inválido), `403` (no admin), `400` (body inválido), `500` (configuración faltante).

---

## Decisiones técnicas

| Decisión | Por qué |
|---|---|
| **React 18** y no 19 | Es la versión del curso; Vite instala 19 por defecto y se bajó explícitamente |
| **Context + `useReducer`** para el carrito | Muchas acciones relacionadas (agregar, quitar, cantidad, vaciar, sincronizar); el reducer es puro y testeable; el total se **deriva**, no se acumula |
| **Carrito en `localStorage`** | El requisito pide persistirlo en Context; sobrevive a recargas sin escrituras a Firestore. Se valida al leerlo (los datos pueden estar manipulados) y se vacía al cerrar sesión (computadora compartida) |
| **Búsqueda por prefijo** con `where >= / <= prefijo + ''` sobre `nameLower` | Firestore no tiene "contains"; `startAt/endAt` no se puede combinar con la paginación por cursor |
| **Cursor `{ nameLower, id }`** propio en vez de `DocumentSnapshot` | El context no depende de tipos del SDK; el id desempata nombres iguales |
| **Converters** con validación | Un documento incompleto no rompe la UI con `undefined`; las fechas se convierten a `Date` en un solo lugar |
| **Checkout idempotente** (id generado antes de escribir + `setDoc`) | Si falla la red y el usuario reintenta, no se duplica la orden |
| **Snapshot de ítems** en la orden (`priceAtPurchase`, `name`) | El historial no cambia si después se edita o borra el producto |
| **`serverTimestamp()`** | La hora la pone el servidor; las reglas exigen `== request.time` |
| **`onSnapshot`** en el admin de órdenes, `getDocs` en el catálogo | El admin necesita ver órdenes nuevas al instante; el catálogo no, y así se ahorran lecturas. El listener se cierra en el cleanup del `useEffect` |
| **Máquina de estados** de órdenes | Definida en `ORDER_STATUS_TRANSITIONS` (UI) y replicada en las reglas (`isValidTransition`) |
| **Presigned URL** con Vercel Function | El archivo no pasa por el servidor (límite de tamaño y costo) y las credenciales nunca llegan al navegador |
| **Reseñas en subcolección con id = uid** | Una reseña por usuario sin consultas extra; promedio con `average()`/`count()` en el servidor |
| **Code splitting** (`React.lazy` en `/admin`, chunks de `firebase` y `react`) | Un cliente no descarga el panel admin ni Recharts |
| **Tailwind v4** con tokens de marca (`@theme`) | Colores #EF8800 / #F29315 / negro / blanco. El naranja no tiene contraste AA sobre blanco: botones con texto negro y #A35600 para texto y barras |

---

## Tests

```bash
npm test
```

**73 tests** (Vitest + React Testing Library + jsdom). Firebase se reemplaza con mocks (`vi.mock`) para que los tests no dependan de la red.

| Área | Qué se prueba |
|---|---|
| Carrito | Reducer (cada acción, stock, inmutabilidad, decimales, sincronización), persistencia (JSON roto, datos inválidos, fechas), `useCart` (guard, vaciar al logout), `AddToCartButton` |
| Checkout | Detección de cambios de precio/stock, éxito, error + reintento con el **mismo id**, doble click |
| Admin | `ProductForm` (validación, envío), órdenes en tiempo real (`AdminOrdersPage` con suscripción simulada) |
| API | `/api/presign`: validación del body y de la key generada (entorno node) |
| Reseñas | Visitante, comprador, no comprador, publicación, moderación del admin, criterio de prueba de compra |
| Utils | Validaciones, formato de precios y fechas, estadísticas del dashboard |

---

## Deploy

- **Vercel** conectado a GitHub: cada push a `main` despliega automáticamente.
- `vercel.json` reescribe todas las rutas (excepto `/api/`) a `index.html`, para que recargar `/products/123` no dé 404 (SPA).
- Variables de entorno cargadas en Vercel: las `VITE_FIREBASE_*` y las de AWS.
- En Firebase Auth, el dominio de Vercel está en *Dominios autorizados* (necesario para el login con Google).

---

## Limitaciones conocidas

- **El stock no se descuenta al comprar.** Se valida al confirmar, pero descontarlo exigiría permitir que un cliente modifique productos (reglas mucho más complejas) o una transacción en el servidor (Cloud Functions, plan pago). El pago es simulado.
- **El carrito vive en el navegador** (`localStorage`): no se comparte entre dispositivos.
- **La búsqueda es por prefijo:** "rem" encuentra "Remera…", pero "dry" no encuentra "Remera Dry Fit".
- **Imágenes huérfanas:** al reemplazar o borrar un producto, la imagen anterior queda en S3 (borrarla requiere otra Function con permiso `DeleteObject`).
- **El promedio de reseñas** se muestra en el detalle, no en las tarjetas del catálogo (requeriría una consulta por producto o desnormalizar el promedio).
- Las órdenes creadas antes de las reseñas no guardan `productIds`, por eso no habilitan reseñas.

---

## Bitácora de uso de IA

Usé Claude (Claude Code) como tutor, revisor de código y asistente de implementación. Algunos usos concretos:

| # | Fecha | Uso | Qué propuso la IA | Mi criterio / decisión |
|---|---|---|---|---|
| 1 | 03/12 | **Análisis de requisitos** | Cruzar consigna, rúbrica, guía y clases. Detectó que Vite instala React 19 (el curso usa 18), que la búsqueda con `startAt/endAt` no se combina con la paginación, que las reglas de `users` del ejemplo rompían el registro y que los estados de orden eran contradictorios | Bajé a React 18, usé `where >= / <=` para buscar y definí 4 estados con transiciones. Descarté el carrito en la nube porque el requisito pide Context |
| 2 | 03/12 | **Validación de diseño** | Midió el contraste de #EF8800 sobre blanco: no cumple WCAG AA | Mantuve el naranja de marca en fondos y usé texto negro en botones y #A35600 para texto |
| 3 | 04/12 | **Verificación de configuración** | Probar Firebase con una lectura que **debía fallar** (`permission-denied`) | Entendí que ese error confirmaba a la vez el proyecto, las credenciales y las reglas cerradas |
| 4 | 04/12 | **Code review / debugging** | Encontró una race condition en el registro: el listener de auth corría antes de que existiera `users/{uid}` | Evaluamos 3 alternativas y elegí que el listener cree el perfil; descarté hacer `setUser` dentro de `signup` porque rompía la única fuente de verdad |
| 5 | 04/12 | **Problema de deploy** | Diagnosticó el 404 al recargar `/login` en Vercel (SPA) | Agregué el rewrite en `vercel.json` excluyendo `/api/` para no romper la Function |
| 6 | 07/12 | **Seguridad (S3)** | Diseñar el presign: verificar el token de Firebase y el rol en el servidor, key generada en el servidor, TTL de 60 s, IAM con solo `PutObject` | Acepté el diseño; quité `ContentLength` de la firma (podía dar 403) y validé el tamaño antes de firmar |
| 7 | 08/12 | **Testing en producción** | Al probar reseñas en producción, la UI mostraba el formulario con una orden que las reglas rechazaban | Corregí el cliente para usar el mismo criterio que las reglas: la validación del cliente es UX, la seguridad la dan las reglas |

**Cómo verifiqué lo generado:** build con TypeScript strict, linter, 73 tests automatizados y pruebas manuales en producción de cada flujo (catálogo, carrito, checkout, admin, S3, órdenes, reseñas, dashboard) documentadas en mi registro de aprendizaje.
