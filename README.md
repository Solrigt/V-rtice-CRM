# Vértice CRM

**Vértice CRM** es una aplicación web full-stack de gestión comercial B2B respaldada por una base de datos relacional **PostgreSQL** y autenticación mediante **Google Sign-In (Firebase Authentication)**. Permite administrar empresas, contactos, pipeline de oportunidades, agenda de actividades y campañas masivas de correo promocional con programación automática.

---

## Características principales

### 1. Resumen ejecutivo y analítica comercial
- **Indicadores clave (KPIs):** Pipeline activo, ingresos ganados, pronóstico ponderado por probabilidad y tasa de cierre.
- **Volumen de ventas por etapa (`Recharts`):** Gráfico de barras interactivo con selector entre **importe total** e **importe ponderado** y tooltips detallados por fase.
- **Embudo de conversión (últimos 30 días):** Gráfico de embudo (`FunnelChart`) que muestra el avance acumulado desde *Prospección* hasta *Ganada*, volumen por etapa y porcentaje de conversión neta.
- **Panel operativo:** Acceso directo a próximas actividades con completado en un clic, oportunidades prioritarias y resumen de cartera.
- **Datos de demostración:** Botón opcional al iniciar con una cuenta vacía para cargar empresas, contactos, oportunidades y actividades de prueba.

### 2. Pipeline de oportunidades (Kanban y Tabla)
- **Tablero Kanban interactivo:** 6 etapas comerciales (*Prospección*, *Calificación*, *Propuesta*, *Negociación*, *Ganada*, *Perdida*) con soporte de arrastrar y soltar (*drag & drop*) y actualización instantánea en PostgreSQL.
- **Vista Tabla:** Tabla ordenable por título, importe, probabilidad o fecha de cierre prevista, con cambio rápido de etapa.
- **Filtros y exportación:** Búsqueda instantánea, filtro por prioridad (*Alta*, *Media*, *Baja*) y exportación a CSV.

### 3. Directorios de Contactos y Empresas
- **Búsqueda en tiempo real:** Filtrado instantáneo por nombre insensible a mayúsculas y acentos, con resaltado de coincidencias, contador de resultados y limpieza rápida (`Escape` o botón de borrado).
- **Gestión completa (CRUD):** Creación, edición, filtrado por estado, ordenación por columnas y confirmación segura de borrado.
- **Fichas 360°:** Panel lateral detallado que conecta cada empresa con sus contactos, oportunidades y actividades, y permite registrar nuevos elementos ya vinculados.
- **Exportación CSV segura:** Descarga de contactos, empresas y oportunidades con neutralización de fórmulas para hojas de cálculo.

### 4. Agenda de actividades
- Registro y seguimiento de **llamadas, correos, reuniones, tareas y notas** vinculables a cualquier empresa, contacto u oportunidad.
- Detección automática de actividades vencidas, filtro por estado (*Pendientes*, *Completadas*, *Todas*) y tipo de actividad.

### 5. Campañas de correo masivo y envíos programados
- **Segmentación de clientes:** Envío dirigido a todos los clientes, todos los contactos con correo válido, prospectos calificados, contactos en seguimiento o nuevos, con filtro adicional por sector empresarial.
- **Editor con personalización dinámica:** Inserción de variables (`{{nombre}}`, `{{apellidos}}`, `{{empresa}}`, `{{cargo}}`), 3 estilos de plantilla (*Editorial limpio*, *Corporativo sobrio*, *Promoción destacada*) y botón de llamada a la acción (CTA).
- **Vista previa en tiempo real:** Previsualización personalizada con un contacto real del segmento seleccionado antes de enviar.
- **Programación y envío inmediato:** Guardar como borrador, enviar al instante o programar una fecha y hora futuras con despacho automático en el servidor.
- **Configuración persistente:** Remitente, correo de respuesta (*Reply-To*), firma corporativa, dirección postal, aviso de baja legal y tamaño de lote (1–100 destinatarios por lote).
- **Informe por destinatario:** Registro individual en PostgreSQL del estado de cada envío (*Enviado*, *Registrado en prueba* o *Error*) y fecha de entrega.
- **Entrega SMTP real (`Nodemailer`):** Envío directo a buzones externos al configurar variables SMTP en el servidor, o modo prueba automático mientras no se configuren credenciales SMTP.

