# V-rtice CRM

**V-rtice CRM** is a modern, bilingual (English / Spanish), full-stack Customer Relationship Management web application designed for commercial teams to manage accounts, contacts, sales pipelines, daily follow-up activities, bulk CSV migrations, dynamic regex-powered email templates, and scheduled email campaigns—backed by a relational **PostgreSQL** database, **Cloud Firestore** user profiles, and dual **Firebase Authentication** (**Local Email & Password** + **Google Sign-In**).

> **Technical Documentation (PDF):** Read or download the complete architecture, database, authentication, API, and email engine guide at [`docs/V-rtice_CRM_Technical_Documentation.pdf`](./docs/V-rtice_CRM_Technical_Documentation.pdf).

---

## Visual Overview

### Dual Authentication: Local Email/Password & Google Sign-In
Sign in or register locally using email and password—complete with password visibility toggle, client/server validation, and password recovery—or authenticate in one click with a **Google Account**. Switch between English (`EN`) and Spanish (`ES`) right from the authentication header.

![V-rtice CRM Local Sign-In and Google Authentication](./src/assets/images/vrtice_real_auth_signin.png)

#### Local Account Registration
New team members can create an account with their full name, optional company or team name, email address, and password—automatically provisioning a private user profile in **Cloud Firestore**.

![V-rtice CRM Local Account Registration](./src/assets/images/vrtice_real_auth_register.png)

### Executive Dashboard & 30-Day Conversion Funnel
Track active pipeline value, weighted forecast, closed-won revenue, win rate, and overdue tasks at a glance. Compare **Sales Volume by Stage** (with a Total vs. Weighted toggle) alongside a **30-Day Conversion Funnel** built with Recharts, and toggle languages on the fly between English (`EN`) and Spanish (`ES`) from the top bar.

![V-rtice CRM Executive Dashboard](./src/assets/images/vrtice_real_dashboard.png)

### Firestore User Profile Management
Every authenticated account—whether registered locally via Email/Password or signed in with Google—automatically syncs a private profile document in **Cloud Firestore** (`/users/{uid}`). Click the account card in the sidebar footer to inspect your sign-in method, membership date, and update your full name, company/team, and job title in real time.

![V-rtice CRM Firestore User Profile Modal](./src/assets/images/vrtice_real_profile_modal.png)

### Sales Pipeline (Drag-and-Drop Kanban & Table View)
Visualize every opportunity across pipeline stages (*Prospecting*, *Qualification*, *Proposal*, *Negotiation*, *Won*, and *Lost*), drag deals between columns with instant PostgreSQL persistence, or switch to a sortable tabular view with CSV export.

![V-rtice CRM Sales Pipeline Kanban Board](./src/assets/images/vrtice_real_pipeline.png)

### Contacts Directory & Bulk CSV Contact Importer
Browse decision-makers with instant, accent-insensitive search, inline match highlighting, status filtering, a 360° slide-over detail drawer, and one-click **Import CSV** / **Export CSV** controls.

![V-rtice CRM Contacts Directory](./src/assets/images/vrtice_real_contacts.png)

#### Floating Bulk CSV Import Modal (Contacts)
Migrate contacts in bulk from HubSpot, Salesforce, Pipedrive, or Excel. The floating modal explains the accepted CSV columns and format rules, provides a downloadable template, validates every row in real time before upload, detects duplicate emails, and can automatically create and link missing companies.

![V-rtice CRM Bulk Contact CSV Import Modal](./src/assets/images/vrtice_real_contacts_import.png)

### Companies Directory & Bulk CSV Company Importer
Manage client organizations, firmographics, linked contact counts, open pipeline volume, and annual revenue—complete with **Import CSV** and **Export CSV** actions.

![V-rtice CRM Companies Directory](./src/assets/images/vrtice_real_companies.png)

#### Floating Bulk CSV Import Modal (Companies)
Bulk-import company portfolios with built-in format instructions, a downloadable CSV template, bilingual column mapping, formatted currency/headcount parsing, strict website URL validation, and duplicate-name detection.

