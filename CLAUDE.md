# Banco Digital Inteligente de Proyectos de Residencia Profesional

Instituto Tecnológico de Salina Cruz (ITSAL) · Hackathon **DISRUPTIC 2026**

## Resumen

Plataforma web para registrar, revisar, publicar y asignar proyectos de Residencia Profesional, tanto internos (propuestos por docentes) como externos (propuestos por organismos). Los estudiantes consultan un catálogo, reciben recomendaciones con IA y se postulan. Jefaturas y áreas administrativas aprueban y dan seguimiento. Al final se genera una constancia en PDF con folio y un código QR verificable.

**Objetivo de la demo:** un flujo completo de punta a punta que **nunca se rompa**, aunque no haya key de IA ni servidor SMTP configurados.

## Stack

| Capa | Tecnología |
|---|---|
| Backend (`server/`) | Node.js + Express (ESM), Prisma + SQLite, zod (validación) |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` |
| Archivos | `multer` (adjuntos en `server/uploads/`) |
| Documentos | `pdfkit` (PDF), `qrcode` (QR), `exceljs` (Excel) |
| Correo | `nodemailer` |
| IA | paquete `openai` con `baseURL` configurable (Gemini, Groq, DeepSeek, OpenRouter, etc.) |
| Frontend (`client/`) | React + Vite + Tailwind, React Router, Recharts (dashboard) |
| Raíz | `package.json` con `concurrently` para levantar ambos |

## Variables de entorno (`server/.env`)

Se versiona `server/.env.example`; `server/.env` nunca se sube.

```
DATABASE_URL="file:./dev.db"
JWT_SECRET=
PORT=4000
CLIENT_URL=http://localhost:5173
PUBLIC_BASE_URL=http://localhost:5173     # base de la URL del QR de verificación

AI_PROVIDER_URL=                          # p. ej. https://generativelanguage.googleapis.com/v1beta/openai/
AI_API_KEY=
AI_MODEL=

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
MAIL_FROM="Banco de Proyectos ITSAL <no-reply@itsal.edu.mx>"
```

**Regla:** la IA solo se llama desde el backend. Nunca se expone la key ni el proveedor al frontend.

## Roles

| Rol | Puede |
|---|---|
| `estudiante` | Ver catálogo, recibir recomendaciones, postularse, ver el estado de sus postulaciones |
| `docente` | Registrar proyectos internos, editarlos mientras estén en `registrado`, publicarlos, usar el asistente de redacción |
| `externo` | Registrar proyectos de su organismo, ver observaciones y estado |
| `jefatura` | Revisar en reunión de academia, aprobar o rechazar, asignar asesor y estudiantes, canalizar, ver dashboard |
| `vinculacion` | Revisar proyectos externos, recibir proyectos canalizados, ver dashboard |
| `division_estudios` | Validar proyectos externos (y publicarlos), ver dashboard y reportes |

## Estados de proyecto

`registrado` · `publicado` · `en_revision_academica` · `aprobado` · `asignado` · `canalizado` · `rechazado`

| De → A | Quién | Condición |
|---|---|---|
| `registrado` → `publicado` (interno) | docente autor, jefatura | — |
| `registrado` → `publicado` (externo) | division_estudios | `revisadoVinculacion` y `validadoDivision` en `true` |
| `publicado` → `en_revision_academica` | jefatura | — |
| `en_revision_academica` → `aprobado` | jefatura | — |
| `aprobado` → `asignado` | jefatura | asesor asignado y al menos un estudiante aceptado |
| `asignado` → `canalizado` | jefatura | solo internos (se canaliza a Gestión Tecnológica y Vinculación) |
| cualquier etapa de revisión → `rechazado` | quien revisa en esa etapa | observación obligatoria |

Las revisiones de Vinculación y División sobre proyectos externos **no son estados nuevos**: se guardan como banderas (`revisadoVinculacion`, `validadoDivision`) más un registro en `Revision`.

## Flujos

**Interno**
```
docente registra ─► publicado ─► estudiantes se postulan ─► jefatura: en_revision_academica
  ─► aprobado ─► asignado (asesor + estudiantes) ─► canalizado (Gestión Tecnológica y Vinculación)
