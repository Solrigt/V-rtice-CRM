# V-rtice CRM

**V-rtice CRM** is a modern, bilingual (English / Spanish), full-stack Customer Relationship Management web application designed for commercial teams to manage accounts, contacts, sales pipelines, daily follow-up activities, and scheduled bulk email campaigns—backed by a relational **PostgreSQL** database and **Firebase Authentication**.

---

## Visual Overview

### Executive Dashboard & 30-Day Conversion Funnel
Track active pipeline value, weighted forecast, closed-won revenue, win rate, and overdue tasks at a glance. Compare **Sales Volume by Stage** (with a Total vs. Weighted toggle) alongside a **30-Day Conversion Funnel** built with Recharts, and switch languages on the fly between English (`EN`) and Spanish (`ES`) right from the top header.

![V-rtice CRM Executive Dashboard](./src/assets/images/vrtice_dashboard_en_1795705785865.jpg)

### Sales Pipeline (Drag-and-Drop Kanban & Table View)
Visualize every opportunity across pipeline stages (*Prospecting*, *Qualification*, *Proposal*, *Negotiation*, *Won*, and *Lost*), drag deals between columns with instant PostgreSQL persistence, or switch to a sortable tabular view with CSV export.

![V-rtice CRM Sales Pipeline Kanban Board](./src/assets/images/vrtice_pipeline_en_1795705789493.jpg)

### Contacts & Companies Directory with Real-Time Search
Browse client organizations and decision-makers with instant, accent-insensitive name filtering, inline match highlighting, and a 360° slide-over detail drawer showing linked deals, contacts, and activity history.

![V-rtice CRM Contacts Directory](./src/assets/images/vrtice_contacts_en_1795705790323.jpg)

### Bulk Promotional Email Campaigns & Scheduler
Design, segment, preview, and schedule mass promotional emails for your clients directly from the CRM, with dynamic personalization variables, live recipient previews, configurable sender profiles, and per-recipient delivery logs.

![V-rtice CRM Bulk Email Campaigns and Scheduler](./src/assets/images/vrtice_campaigns_en_1795705791803.jpg)

---

## Key Features

### 1. Instant Bilingual Interface (EN / ES)
- **Header Language Toggle**: Located right next to the data refresh button in the top-right header (and on the login screen), displaying the active language's ISO code (`EN` / `ES`) alongside the UK or Spain flag icon.
- **Full Localization**: Clicking the button immediately translates every view, navigation tab, chart tooltip, form field, modal, drawer, status label, CSV export header, and date/currency format, persisting your preference locally.

### 2. Executive Dashboard & Data Visualization
- **Real-Time KPI Cards**: Active pipeline value, probability-weighted forecast, closed-won revenue, win rate, and pending/overdue activity counters.
- **Sales Volume by Stage (`BarChart`)**: Interactive Recharts bar chart comparing total vs. probability-weighted revenue across every stage.
- **30-Day Conversion Funnel (`FunnelChart`)**: Tracks opportunity progression and conversion drop-off rates over the last 30 days.
- **Priority Feed**: Highlights upcoming meetings, calls, and closing opportunities directly on the overview screen.

### 3. Opportunity Pipeline Management
- **Interactive Kanban Board**: Drag and drop opportunities between stages with automatic probability updates and database synchronization.
- **Tabular Pipeline View**: Sortable table with stage badges, expected close dates, assigned company/contact links, and quick editing.
- **Full CRUD Workflows**: Create, edit, and delete deals with strict server-side Zod validation.

### 4. Contacts & Companies Management
- **Real-Time Search Bar**: Instant, accent-insensitive filtering by name across both Contacts and Companies, featuring live result counts, clear-search controls, and visual highlight matching.
- **Structured Directory**: Store company industry, size, website, phone, location, and linked contacts with job titles, lead status, and contact details.
- **360° Detail Drawer**: Click any company, contact, or deal to inspect full profile metadata, linked records, and activity timeline without leaving your current view.

### 5. Activities & Follow-Up Agenda
- **Multi-Type Activity Tracking**: Log calls, emails, meetings, and tasks linked to specific contacts, companies, or deals.
- **Status & Due-Date Filtering**: Quickly filter pending, completed, and all items by activity type, and mark tasks complete in a single click.