![V-rtice CRM Bulk Company CSV Import Modal](./src/assets/images/vrtice_real_companies_import.png)

### Bulk Promotional Email Campaigns & Scheduler
Design, segment, preview, and schedule mass promotional emails directly from the CRM, with configurable sender profiles, automated scheduled dispatch, and per-recipient delivery logs.

![V-rtice CRM Bulk Email Campaigns and Scheduler](./src/assets/images/vrtice_real_campaigns.png)

### Dynamic Commercial Email Templates (Regex Personalization Engine)
Create, edit, categorize, and reuse dynamic email templates that accept regular-expression placeholders (`{{field}}` and `{{field|fallback}}`) for contact and company attributes—pre-loaded with 6 commercial starter templates and a live contact preview.

![V-rtice CRM Dynamic Commercial Email Templates](./src/assets/images/vrtice_real_templates.png)

---

## Key Features

### 1. Dual Authentication & Firestore User Profiles
- **Local Registration & Login (Email & Password)**: Create accounts directly inside V-rtice CRM with full name, optional company/team name, email, and 8+ character password validation backed by Firebase Authentication (`createUserWithEmailAndPassword` / `signInWithEmailAndPassword`).
- **Password Recovery**: Built-in "Forgot password?" workflow (`sendPasswordResetEmail`) with neutral anti-enumeration feedback.
- **Google Sign-In Preserved**: One-click Google popup authentication (`signInWithPopup`) remains available side-by-side with local email/password login.
- **Private Firestore Profiles (`/users/{uid}`)**: Automatically creates and syncs user profiles in Cloud Firestore on registration and login (`displayName`, `email`, `companyName`, `jobTitle`, `authProvider`, `photoUrl`, `createdAt`, `updatedAt`, `lastLoginAt`).
- **In-App Profile Editor**: Click the sidebar account card to view account metadata and update your name, company/team, and job title directly in Firestore (with Firebase Auth token refresh so backend records stay in sync).
- **Hardened Firestore Rules & Multi-User Isolation**: Every API route verifies Firebase ID tokens via `firebase-admin`, all PostgreSQL queries are strictly scoped to the authenticated user's ID, and Firestore enforces owner-only access with zero directory listing (`allow list: if false`).

### 2. Instant Bilingual Interface (EN / ES)
- **Header & Login Language Toggle**: Located right next to the data refresh button in the top-right header (and on the login screen), displaying the active language's ISO code (`EN` / `ES`) alongside the UK or Spain flag icon.
- **Full Localization**: Clicking the toggle immediately translates every view, authentication form, profile modal, navigation tab, chart tooltip, bulk CSV importer modal, dynamic template library, detail drawer, status label, CSV export header, and date/currency format, persisting your preference locally.

### 3. Executive Dashboard & Data Visualization
- **Real-Time KPI Cards**: Active pipeline value, probability-weighted forecast, closed-won revenue, win rate, and pending/overdue activity counters.
- **Sales Volume by Stage (`BarChart`)**: Interactive Recharts bar chart comparing total vs. probability-weighted revenue across every stage.
- **30-Day Conversion Funnel (`FunnelChart`)**: Tracks opportunity progression and conversion drop-off rates over the last 30 days.
- **Priority Feed**: Highlights upcoming meetings, calls, and closing opportunities directly on the overview screen.

### 4. Opportunity Pipeline Management
- **Interactive Kanban Board**: Drag and drop opportunities between stages with automatic probability updates and database synchronization.
- **Tabular Pipeline View**: Sortable table with stage badges, expected close dates, assigned company/contact links, quick editing, and CSV export.
- **Full CRUD Workflows**: Create, edit, and delete deals with strict server-side Zod validation.