```

**Externo**
```
organismo registra ─► Vinculación revisa ─► División de Estudios valida ─► publicado
  ─► estudiantes se postulan ─► en_revision_academica ─► aprobado ─► asignado
```

## Convenciones de código

- **Idioma:** identificadores técnicos (funciones, rutas, archivos) en inglés. Textos de la interfaz, mensajes de error y valores de dominio (roles, estados, carreras) en español.
- **Sin enums de Prisma:** SQLite no los soporta. Roles y estados son `String`, definidos una sola vez en `server/src/domain/constants.js` y validados con zod.
- **Una sola puerta para cambiar estado:** toda transición pasa por `projectWorkflow.transition()`. Esa función valida rol y estado, crea la `Revision`, actualiza el proyecto y dispara la notificación. Ningún otro código modifica `estado`. Las acciones disponibles para el usuario se calculan con `availableActions()` del mismo módulo, y el frontend solo dibuja los botones que recibe.
- **Folio:** `ITSAL-<año>-<consecutivo de 4 dígitos>` (p. ej. `ITSAL-2026-0001`), generado dentro de una transacción con la tabla `FolioCounter`.
- **API:** respuestas `{ data }` en éxito y `{ error: { message, details } }` en fallo. Hay un middleware central de errores. Las rutas validan la entrada con zod.
- **Servicios externos siempre con respaldo:**
  - IA → si falla, tarda más de ~8 s o no hay key, el recomendador usa `keywordFallback.js` y la respuesta indica `fuente: "respaldo"`. El asistente de redacción muestra un aviso amable y no bloquea el formulario.
  - Correo → sin SMTP se usa un transporte JSON que imprime en consola. Siempre se guarda una copia en la tabla `Notification`.
- **Frontend:** mobile-first con Tailwind. Componentes reutilizables en `client/src/components/`, páginas en `client/src/pages/`. Las llamadas a la API pasan por el wrapper de `client/src/api/`.
- **Comandos:** `npm run dev` (server + client), `npm run db:reset` (migrar + seed), `npm run build`, `npm test` (pruebas de backend con `node --test`).

## Estructura de carpetas

```
server/
  prisma/
    schema.prisma
    seed.js
  src/
    index.js, app.js
    config/env.js
    domain/constants.js            # roles, estados, carreras, transiciones
    middleware/ auth.js, roles.js, errors.js, upload.js
    routes/ auth, projects, applications, reviews, catalog, dashboard, reports, ai, verify
    services/
      projectWorkflow.js, folio.js, mailer.js, pdf.js, reports.js
      ai/ client.js, assistant.js, recommender.js, keywordFallback.js
  uploads/                         # adjuntos (no se versiona)
  test/
client/
  src/
    main.jsx, App.jsx
    api/
    context/AuthContext.jsx
    components/
    pages/
    hooks/
