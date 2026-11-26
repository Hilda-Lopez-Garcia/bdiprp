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

Contraseña de todos: `demo2026`. La pantalla de login tiene botones de acceso rápido.

| Rol | Correo |
|---|---|
| estudiante | `estudiante@itsal.test` (Ana, ISC). También `carlos@`, `luis@`, `sofia@`, `maria@`, `diego@` |
| docente | `docente@itsal.test` (Laura), `roberto@itsal.test` |
| jefatura | `jefatura@itsal.test` |
| vinculacion | `vinculacion@itsal.test` |
| division_estudios | `division@itsal.test` |
| externo | `externo@itsal.test` (Agroindustrias del Istmo), `constructora@itsal.test` |

El seed crea 8 proyectos, uno o más en cada estado, avanzados con el mismo `projectWorkflow` que usa la API.

**Base de datos:** `npm run db:reset` hace `prisma db push` y corre el seed. El seed borra y recrea los datos, así que se puede repetir. No se usa `--force-reset`: si un cambio del schema exige borrar columnas, correr `npx prisma db push --force-reset` a mano dentro de `server/` (solo en desarrollo).

## Decisiones y supuestos

- **Carreras (lista provisional, se ajusta en `server/src/domain/constants.js`):** Ingeniería en Sistemas Computacionales, Ingeniería Industrial, Ingeniería Mecánica, Ingeniería Electromecánica, Ingeniería Química, Ingeniería en Gestión Empresarial, Ingeniería Civil, Arquitectura, Contador Público.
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