### 5. Contacts & Companies Directory + Bulk CSV Import & Export
- **Real-Time Search Bar**: Instant, accent-insensitive filtering across both Contacts and Companies, featuring live result counts, clear-search controls, and visual highlight matching.
- **Structured Directory & 360° Detail Drawer**: Click any company, contact, or deal to inspect full profile metadata, linked records, and activity timeline without leaving your current view.
- **Bulk CSV Import for Contacts (`POST /api/contacts/import`)**:
  - Floating modal with clear format documentation, concrete CSV examples, and a one-click **Download CSV template** button (localized in Spanish or English).
  - Auto-detects comma (`,`), semicolon (`;`), or tab delimiters and maps both Spanish and English headers (`Nombre`/`First Name`, `Apellidos`/`Last Name`, `Nombre completo`/`Full Name`, `Correo`/`Email`, `Teléfono`/`Phone`, `Cargo`/`Job Title`, `Empresa`/`Company`, `Estado`/`Status`, `Origen`/`Source`, `Notas`/`Notes`).
  - Validates up to **500 rows / 2 MB** per batch in the browser before upload, showing live counts of total rows, ready-to-import rows, existing duplicates, and malformed rows with row numbers.
  - Optional toggles to **skip duplicate emails** and **automatically create & link missing companies**.
- **Bulk CSV Import for Companies (`POST /api/companies/import`)**:
  - Matching floating modal in the Companies section with format instructions, a downloadable CSV template, drag-and-drop / file picker, live preview table, and row-level error reporting.
  - Supports bilingual headers (`Empresa`/`Company`, `Sector`/`Industry`, `Estado`/`Status`, `Ciudad`/`City`, `País`/`Country`, `Teléfono`/`Phone`, `Sitio web`/`Website`, `Empleados`/`Employees`, `Facturación anual`/`Annual Revenue`, `Notas`/`Notes`) and round-trips files exported from V-rtice CRM.
  - Parses localized currency and numeric formats (e.g., `12.500.000 €` or `12,500,000`), enforces strict `http://` / `https://` URL validation, and lets you skip duplicate company names.
- **CSV Export**: Export filtered lists from Deals, Contacts, and Companies to UTF-8 CSV files with formula-injection neutralization.

### 6. Activities & Follow-Up Agenda
- **Multi-Type Activity Tracking**: Log calls, emails, meetings, and tasks linked to specific contacts, companies, or deals.
- **Status & Due-Date Filtering**: Quickly filter pending, completed, and all items by activity type, and mark tasks complete in a single click.

### 7. Bulk Promotional Email Campaigns, Dynamic Templates & Scheduler
- **Dynamic Email Templates Library (`/api/campaigns/templates`)**:
  - Dedicated **Dynamic Templates** tab inside **Campaigns** to create, edit, duplicate, filter by commercial category, delete, and apply reusable templates directly into a campaign in one click.
  - **6 Commercial Starter Templates** auto-seeded per workspace:
    1. *B2B Cold Prospecting* (`prospeccion`)
    2. *Client Consolidation & Quarterly Review* (`consolidacion`)
    3. *New Sales Channels & Partner Alliances* (`nuevos_canales`)
    4. *Cross-Sell / Upsell Expansion* (`expansion`)
    5. *Post-Demo / First Contact Follow-Up* (`prospeccion`)
    6. *Cold Lead & Paused Opportunity Reactivation* (`reactivacion`)
- **Regex Personalization Engine (`{{variable}}` & `{{variable|fallback}}`)**:
  - Powered by a linear-time, ReDoS-safe regular expression parser (`src/lib/templateEngine.ts`) shared across frontend previews and backend mass dispatch.
  - Supports **17 dynamic contact and linked company fields**: `{{nombre}}`, `{{apellidos}}`, `{{nombre_completo}}`, `{{correo}}`, `{{telefono}}`, `{{cargo}}`, `{{estado}}`, `{{origen}}`, `{{notas}}`, `{{empresa}}`, `{{sector}}`, `{{ciudad}}`, `{{pais}}`, `{{web}}`, `{{telefono_empresa}}`, `{{empleados}}`, and `{{facturacion}}`—including English aliases and dot-notation paths (e.g., `{{contacto.correo}}`, `{{contact.email}}`, `{{company.industry}}`).
  - Supports inline fallback values when a contact field is empty (e.g., `{{cargo|responsable del área}}`, `{{ciudad|su región}}`).
  - Built-in live token inspector flags recognized vs. unrecognized placeholders and renders an instant preview against real contacts from your CRM.