```

## Modelo de datos (resumen)

`User`, `Project`, `Attachment`, `Application` (única por estudiante y proyecto), `Revision` (historial y observaciones), `Notification`, `FolioCounter`, `Certificate` (código de verificación para el QR).

## Usuarios demo (seed)

NIP de las cuentas institucionales: `2026`. Contraseña de los externos: `Istmo2026` (definidos en `server/src/domain/demoAccounts.js`). Con `DEMO_MODE=true` el login muestra botones de acceso rápido.

| Rol | Identificador |
|---|---|
| estudiante | `L231020101` (Ana, TICS) … `L231020109`: Carlos (Electrónica), Luis (Gestión Empresarial), Sofía (Mecánica), María (Química), Diego (Ferroviaria), Fernanda (Acuicultura), Ricardo (Administración de Empresas), Jesús (Mecánica) |
| docente | `alfonso.escobar@`, `rosendo.rosales@`, `cayetano@`, `tomas@`, `margarita@`, `beatriz@`, `mario.guillermo@` + dominio institucional |
| jefatura | `jefatura.academica@salinacruz.tecnm.mx` |
| vinculacion | `vinculacion@salinacruz.tecnm.mx` |
| division_estudios | `division.estudios@salinacruz.tecnm.mx` |
| externo | `contacto@agroistmo.test`, `contacto@logisticaferroviaria.test` |

El seed crea 8 proyectos, uno o más en cada estado, avanzados con el mismo `projectWorkflow` que usa la API. Las postulaciones pasan por `services/applications.js`, así que respetan la regla de carrera.

## Autenticación y acceso

- **Estudiantes:** matrícula (`L231020101`, `231020101` o `L231020101@salinacruz.tecnm.mx`) y NIP de 4 dígitos.
- **Docentes y personal:** correo institucional y NIP de 4 dígitos.
- **Organismos externos:** su correo y contraseña de al menos 8 caracteres.
- Reglas en `server/src/services/credentials.js`. NIP y contraseña se guardan con bcrypt. 5 fallos bloquean la cuenta 15 minutos; 20 fallos desde una IP la bloquean 15 minutos (en memoria). El error de credenciales es siempre "Credenciales incorrectas.".
- `app.set('trust proxy', 'loopback')` y el proxy de Vite con `xfwd: true` hacen que `req.ip` sea la IP real del cliente.
- **Públicas:** `GET /api/catalog`, `GET /api/projects/:id` (solo proyectos publicados; sin historial ni postulaciones) y `GET /api/meta`. Usan `optionalAuth`. Todo lo demás usa `requireAuth`.
- **Regla de carrera:** un estudiante solo ve en el catálogo los proyectos de su carrera y la API rechaza (403) postulaciones a proyectos de otra carrera.
- **`DEMO_MODE=true`:** `GET /api/meta` incluye `cuentasDemo`. Sin la variable no se expone nada. En la Fase 3 también impedirá enviar correos reales.

### Iniciar sesión con Microsoft (Entra ID, OpenID Connect)

- **Variables:** `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT`, `MS_REDIRECT_URI`, `ALLOWED_EMAIL_DOMAIN`. Se leen con `microsoftConfig()` (`config/env.js`). Si falta cualquiera, `meta.loginMicrosoft` es `false`, el botón no aparece y `GET /api/auth/microsoft` responde 404.
- **Flujo** (`services/microsoftAuth.js`, `@azure/msal-node`): código de autorización con PKCE S256, `state` y `nonce`. Los tres viajan en la cookie `ms_oauth` (httpOnly, SameSite=Lax, path `/api/auth/microsoft`, 10 min), firmada con un secreto derivado de `JWT_SECRET` que no sirve como sesión.
- **Callback** (`GET /api/auth/microsoft/callback`):
  1. Valida el `state` y borra la cookie.
  2. MSAL canjea el código directamente en el endpoint de tokens (por TLS; MSAL-node no verifica la firma del `id_token`). El `nonce` **debe** pasarse a `acquireTokenByCode`: MSAL 7 lo compara con el claim del `id_token` y, si no se pasa, lanza `nonce_mismatch` siempre. `canjearCodigo` exige que el estado traiga `nonce`.
  3. El correo (`email` o `preferred_username`) debe terminar en `@ALLOWED_EMAIL_DOMAIN`.
  4. Busca al usuario por correo. Si no existe, solo se crea (rol `estudiante`, con matrícula, sin carrera) si el correo es `L+matrícula@dominio`; cualquier otro correo del dominio recibe `no_registrado`.
  5. Emite el mismo JWT que `/login` y redirige a `CLIENT_URL/login/microsoft#token=…`. El frontend guarda el token y lo borra de la URL.
