# Dual-Interface Entertainment Portal & Real-Time Sync Communication Hub

[![React 19](https://img.shields.io/badge/React-19.0.0-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express 5](https://img.shields.io/badge/Express-5.x-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=flat-square&logo=socket.io&logoColor=white)](https://socket.io/)
[![Neon PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-Serverless-00E599?style=flat-square&logo=postgresql&logoColor=white)](https://neon.tech/)
[![Sharp](https://img.shields.io/badge/Sharp-0.34-990000?style=flat-square&logo=sharp&logoColor=white)](https://sharp.pixelplumbing.com/)

A modern, high-concurrency web application delivering a rich client-facing media catalogue integrated with a low-latency, bidirectional real-time synchronization engine and a dedicated developer operations console. Built with a mobile-first philosophy, strict cyber security defenses, resilient persistence tiers, and progressive asset optimization pipelines.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend Architecture (React 19 + Vite + Tailwind CSS)"]
        UI["Dynamic Interface Engine"]
        PortalView["Public Media Portal"]
        SyncHub["Real-Time Synchronization Hub"]
        AdminView["Developer Console (/admin)"]
        SW["PWA Service Worker Cache & Background Sync"]
        UI --> PortalView
        UI --> SyncHub
        UI --> AdminView
        UI -.-> SW
    end

    subgraph Edge["Network & Security Edge"]
        RProxy["Render Reverse Proxy (HTTPS / WSS)"]
        HShield["Helmet Security Headers & Strict CORS"]
        RLimiter["Express Rate Limiting Engine (Global & Auth)"]
    end

    subgraph Backend["API & Real-Time Tier (Node.js + Express 5)"]
        Router["Express 5 REST Routing"]
        UploadPip["Multer & Sharp Image Pipeline"]
        SocketServer["Socket.IO Bidirectional Engine"]
        AdminAuth["Admin Token Guard & Session Manager"]
    end

    subgraph Data["Persistence & Storage Layer"]
        NeonPG[("Neon Serverless PostgreSQL")]
        LocalSQLite[("SQLite Embedded Fallback (WAL Mode)")]
        DiskStorage[("Static Uploads & Optimized WebP Assets")]
    end

    Client -->|HTTPS / WSS| RProxy
    RProxy --> HShield
    HShield --> RLimiter
    RLimiter --> Router
    RLimiter --> SocketServer

    Router --> UploadPip
    Router --> AdminAuth
    UploadPip --> DiskStorage
    Router --> NeonPG
    Router -.->|Fallback| LocalSQLite
    SocketServer --> NeonPG
    SocketServer -.->|Fallback| LocalSQLite
```

---

## 🚀 Core Engineering Highlights

### 1. Dual-Route Architecture & Separation of Concerns
The application leverages a segregated routing structure to isolate client workloads from platform management:
- **Client Application Layer**: Responsive single-page interface rendering rich media content, streaming metadata, and real-time collaborative communication streams.
- **Developer Operations & Monitoring Console (`/admin`)**: A restricted operations portal secured by cryptographic passkeys and Bearer token headers (`Authorization: Bearer <token>`). It delivers administrative oversight for active database connections, channel lifecycles, and storage audits while decoupling operational traffic from public user queries.

### 2. 4-Stage Messaging Lifecycle Engine
A resilient, state-driven real-time pipeline built atop **Socket.IO** that guarantees reliable delivery feedback across asynchronous distributed networks:

```
[Local State Queue] ──(Optimistic Render)──► 🕒 Pending (Clock)
         │
    (Socket Ack)
         ▼
[Server Acknowledged] ──────────────────────► ✓ Sent (Single Tick)
         │
   (Client Delivery)
         ▼
[Recipient Cache Received] ─────────────────► ✓✓ Delivered (Double Tick)
         │
  (Viewport Activation)
         ▼
[Active Read Receipt] ──────────────────────► 🔵✓✓ Read (Blue Double Tick)
```

- **Stage 1 (Pending - 🕒)**: Client-side optimistic dispatch immediately renders the message payload with a temporary UUID to prevent UI lag.
- **Stage 2 (Sent - ✓)**: Triggered the moment the backend WebSocket handler persists the record to PostgreSQL and returns an acknowledgment callback with the permanent ID and timestamp.
- **Stage 3 (Delivered - ✓✓)**: Dispatched across socket channels when the recipient device’s socket registers the incoming packet into memory/cache.
- **Stage 4 (Read - 🔵✓✓)**: Triggered through native document focus listeners (`window.onfocus`, `document.visibilityState === 'visible'`) signaling active viewport presence, dynamically updating state counters to WhatsApp-standard `#53bdeb`.

### 3. Smart Chronological UI & Dynamic Scroll Navigation
- **Chronological Date Segmentation**: Dynamic timestamp grouping evaluates boundary shifts between successive message chronologies. Messages are grouped into day partitions containing anchored sticky date bubbles (`Today`, `Yesterday`, or `DD MMMM YYYY`), preventing layout stacking bugs and minimizing DOM repaint overhead.
- **Automated Navigation Anchor**: Viewport scrolling is monitored using passive scroll listeners:
  $$\Delta_{\text{bottom}} = h_{\text{scroll}} - h_{\text{client}} - y_{\text{scroll}}$$
  When $\Delta_{\text{bottom}} > 300\text{px}$, a floating navigation button fades into view. Clicking triggers programmatic smooth scrolling (`scrollTo({ behavior: 'smooth' })`), while new incoming messages automatically snap the viewport to the bottom if the user is already anchored.

### 4. High-Performance Media Pipeline (Multer + Sharp)
To maximize throughput and enforce bounded storage growth on cloud instances:
- **Multipart Processing**: File streams are captured into disk/memory buffers using `multer` with strict MIME-type allowlists (images and voice notes).
- **Automated Transcoding**: Incoming photographic assets (JPEG, PNG, WebP) are piped through **Sharp**:
  - Auto-rotates orientation using EXIF metadata.
  - Dynamically resizes dimensions to a maximum boundary of $1200\times1200\text{px}$ while preserving native aspect ratios.
  - Transcodes all containers into modern **WebP** at 80% quality compression, achieving typical payload reductions of $60\% - 85\%$.
  - Uncompressed temporary files are purged immediately post-transcode.

### 5. Progressive Web App (PWA) Systems
- **Dynamic Viewport Sizing (`100dvh`)**: Utilizes dynamic viewport units (`dvh`) in Tailwind CSS to eliminate unwanted viewport shifting caused by mobile browser URL bars and on-screen virtual keyboards.
- **Standalone Display Mode**: Configured via `manifest.json` with dedicated application shortcuts, responsive SVG/PNG icons, and dark-theme metadata (`#111b21`).
- **Service Worker Lifecycle (`sw.js`)**: Background service worker manages push events, notification display logic, and asset caching, providing reliable notification routing regardless of whether the foreground client tab is open.

### 6. Resilient Hybrid Persistence Tier
- **Primary Database**: Managed serverless PostgreSQL on **Neon**, leveraging pooled connection strings (`DATABASE_URL`) optimized for transient serverless invocations.
- **Embedded Fallback**: Local or development environments seamlessly failover to embedded **SQLite** (`better-sqlite3`) executing in **WAL (Write-Ahead Logging)** mode with parameterized SQL queries for defense against injection vectors.
- **Case-Sensitive Identifiers**: Strict username resolution allows accurate case preservation while rejecting collisions through indexed constraints.

---

## 🛡️ Enterprise Security Hardening

| Protection Layer | Technology / Implementation | Technical Function |
| :--- | :--- | :--- |
| **DDoS & Flooding Guard** | `express-rate-limit` | Global quota limiting each IP to **100 requests / 15 min**. |
| **Brute-Force Guard** | `express-rate-limit` | Sensitive authentication & admin routes capped at **5 requests / 15 min**. |
| **Reverse Proxy Alignment** | `app.set('trust proxy', 1)` | Ensures true client IP extraction behind cloud load balancers (Render/Cloudflare). |
| **HTTP Security Headers** | `helmet` | Enforces CSP, Frameguard (Clickjacking prevention), HSTS, and MIME-sniffing blocks. |
| **CORS Policy** | Whitelist Validation | Strict origin whitelisting matching production domains and authenticated origins. |
| **Sanitized Error Logging** | Error Handler Middleware | Internal database connection strings and stack traces are suppressed in HTTP responses. |

---

## 🛠️ Technology Stack Breakdown

| Domain | Technologies Used |
| :--- | :--- |
| **Frontend Framework** | React 19, Vite, Tailwind CSS, Lucide React |
| **State & Networking** | Socket.IO Client, Fetch API, Context API, Service Workers |
| **Backend Runtime** | Node.js (v20+), Express 5 |
| **Real-Time Layer** | Socket.IO (WebSocket / HTTP Long-Polling fallback) |
| **Media & Transcoding** | Multer, Sharp (libvips C-bindings) |
| **Persistence Layer** | Neon Serverless PostgreSQL (`pg`), SQLite (`better-sqlite3`) |
| **Security & Headers** | Helmet, Express Rate Limit, CORS, Crypto |
| **Cloud Hosting** | Render (Web Service), Neon Cloud (PostgreSQL) |

---

## 📂 Project Structure

```
K-D/
├── client/                     # Frontend Application (React 19 + Vite)
│   ├── public/
│   │   ├── manifest.json       # PWA Application Manifest
│   │   └── sw.js               # Service Worker Script
│   ├── src/
│   │   ├── components/         # Modular UI Components (Portal, Chat, Audio)
│   │   ├── hooks/              # Custom React Hooks (useSocket, useMedia)
│   │   ├── utils/              # Formatting, Math & Date Utilities
│   │   ├── App.jsx             # Top-Level Root Application Component
│   │   └── main.jsx            # Application Entry Point
│   ├── index.html              # Single Page Application HTML Root
│   └── package.json            # Frontend Package Dependencies
│
├── server/                     # Backend API & WebSocket Engine (Express 5)
│   ├── src/
│   │   ├── routes/             # Express API Sub-Routers
│   │   │   ├── admin.js        # Developer Monitoring & Management Endpoints
│   │   │   ├── auth.js         # User Authentication & Validation Logic
│   │   │   └── upload.js       # Multer & Sharp Media Transcoding Engine
│   │   ├── db.js               # Database Connection & Migration Layer (PostgreSQL/SQLite)
│   │   └── index.js            # Main HTTP & Socket.IO Server Setup
│   ├── uploads/                # Static Media Storage Directory
│   └── package.json            # Backend Package Dependencies
│
└── README.md                   # System Architecture & Technical Documentation
```

---

## ⚙️ Local Development Setup

### Prerequisites
- **Node.js**: v20.x or higher
- **npm**: v10.x or higher
- **C/C++ Build Tools**: Required for native bindings (`better-sqlite3`, `sharp`)

### 1. Repository Setup
```bash
git clone https://github.com/manish25-hub/K-D.git
cd K-D
```

### 2. Backend Configuration & Execution
```bash
cd server
npm install

# Configure Environment Variables (Optional: defaults to local SQLite if omitted)
# cp .env.example .env

npm run dev
# Server listening on http://localhost:5000
```

### 3. Frontend Configuration & Execution
```bash
cd ../client
npm install
npm run dev
# Frontend accessible at http://localhost:5173
```

---

## 🌐 Production Cloud Infrastructure

The platform is engineered for seamless continuous deployment across industry-standard cloud providers:
- **Frontend & API Hosting**: Automated continuous deployment via **Render**, mapping Git triggers from the `main` branch with automated builds and health checks.
- **Database Infrastructure**: Serverless **Neon PostgreSQL** with auto-scaling compute and connection pooling for elastic concurrency.
- **Environment Isolation**: Production secrets (`DATABASE_URL`, `ADMIN_PASSKEY`, `JWT_SECRET`, `VAPID_KEYS`) are injected via encrypted environment variables, ensuring zero credential persistence in source control.
- **Asset Caching**: Static media served through cached HTTP headers with immutable cache directives for WebP artifacts.

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).