- **Campaign Composer & Audience Segmentation**: Target all clients, all contacts with email, qualified leads, contacted leads, or new contacts, with optional company industry filtering and custom CTA buttons.
- **Immediate & Scheduled Dispatch**: Send campaigns immediately or schedule them for a specific date and time via an automated background dispatcher.
- **Configurable Sender Settings & SMTP Support**: Customize sender name, reply-to email, signature, batch size, and unsubscribe footer per workspace. Sends real emails via **Nodemailer** when SMTP environment variables are configured, or runs transparently in recorded test mode when SMTP is omitted.
- **Delivery Reporting**: Inspect per-campaign metrics (total targeted, sent, failed, pending) and individual recipient delivery logs.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion |
| **Data Visualization** | Recharts (`BarChart`, `FunnelChart`, `ResponsiveContainer`) |
| **Backend** | Node.js, Express 4, Zod (schema validation) |
| **Relational Database & ORM** | PostgreSQL, `pg` (`pg.Pool` with idle-timeout, error handling & keep-alive tuning), Drizzle ORM, Drizzle Kit |
| **NoSQL User Profiles** | Cloud Firestore (`firebase/firestore`), `firebase-blueprint.json`, `firestore.rules` |
| **Authentication** | Firebase Auth (Email/Password + Google Sign-In) + Firebase Admin SDK (server ID token verification) |
| **Security Linting** | ESLint + `@firebase/eslint-plugin-security-rules` |
| **Email & Template Engine** | Nodemailer (SMTP) + linear-time Regex Template Engine + background campaign scheduler |

---

## Data Architecture

### Relational Database Schema (PostgreSQL)
Managed via Drizzle ORM in `src/db/schema.ts` across **9 relational tables**:
1. `users` — Authenticated workspace accounts synced from Firebase UID.
2. `companies` — Client accounts and firmographic data (supports bulk CSV import).
3. `contacts` — Individual contacts linked to companies (supports bulk CSV import).
4. `deals` — Sales opportunities with stage, value, probability, and close date.
5. `activities` — Calls, meetings, emails, and follow-up tasks.
6. `email_settings` — Per-user sender identity, reply-to address, and footer settings.
7. `email_campaigns` — Promotional campaigns, segmentation filters, and schedule metadata.
8. `campaign_recipients` — Per-recipient delivery status, timestamps, and error diagnostics.
9. `email_templates` — Reusable commercial email templates with category tags, dynamic regex variables, CTA configuration, and starter presets.

### Cloud Firestore Schema & Security Rules
Defined in `firebase-blueprint.json` and enforced by `firestore.rules`:
- **Collection `/users/{userId}` (`UserProfile`)**:
  - `uid` *(immutable)* — Matches `request.auth.uid` and the document path `{userId}`.
  - `email` — Matches `request.auth.token.email`.
  - `displayName` — 1–120 characters.
  - `companyName` — Optional, up to 160 characters.
  - `jobTitle` — Optional, up to 120 characters.
  - `authProvider` *(immutable)* — Strictly `"password"` or `"google"`.
  - `photoUrl` — Empty string or validated `https://` URL (max 500 characters).
  - `createdAt` *(immutable)*, `updatedAt`, `lastLoginAt` — Enforced against Firestore server timestamp (`request.time`).
- **Security Guarantees in `firestore.rules`**:
  - Global default-deny catch-all (`match /{document=**} { allow read, write: if false; }`).
  - Strict PII isolation: `get`, `create`, `update`, and `delete` are permitted **only** when `request.auth.uid == userId`.
  - `list` is explicitly denied (`allow list: if false;`) to prevent user directory enumeration.
  - Strict key allowlisting (`hasAll` / `hasOnly`) and action-based update gates (`isLoginSyncAction` and `isProfileUpdateAction`) block shadow fields and privilege escalation.
  - Verified with `@firebase/eslint-plugin-security-rules` (`eslint.config.mjs`) and documented against adversarial payloads in `security_spec.md`.