### 6. Bulk Promotional Email Campaigns & Scheduler
- **Campaign Composer**: Build promotional announcements with subject lines, preview text, rich body content, and configurable CTA buttons.
- **Audience Segmentation**: Target all clients, all contacts with email, qualified leads, contacted leads, or new contacts, with optional company industry filtering.
- **Dynamic Personalization Variables**: Insert `{{nombre}}`, `{{apellidos}}`, `{{empresa}}`, and `{{cargo}}` tags that resolve per recipient with a real-time **Live Preview** panel.
- **Immediate & Scheduled Dispatch**: Send campaigns immediately or schedule them for a specific date and time via an automated background dispatcher.
- **Configurable Sender Settings & SMTP Support**: Customize sender name, reply-to email, signature, batch size, and unsubscribe footer per workspace. Sends real emails via **Nodemailer** when SMTP environment variables are configured, or runs transparently in recorded test mode when SMTP is omitted.
- **Delivery Reporting**: Inspect per-campaign metrics (total targeted, sent, failed, pending) and individual recipient delivery logs.

### 7. Authentication & Multi-User Isolation
- **Google Sign-In (Firebase Authentication)**: Verified on every API request using `firebase-admin` Bearer ID tokens.
- **Strict Tenant Isolation**: Every SQL query is scoped to the authenticated user's ID, ensuring each user's companies, contacts, deals, activities, and campaigns remain private.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion |
| **Data Visualization** | Recharts (`BarChart`, `FunnelChart`, `ResponsiveContainer`) |
| **Backend** | Node.js, Express 4, Zod (schema validation) |
| **Database & ORM** | PostgreSQL, `pg` (`pg.Pool`), Drizzle ORM, Drizzle Kit |
| **Authentication** | Firebase Auth (client SDK) + Firebase Admin SDK (server token verification) |
| **Email Engine** | Nodemailer (SMTP) + built-in background campaign scheduler |

### Relational Database Schema (PostgreSQL)
Managed via Drizzle ORM in `src/db/schema.ts`:
1. `users` — Authenticated workspace profiles synced from Firebase UID.
2. `companies` — Client accounts and firmographic data.
3. `contacts` — Individual contacts linked to companies.
4. `deals` — Sales opportunities with stage, value, probability, and close date.
5. `activities` — Calls, meetings, emails, and follow-up tasks.
6. `email_settings` — Per-user sender identity, reply-to address, and footer settings.
7. `email_campaigns` — Promotional campaigns, segmentation filters, and schedule metadata.
8. `campaign_recipients` — Per-recipient delivery status, timestamps, and error diagnostics.

---

## Self-Hosting Installation Guide

Follow these steps to deploy **V-rtice CRM** on your own Linux server, VPS, or cloud VM.

### Prerequisites
- **Node.js 22+** (supports running `node server.ts` natively with type stripping; on Node.js 20, run with `npx tsx server.ts`).
- **npm** (included with Node.js).
- **PostgreSQL 15+** (local installation or managed service such as Cloud SQL, RDS, or Supabase).
- A **Firebase project** with **Authentication -> Google Sign-In** enabled.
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

### Step 3: Configure Firebase Authentication

1. Open the [Firebase Console](https://console.firebase.google.com/) and create or select a project.
2. Go to **Authentication -> Sign-in method** and enable **Google**.
3. Under **Authentication -> Settings -> Authorized domains**, add your production domain (e.g., `crm.yourdomain.com`) and `localhost` for local testing.
4. Register a **Web App** in **Project Settings -> General** and save its configuration to `/firebase-applet-config.json` in the project root:

```json
{
  "projectId": "YOUR_FIREBASE_PROJECT_ID",
  "appId": "YOUR_FIREBASE_APP_ID",
  "apiKey": "YOUR_FIREBASE_WEB_API_KEY",
  "authDomain": "YOUR_FIREBASE_PROJECT_ID.firebaseapp.com",
  "storageBucket": "YOUR_FIREBASE_PROJECT_ID.firebasestorage.app",
  "messagingSenderId": "YOUR_MESSAGING_SENDER_ID"
}
```

5. **Backend Token Verification (Non-GCP Servers)**:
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

### Step 5: Push the Database Schema

Use Drizzle Kit to create all 8 relational tables and indexes in PostgreSQL:

```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
```

Verify that the tables exist (`users`, `companies`, `contacts`, `deals`, `activities`, `email_settings`, `email_campaigns`, `campaign_recipients`).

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

---

## Production Security Checklist

- Serve the application exclusively over **HTTPS** behind Nginx, Caddy, or a managed load balancer.
- Never commit `.env` or Firebase service account JSON files to version control.
- Restrict PostgreSQL access to localhost or a private VPC network and enforce SSL (`sslmode=require`) for remote databases.
- Configure **SPF, DKIM, and DMARC** DNS records on your sending domain before launching large promotional email campaigns.
- Schedule automated daily `pg_dump` backups for your PostgreSQL database.
