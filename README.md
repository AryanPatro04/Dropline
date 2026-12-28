# Dropline

Full-stack e-commerce price-tracking web application built with Next.js, Supabase, Firecrawl, and Resend, featuring automated daily price scraping, historical price visualization, and instant email alerts on price drops.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://getdropline.vercel.app)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Resend](https://img.shields.io/badge/Resend-000000?style=for-the-badge&logo=resend&logoColor=white)

**Live Application:** https://getdropline.vercel.app

---

## Features

- **Universal Product Scraping:** Extracts product titles, live prices, currencies, and images from e-commerce URLs (Amazon, Flipkart, etc.) using Firecrawl structured extraction.
- **Automated Daily Price Checks:** Scheduled PostgreSQL cron jobs (`pg_cron` + `pg_net`) trigger a Bearer-authenticated API endpoint daily to re-scrape all tracked products automatically.
- **Instant Price-Drop Alerts:** Compares newly scraped prices against stored values and dispatches email notifications via Resend whenever a price drop is detected.
- **Historical Price Tracking:** Logs price snapshots in a relational `price_history` table and renders interactive price trend charts per product.
- **Authentication & Row-Level Security:** Managed via Supabase Auth (`AuthModal`, `AuthButton`, OAuth callback) with PostgreSQL RLS policies isolating each user's tracked products.
- **Responsive UI:** Built with Next.js App Router, Tailwind CSS, and shadcn/ui components.

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js (App Router), React, Tailwind CSS, shadcn/ui, Lucide React |
| **Backend & Database** | Next.js Route Handlers & Server Actions, Supabase (PostgreSQL, Auth, RLS) |
| **Web Scraping** | Firecrawl (`@mendable/firecrawl-js`) |
| **Automation & Alerts** | Supabase Cron (`pg_cron`, `pg_net`), Resend |
| **Deployment** | Vercel, GitHub |

---

## Project Structure

```text
Dropline/
├── app/
│   ├── api/
│   │   └── cron/
│   │       └── check-prices/
│   │           └── route.js        # Authenticated GET/POST cron price-check endpoint
│   ├── auth/
│   │   └── callback/
│   │       └── route.js            # Supabase OAuth callback & session exchange
│   ├── actions.js                  # Server Actions (signOut, addProduct, deleteProduct, getProducts, getPriceHistory)
│   ├── favicon.ico
│   ├── globals.css                 # Global styles & Tailwind configuration
│   ├── layout.js                   # Root layout & metadata
│   └── page.jsx                    # Landing page & tracked products dashboard
├── components/
│   ├── ui/                         # Reusable shadcn/ui components
│   ├── AddProductForm.jsx          # Product URL input & tracking submission form
│   ├── AuthButton.jsx              # Sign-in / Sign-out session controls
│   ├── AuthModal.jsx               # Authentication dialog modal
│   ├── PriceChart.jsx              # Historical price visualization chart
│   └── ProductCard.jsx             # Tracked product card & management actions
├── lib/
│   ├── email.js                    # Resend price-drop email template & sender
│   ├── firecrawl.js                # Firecrawl structured product scraper
│   └── utils.js                    # Shared UI utility helpers
├── public/
│   └── Dropline_logo.svg           # Brand logo & static assets
├── utils/
│   └── supabase/                   # Supabase client, server, and middleware helpers
├── .gitignore
├── package.json
└── README.md
```

---

## Database Schema

| Table | Purpose |
| :--- | :--- |
| `products` | Stores user-tracked product URLs, names, images, currencies, and `current_price` protected by RLS policies |
| `price_history` | Stores timestamped price records linked to `products` for historical trend charting |

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/cron/check-prices` | Health check confirming the price-check cron endpoint is active |
| `POST` | `/api/cron/check-prices` | Scrapes all tracked products, updates prices, logs history, and triggers Resend alerts (requires `Authorization: Bearer <CRON_SECRET>`) |
| `GET` | `/auth/callback` | Exchanges Supabase auth codes for authenticated user sessions |

---

## Environment Variables

Create a `.env` (or `.env.local`) file in the project root with the following variables to run the project locally:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
FIRECRAWL_API_KEY=your_firecrawl_api_key
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=onboarding@resend.dev
CRON_SECRET=your_random_cron_secret
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Local Setup & Installation

1. **Clone the repository**

```bash
git clone [https://github.com/AryanPatro04/Dropline.git](https://github.com/AryanPatro04/Dropline.git)
cd Dropline
```

2. **Install dependencies**

```bash
npm install
```

3. **Configure environment variables**

Add your `.env` / `.env.local` file using the template above, and ensure `http://localhost:3000/**` is added under **Authentication -> URL Configuration -> Redirect URLs** in Supabase.

4. **Start the development server**

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Deployment & Automation (Vercel + Supabase)

- **Vercel:** Connect the GitHub repository and configure all environment variables in Project Settings, setting `NEXT_PUBLIC_APP_URL=https://getdropline.vercel.app`.
- **Supabase Auth:** Set **Site URL** to `https://getdropline.vercel.app` and add `https://getdropline.vercel.app/**` under **Redirect URLs**.
- **Supabase Cron:** Enable `pg_cron` and `pg_net`, then schedule a daily `POST` job (`0 0 * * *`) pointing to `https://getdropline.vercel.app/api/cron/check-prices` with headers `Authorization: Bearer <CRON_SECRET>` and `Content-Type: application/json`.

---

## Author

**Aryan Patro**  
GitHub: [@AryanPatro04](https://github.com/AryanPatro04)