---

## Self-Hosting Installation Guide

Follow these steps to deploy **V-rtice CRM** on your own Linux server, VPS, or cloud VM.

### Prerequisites
- **Node.js 22+** (supports running `node server.ts` natively with type stripping; on Node.js 20, run with `npx tsx server.ts`).
- **npm** (included with Node.js).
- **PostgreSQL 15+** (local installation or managed service such as Cloud SQL, RDS, or Supabase).
- A **Firebase project** with:
  - **Authentication -> Google Sign-In** enabled
  - **Authentication -> Email/Password** enabled (for local registration & login)
  - **Cloud Firestore** database created
- *(Optional)* An **SMTP provider** (Postmark, SendGrid, Amazon SES, Resend, Brevo, or Google Workspace SMTP) for sending live promotional emails.

---

### Step 1: Clone the Repository & Install Dependencies

```bash
git clone <YOUR_REPOSITORY_URL> v-rtice-crm
cd v-rtice-crm
npm install
```

---

### Step 2: Create the PostgreSQL Database & Users

Connect to PostgreSQL as a superuser (`psql -U postgres`) and create the database along with an admin user (for schema migrations) and an application user (for runtime queries):

```sql
CREATE DATABASE v_rtice_crm;

CREATE USER vrtice_admin WITH PASSWORD 'CHANGE_ME_STRONG_ADMIN_PASSWORD';
CREATE USER vrtice_app WITH PASSWORD 'CHANGE_ME_STRONG_APP_PASSWORD';

GRANT ALL PRIVILEGES ON DATABASE v_rtice_crm TO vrtice_admin;

\c v_rtice_crm

GRANT ALL ON SCHEMA public TO vrtice_admin;
GRANT USAGE ON SCHEMA public TO vrtice_app;
ALTER DEFAULT PRIVILEGES FOR ROLE vrtice_admin IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO vrtice_app;
ALTER DEFAULT PRIVILEGES FOR ROLE vrtice_admin IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO vrtice_app;
```

---

### Step 3: Configure Firebase Authentication & Cloud Firestore