### 6. Seguridad y arquitectura
- **Autenticación verificada en servidor:** Cada solicitud a `/api/*` valida el ID Token de Firebase mediante `firebase-admin`.
- **Aislamiento de datos por usuario:** Todas las tablas y relaciones están aisladas por `user_id`, validando la pertenencia de empresas, contactos y oportunidades en cada consulta.
- **Validación estricta:** Todos los endpoints validan tipos, rangos, fechas y URLs (`http:` / `https:`) mediante **Zod** y ejecutan consultas SQL parametrizadas a través de **Drizzle ORM**.

---

## Stack tecnológico

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Lucide React, Recharts
- **Backend:** Node.js, Express, TypeScript (`tsx`), Zod, Nodemailer
- **Base de datos:** PostgreSQL + Drizzle ORM + `pg` (connection pooling) + Drizzle Kit
- **Autenticación:** Firebase Authentication (Google Sign-In) + Firebase Admin SDK

---

## Guía de instalación en tu propio servidor (Self-Hosting)

### Requisitos previos
- **Node.js 22.x** o superior (o Node.js 20.x ejecutando el servidor con `tsx`)
- **PostgreSQL 15** o superior
- **Proyecto de Firebase** con **Authentication (Google Sign-In)** habilitado
- *(Opcional)* Cuenta o servidor **SMTP** (Google Workspace, Brevo, Postmark, Mailgun, Amazon SES, etc.) para el envío real de campañas masivas
- *(Recomendado en producción)* Proxy inverso con **HTTPS** (Nginx o Caddy) y gestor de procesos (**PM2** o **systemd**)

---

### Paso 1: Descargar el proyecto e instalar dependencias

```bash
git clone <URL_DE_TU_REPOSITORIO> vertice-crm
cd vertice-crm
npm install
```

---

### Paso 2: Crear la base de datos y usuarios en PostgreSQL

Accede a PostgreSQL (`sudo -u postgres psql`) y crea la base de datos junto con un usuario administrador (para migraciones) y un usuario de aplicación (para consultas en tiempo de ejecución):

```sql
CREATE DATABASE vertice_crm;

-- Usuario administrador para ejecutar migraciones con Drizzle Kit
CREATE USER vertice_admin WITH ENCRYPTED PASSWORD 'TU_PASSWORD_ADMIN_SEGURA';
ALTER DATABASE vertice_crm OWNER TO vertice_admin;

-- Usuario de aplicación con permisos de lectura/escritura
CREATE USER vertice_app WITH ENCRYPTED PASSWORD 'TU_PASSWORD_APP_SEGURA';
GRANT CONNECT ON DATABASE vertice_crm TO vertice_app;
```

Conéctate a `vertice_crm` (`\c vertice_crm`) y otorga los permisos del esquema `public`:

```sql
GRANT USAGE ON SCHEMA public TO vertice_app;
ALTER DEFAULT PRIVILEGES FOR ROLE vertice_admin IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO vertice_app;
ALTER DEFAULT PRIVILEGES FOR ROLE vertice_admin IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO vertice_app;
```

*(Nota: Si prefieres una configuración simplificada en un servidor privado, puedes usar el mismo usuario propietario tanto en `SQL_ADMIN_USER` como en `SQL_USER`.)*

---

### Paso 3: Configurar Firebase Authentication (Google Sign-In)

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. Ve a **Authentication → Sign-in method** y habilita el proveedor **Google**.
3. En **Authentication → Settings → Authorized domains**, añade el dominio de tu servidor (por ejemplo, `crm.tudominio.com` y `localhost` para pruebas).
4. En **Project Settings → General → Your apps**, registra una aplicación Web y copia su configuración en el archivo `firebase-applet-config.json` en la raíz del proyecto:

```json
{
  "projectId": "TU_FIREBASE_PROJECT_ID",
  "appId": "TU_FIREBASE_APP_ID",
  "apiKey": "TU_FIREBASE_API_KEY",
  "authDomain": "TU_FIREBASE_PROJECT_ID.firebaseapp.com",
  "storageBucket": "TU_FIREBASE_PROJECT_ID.firebasestorage.app",
  "messagingSenderId": "TU_MESSAGING_SENDER_ID"
}
```

5. **Verificación en el backend (`firebase-admin`):**
   - Si despliegas en un VPS tradicional fuera de Google Cloud, genera una clave de cuenta de servicio en **Project Settings → Service accounts → Generate new private key**, guárdala fuera del repositorio (por ejemplo `/etc/vertice-crm/firebase-sa.json` con permisos `chmod 600`) y define la variable `GOOGLE_APPLICATION_CREDENTIALS=/etc/vertice-crm/firebase-sa.json` en tu entorno.