- **Errores:** redirigen a `/login?error=<código>` (`dominio_no_permitido`, `no_registrado`, `sesion_expirada`, `microsoft_cancelado`, `microsoft_error`, `microsoft_no_configurado`); `LoginPage` los traduce.
- **Cuentas creadas por Microsoft:** su `passwordHash` es el bcrypt de un valor aleatorio, así que solo pueden entrar con Microsoft hasta que se les asigne un NIP. El bloqueo por NIP no aplica al login con Microsoft.
- **Completar perfil:** un estudiante sin carrera es enviado a `/completar-perfil` desde cualquier ruta. `PATCH /api/auth/me/carrera` la registra una sola vez (409 si ya tiene carrera).
- **Requisitos de despliegue:**
  - `MS_REDIRECT_URI` debe estar registrado igual en Entra ID y ser del mismo sitio desde el que se abre el botón; si no, la cookie del `state` no llega al callback.
  - `CLIENT_URL` debe ser la URL pública del frontend.
  - `MS_TENANT` debe ser el ID del tenant del instituto, no `common`.

**Base de datos:** `npm run db:reset` hace `prisma db push` y corre el seed. El seed borra y recrea los datos, así que se puede repetir. No se usa `--force-reset`: si un cambio del schema exige borrar columnas, correr `npx prisma db push --force-reset` a mano dentro de `server/` (solo en desarrollo).

## Decisiones y supuestos

- **Carreras (nombres cortos, en `server/src/domain/constants.js`):** TICS, Mecánica, Electrónica, Química, Ferroviaria, Administración de Empresas, Gestión Empresarial, Acuicultura. La agrupación por departamento (`DEPARTAMENTO_CARRERAS`) es provisional.
- **Organismos externos:** en la Fase 1 sus cuentas vienen del seed. En la Fase 2 se agrega el auto-registro público.
- **Periodo** = semestre (`2026-1` de enero a junio, `2026-2` de julio a diciembre).
- **Campos del modelo:** los campos de dominio van en español (`titulo`, `estado`, `numEstudiantes`), igual que los valores de roles y estados.

## Checklist de módulos

### Fase 1 — Esqueleto y flujo interno mínimo
- [x] Monorepo: `package.json` raíz con `concurrently`, `server/` y `client/`
- [x] Prisma + SQLite: schema y seed (usuarios por rol, carreras, proyectos de ejemplo)
- [x] Auth JWT (login, `me`) y middleware de roles
- [x] `projectWorkflow` con tabla de transiciones y `Revision`
- [x] Registro de proyecto con folio único y todos los campos del formulario
- [x] Catálogo básico (búsqueda, carrera, área) y postulación del estudiante
- [x] Revisión de jefatura: aprobar, asignar asesor y estudiantes, canalizar
- [x] Historial de revisiones visible en el detalle
- [x] Layout responsivo con navegación por rol

### Fase 2 — Flujo externo, catálogo completo y adjuntos
- [ ] Registro de proyectos por organismo externo
- [ ] Auto-registro público de organismos externos (crear cuenta)
- [ ] Bandejas de Vinculación y División de Estudios
- [ ] Filtros: carrera, departamento, área, tipo, organismo, perfil
- [ ] Plazas disponibles y "Mis postulaciones"
- [ ] Adjuntos (multer, límite de tamaño, tipos permitidos)
- [ ] Observaciones obligatorias al rechazar

### Fase 3 — Notificaciones
- [ ] `mailer.js` con plantillas en español
- [ ] Envío en cada cambio de estado y de postulación
- [ ] Respaldo sin SMTP y vista "Notificaciones"

### Fase 4 — IA
- [ ] Cliente `openai` con `baseURL` configurable y timeout
- [ ] Asistente de redacción de propuestas
- [ ] Recomendador con porcentaje de afinidad y razones
- [ ] Respaldo por palabras clave y puntaje

### Fase 5 — Dashboard y reportes
- [ ] Indicadores por periodo, departamento, carrera y organismo
- [ ] Gráficas
- [ ] Exportación a Excel y PDF

### Fase 6 — Reto extra
- [ ] Constancia PDF con folio y QR
- [ ] Página pública `/verificar/:codigo`

### Fase 7 — Pulido para la demo
- [ ] Revisión en móvil (375 px), estados vacíos y de carga
- [ ] Seed final con datos creíbles
- [ ] Guion de demo y ensayo sin key de IA ni SMTP