1. Open the [Firebase Console](https://console.firebase.google.com/) and create or select a project.
2. **Enable Authentication Providers**:
   - Go to **Authentication -> Sign-in method**.
   - Click **Add new provider** and enable **Google**.
   - Click **Add new provider** again, select **Email/Password**, enable the first toggle (**Email/Password**), and click **Save**.
3. **Authorize Domains**:
   - Under **Authentication -> Settings -> Authorized domains**, add your production domain (e.g., `crm.yourdomain.com`) and `localhost` for local testing.
4. **Create Cloud Firestore Database**:
   - Go to **Build -> Firestore Database** and create a database (note the database ID, e.g., `(default)` or a named database ID).
5. **Save Web App Config**:
   - Register a **Web App** in **Project Settings -> General** and save its configuration to `/firebase-applet-config.json` in the project root (including `firestoreDatabaseId`):

```json
{
  "projectId": "YOUR_FIREBASE_PROJECT_ID",
  "appId": "YOUR_FIREBASE_APP_ID",
  "apiKey": "YOUR_FIREBASE_WEB_API_KEY",
  "authDomain": "YOUR_FIREBASE_PROJECT_ID.firebaseapp.com",
  "firestoreDatabaseId": "(default)",
  "storageBucket": "YOUR_FIREBASE_PROJECT_ID.firebasestorage.app",
  "messagingSenderId": "YOUR_MESSAGING_SENDER_ID"
}
```

6. **Lint & Deploy Firestore Security Rules**:
   Validate `firestore.rules` locally and deploy them to your Firestore database using the Firebase CLI:

```bash
npx eslint firestore.rules
firebase deploy --only firestore:rules
```

7. **Backend Token Verification (Non-GCP Servers)**:
   In **Project Settings -> Service Accounts**, click **Generate new private key** to download a JSON credentials file. Store it securely outside your web root (e.g., `/etc/v-rtice-crm/firebase-service-account.json`) with restricted permissions (`chmod 600`) and reference it in `.env` via `GOOGLE_APPLICATION_CREDENTIALS`.

---

### Step 4: Configure Environment Variables

Create a `.env` file in the project root (never commit `.env` to Git):

```env
# Server
NODE_ENV=production
PORT=3000
APP_URL="https://crm.yourdomain.com"

# PostgreSQL Runtime Connection
SQL_HOST="127.0.0.1"
SQL_DB_NAME="v_rtice_crm"
SQL_USER="vrtice_app"
SQL_PASSWORD="CHANGE_ME_STRONG_APP_PASSWORD"

# PostgreSQL Admin Credentials (used only by Drizzle Kit migrations)
SQL_ADMIN_USER="vrtice_admin"
SQL_ADMIN_PASSWORD="CHANGE_ME_STRONG_ADMIN_PASSWORD"

# Firebase Admin SDK Credentials (required outside Google Cloud)
GOOGLE_APPLICATION_CREDENTIALS="/etc/v-rtice-crm/firebase-service-account.json"

# Optional SMTP Configuration for Live Bulk Email Campaigns
# If omitted, campaigns execute in safe dry-run mode and log all recipients.
SMTP_HOST="smtp.yourprovider.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="your-smtp-username"
SMTP_PASS="your-smtp-password"
SMTP_FROM="V-rtice CRM <noreply@yourdomain.com>"
```

---

### Step 5: Push the PostgreSQL Database Schema

Use Drizzle Kit to create all 9 relational tables and indexes in PostgreSQL:

```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
```

Verify that all tables exist (`users`, `companies`, `contacts`, `deals`, `activities`, `email_settings`, `email_campaigns`, `campaign_recipients`, `email_templates`).

---

### Step 6: Build & Run the Application

#### Local Development
Starts Express + Vite middleware together on port `3000`:

```bash
npm run dev
```

#### Production Build & Start
Build the optimized React frontend into `dist/` and launch the Express server:

```bash
npm run build
npm start
```

> **Note:** `npm start` executes `node server.ts` (requires Node.js 22.6+). If your server runs Node.js 20, start the production server using:
> ```bash
> NODE_ENV=production npx tsx server.ts
> ```

---

### Step 7: Keep Alive with PM2 & Reverse Proxy with Nginx (Recommended)

#### Process Management with PM2

```bash
npm install -g pm2
pm2 start server.ts --name v-rtice-crm --interpreter node --env production
pm2 save
pm2 startup
```

#### Nginx HTTPS Reverse Proxy Example

```nginx
server {
    listen 80;
    server_name crm.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable TLS with Let's Encrypt:

```bash
sudo certbot --nginx -d crm.yourdomain.com
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Express + Vite in development mode on port `3000` |
| `npm run build` | Compiles the production frontend bundle into `dist/` |
| `npm start` | Starts the Express production server (`node server.ts`) |
| `npm run lint` | Runs strict TypeScript type-checking (`tsc --noEmit`) |
| `npx eslint firestore.rules` | Audits `firestore.rules` with `@firebase/eslint-plugin-security-rules` |

---

## Production Security Checklist

- Serve the application exclusively over **HTTPS** behind Nginx, Caddy, or a managed load balancer.
- Never commit `.env` or Firebase service account JSON files to version control.
- Review and harden `firestore.rules` before sharing the application broadly, and re-run `npx eslint firestore.rules` after any schema update.
- Verify that both **Google** and **Email/Password** providers are properly configured under Firebase Authentication -> Sign-in method, and restrict Authorized Domains to your own hostnames.
- Restrict PostgreSQL access to localhost or a private VPC network and enforce SSL (`sslmode=require`) for remote databases.
- Configure **SPF, DKIM, and DMARC** DNS records on your sending domain before launching large promotional email campaigns.
- Schedule automated daily `pg_dump` backups for your PostgreSQL database.
