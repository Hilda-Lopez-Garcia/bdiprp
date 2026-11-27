# Banco Digital Inteligente de Proyectos de Residencia Profesional (BDIPRP)

Prototipo funcional desarrollado para el **DISRUPTIC Hackathon 2026** en el **Instituto Tecnológico de Salina Cruz (ITSAL)**.

La plataforma conecta a docentes y organismos externos que registran proyectos de residencia profesional, a las jefaturas que los revisan y aprueban, y a los estudiantes que buscan el proyecto que mejor se ajusta a su perfil.

## Problema que resuelve

La asignación de proyectos de residencia profesional se hace de forma dispersa y manual. Este banco digital centraliza el registro, la revisión, la postulación y el seguimiento en un solo lugar, con avisos por correo y apoyo de inteligencia artificial.

## Funcionalidades

- **Catálogo público** de proyectos aprobados, consultable sin iniciar sesión.
- **Registro de proyectos** por docentes (internos) y organismos externos, con área, carrera y opción "Otro" para áreas no listadas.
- **Flujo de revisión y aprobación** por jefaturas de carrera, con folio por proyecto (formato `ITSAL-2026-0001`).
- **Postulación de estudiantes** a los proyectos del catálogo.
- **Inicio de sesión** con matrícula o correo institucional + NIP, y con **cuenta institucional de Microsoft** (Microsoft Entra ID, OpenID Connect).
- **Notificaciones por correo** a estudiantes, docentes y jefaturas en cada paso del flujo.
- **Asistente de IA** con respaldo por palabras clave cuando no hay proveedor configurado.
- **Constancias en PDF** con folio y código QR de verificación, y reportes en Excel.
- **Modo demo** con accesos rápidos por rol para presentaciones.
- **Modo nocturno** en la interfaz.

## Roles

| Rol | Qué hace |
| --- | --- |
| Estudiante | Consulta el catálogo y se postula a proyectos |
| Docente | Registra proyectos internos y es su asesor |
| Jefatura de departamento | Revisa, avanza y aprueba proyectos de su carrera |
| Organismo externo | Registra proyectos y propone asesor |
| Gestión Tecnológica y Vinculación | Seguimiento institucional |
| División de Estudios Profesionales | Seguimiento institucional |

## Tecnologías

**Frontend** (`client/`): React, Vite, Tailwind CSS.

**Backend** (`server/`): Node.js, Express 5, Prisma 6, JWT, bcryptjs, zod.

**Base de datos**: PostgreSQL (Neon).

**Integraciones**:
- Microsoft Entra ID con `@azure/msal-node` (inicio de sesión institucional).
- Brevo (correo transaccional).
- Proveedor de IA compatible con la API de OpenAI (paquete `openai` con `baseURL` configurable, por ejemplo Groq).
- `pdfkit` y `qrcode` (constancias), `exceljs` (reportes).

**Despliegue**: Render.

## Estructura

```
BDIPRP/
├── client/    # Aplicación React (Vite + Tailwind)
├── server/    # API Express + Prisma
└── package.json  # Workspaces y scripts de la raíz
```

## Requisitos

- Node.js 20 o superior
- npm
- Una base de datos PostgreSQL (por ejemplo, una cuenta gratuita en [Neon](https://neon.tech))

## Instalación y ejecución local

1. Clona el repositorio e instala las dependencias:

   ```bash
   git clone https://github.com/Hilda-Lopez-Garcia/bdiprp.git
   cd bdiprp
   npm install
   ```

2. Crea el archivo de variables de entorno a partir del ejemplo:

   ```bash
   cp server/.env.example server/.env
   ```

   En Windows (PowerShell): `Copy-Item server\.env.example server\.env`

3. Edita `server/.env` con tus valores (ver la sección siguiente).

4. Crea las tablas y carga los datos de prueba:

   ```bash
   npm run db:push -w server
   npm run db:seed -w server
   ```

5. Inicia el proyecto en modo desarrollo:

   ```bash
   npm run dev
   ```

6. Abre **http://localhost:5173**. El backend corre en el puerto `4000`.

> Importante: para probar el inicio de sesión con Microsoft abre siempre la app desde `http://localhost:5173`, no desde una IP de red. La cookie de verificación no llega si cambia el origen.

## Variables de entorno

Todas se definen en `server/.env`. **Nunca subas este archivo al repositorio.**

| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL |
| `JWT_SECRET` | Clave para firmar las sesiones |
| `PORT` | Puerto del backend (por defecto `4000`) |
| `CLIENT_URL` | URL desde la que se abre la app |
| `PUBLIC_BASE_URL` | Base de la URL a la que apunta el QR de verificación |
| `DEMO_MODE` | `true` muestra accesos rápidos por rol en el login |
| `INSTITUTIONAL_DOMAIN` | Dominio del correo institucional |
| `AI_PROVIDER_URL`, `AI_API_KEY`, `AI_MODEL` | Proveedor de IA compatible con OpenAI |
| `BREVO_API_KEY`, `MAIL_FROM`, `MAIL_FROM_NAME` | Envío de correos con Brevo |
| `MAIL_TEST_JEFES`, `MAIL_TEST_DOCENTES`, `MAIL_TEST_ESTUDIANTES` | Direcciones de prueba que reciben los correos en lugar de los reales |
| `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT`, `MS_REDIRECT_URI`, `ALLOWED_EMAIL_DOMAIN` | Inicio de sesión con Microsoft. Si falta alguna, el botón se oculta y la app sigue funcionando con matrícula y NIP |

## Inicio de sesión con Microsoft

1. En [entra.microsoft.com](https://entra.microsoft.com) registra una aplicación (Registros de aplicaciones → Nuevo registro) de **inquilino único**.
2. Agrega el URI de redirección (tipo **Web**):
   - Local: `http://localhost:5173/api/auth/microsoft/callback`
   - Producción: `https://TU-APP.onrender.com/api/auth/microsoft/callback`
3. Crea un secreto de cliente y guarda su **Valor** en `MS_CLIENT_SECRET`.
4. Define `MS_TENANT` con el Id. de directorio (inquilino) y `ALLOWED_EMAIL_DOMAIN` con el dominio institucional.

Reglas de acceso:
- Los correos de alumno (formato `L` + matrícula) se dan de alta automáticamente como estudiantes.
- Cualquier otro correo del dominio debe estar previamente registrado; si no, verá un mensaje para solicitar el alta a la jefatura.
- El rol siempre lo decide la base de datos, no Microsoft.

## Despliegue en Render

- **Build/Start**: `npm run db:push -w server && npm run start -w server`
- Define en el panel **Environment** de Render las mismas variables de `server/.env`, ajustando `CLIENT_URL`, `PUBLIC_BASE_URL` y `MS_REDIRECT_URI` a la URL pública.
- Registra la misma URI de redirección en Entra ID.
- Tras cambiar variables, usa **Save, rebuild, and deploy**.

## Seguridad

- Contraseñas y NIP con hash (`bcryptjs`); validación de entradas con `zod`.
- Sesiones con JWT; bloqueo temporal tras intentos fallidos de acceso.
- Inicio de sesión con Microsoft con `state` y PKCE, restringido al inquilino y dominio institucionales.
- Secretos fuera del repositorio (`.env` en `.gitignore`).

## Equipo

- _Nombre del equipo:_ 
- _Integrantes:_ 
- _Asesor:_ 

## Licencia

Proyecto académico desarrollado para el DISRUPTIC Hackathon 2026, ITSAL.