---

### Paso 4: Configurar las variables de entorno (`.env`)

Crea un archivo `.env` en la raíz del proyecto (no lo subas a Git):

```env
# Servidor
NODE_ENV=production
PORT=3000
APP_URL="https://crm.tudominio.com"

# Base de datos PostgreSQL (conexión por objeto pg.Pool)
SQL_HOST="127.0.0.1"
SQL_DB_NAME="vertice_crm"
SQL_USER="vertice_app"
SQL_PASSWORD="TU_PASSWORD_APP_SEGURA"

# Credenciales administrativas (usadas solo por Drizzle Kit para migraciones)
SQL_ADMIN_USER="vertice_admin"
SQL_ADMIN_PASSWORD="TU_PASSWORD_ADMIN_SEGURA"

# Firebase Admin (necesario fuera de Google Cloud)
GOOGLE_APPLICATION_CREDENTIALS="/etc/vertice-crm/firebase-sa.json"

# SMTP para envío real de campañas promocionales (opcional)
SMTP_HOST="smtp.tuproveedor.com"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER="envios@tudominio.com"
SMTP_PASS="TU_CLAVE_SMTP"
SMTP_FROM="promociones@tudominio.com"
```

> Si tu PostgreSQL escucha en un puerto distinto al `5432`, ajusta el puerto en `src/db/index.ts` y `src/db/drizzle.config.ts`. Si utilizas SSL contra una base de datos externa gestionada (como RDS, Neon o Supabase), habilita `ssl: { rejectUnauthorized: true }` en la configuración del pool y en `src/db/drizzle.config.ts`.

---

### Paso 5: Crear las tablas SQL (Migración del esquema)

Ejecuta Drizzle Kit para crear todas las tablas (`users`, `companies`, `contacts`, `deals`, `activities`, `email_settings`, `email_campaigns`, `campaign_recipients`) y sus llaves foráneas:

```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
```

Si usas un usuario `vertice_app` separado y las tablas se crearon antes de los permisos por defecto, ejecuta en `psql` sobre `vertice_crm`:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO vertice_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO vertice_app;
```

---

### Paso 6: Compilar y ejecutar la aplicación

#### Modo desarrollo local
```bash
npm run dev
```
La aplicación estará disponible en `http://localhost:3000`.

#### Modo producción
1. Compila el frontend estático en `dist/`:
   ```bash
   npm run build
   ```
2. Inicia el servidor en producción:
   ```bash
   NODE_ENV=production npm start
   ```
   *(En Node.js 20.x puedes iniciar el servidor con `NODE_ENV=production npx tsx server.ts`.)*

---

### Paso 7: Mantener el servidor activo con PM2 y Nginx (Recomendado)

#### Proceso permanente con PM2
```bash
npm install -g pm2
pm2 start "npx tsx server.ts" --name vertice-crm --env production
pm2 save
pm2 startup
```

#### Proxy inverso Nginx con HTTPS
Ejemplo mínimo de bloque de servidor en `/etc/nginx/sites-available/vertice-crm`:

```nginx
server {
    listen 80;
    server_name crm.tudominio.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Habilita HTTPS con Certbot:
```bash
sudo certbot --nginx -d crm.tudominio.com
```

---

## Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor Express con Vite integrado en el puerto `3000`. |
| `npm run build` | Compila el frontend React/Vite para producción en `dist/`. |
| `npm start` | Ejecuta el servidor Express sirviendo la compilación de producción (`dist/`). |
| `npm run lint` | Ejecuta la verificación estricta de tipos TypeScript (`tsc --noEmit`). |
| `npx drizzle-kit push --config=src/db/drizzle.config.ts` | Sincroniza el esquema definido en `src/db/schema.ts` con PostgreSQL. |

---

## Recomendaciones para producción

- **HTTPS obligatorio:** Los navegadores bloquean el inicio de sesión emergente de Google si el dominio no usa TLS/HTTPS válido.
- **Protección de credenciales:** Mantén `.env` y la cuenta de servicio de Firebase fuera del control de versiones y con permisos de lectura restringidos al usuario del sistema.
- **Copias de seguridad:** Programa respaldos periódicos de PostgreSQL con `pg_dump` o snapshots gestionados de tu proveedor.
- **Reputación de envíos masivos:** Para campañas promocionales reales vía SMTP, configura correctamente los registros DNS **SPF**, **DKIM** y **DMARC** en tu dominio remitente.
