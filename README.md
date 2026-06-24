# RentEase 🚗 — Vehicle Rental Management System

RentEase is an enterprise-grade web application designed to streamline vehicle rentals, booking processes, payment tracking, and vehicle maintenance logs. Built with a focus on modern full-stack development, the project features a responsive dashboard, robust authorization controls, and real-time statistics.

---

## 🛠️ Tech Stack

- **Framework**: [React 19](https://react.dev/) with [Vite](https://vitejs.dev/)
- **Full-Stack Routing**: [TanStack Start](https://tanstack.com/router/v1/docs/start/overview) & [TanStack Router](https://tanstack.com/router)
- **State Management & Queries**: [TanStack React Query](https://tanstack.com/query)
- **Database & Auth**: [Supabase](https://supabase.com/) (PostgreSQL & Row-Level Security)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) & [shadcn/ui](https://ui.shadcn.com/)
- **Icons & Charts**: [Lucide React](https://lucide.dev/) & [Recharts](https://recharts.org/)
- **Forms & Validation**: [React Hook Form](https://react-hook-form.com/) & [Zod](https://zod.dev/)
- **Runtime**: [Bun](https://bun.sh/) (Packaged with Bun workspaces and package lock)

---

## ✨ Features

### 🛡️ Authentication & Roles
- Secure authentication flow powered by Supabase Auth (Sign In / Register).
- Role-based authorization (`admin` and `customer`).
- **Claim Admin**: The first user to register can claim the `admin` role directly from the sidebar.

### 📊 Admin Portal
- **Dashboard**: Real-time stats showing active bookings, customer counts, total revenue, and pending maintenance. Includes a graphical chart displaying monthly revenue and booking trends.
- **Vehicle Fleet**: View, add, update details (brand, model, license plate, seats, engine size, rent/day), and manage the status of all vehicles.
- **Bookings Management**: Monitor, confirm, or complete rental reservations.
- **Payments Ledger**: Track invoice amounts, payment methods, transaction dates, and status (`Pending`, `Successful`, `Failed`).
- **Maintenance Records**: Log service dates, maintenance types (e.g. oil change, tires), cost, and track status.
- **Customer List**: View customer profiles including driver's license numbers and contact details.
- **Reports**: Detailed reporting analytics for operations.

### 👤 Customer Portal
- **Fleet Browser**: Find available vehicles for hire.
- **Rentals**: Book a vehicle by choosing the start and end dates with auto-calculated pricing.
- **Bookings History**: View active, pending, or completed rental sessions.
- **Profile**: Manage contact details and driver's license credentials.

---

## 📂 Project Structure

```text
vehicle-rental-system/
├── supabase/               # Supabase configuration & migrations
│   ├── config.toml         # Supabase local config
│   └── migrations/         # SQL migration scripts for database tables & RPCs
├── src/
│   ├── components/         # Reusable UI components (shadcn buttons, dialogs, charts)
│   ├── hooks/              # Custom React hooks (e.g., useAuth)
│   ├── integrations/       # Backend integrations
│   │   └── supabase/       # Supabase client, auth middleware, and TypeScript types
│   ├── routes/             # File-based routes (TanStack Start structure)
│   │   ├── _authenticated/ # Pages requiring login (dashboard, vehicles, payments, etc.)
│   │   ├── auth.tsx        # Login & Register views
│   │   └── __root.tsx      # Main application shell / layout
│   ├── styles.css          # Global CSS & Tailwind config imports
│   ├── main.tsx            # App entrypoint
│   └── routeTree.gen.ts    # Auto-generated TanStack route tree
├── bun.lock                # Bun lockfile
├── package.json            # Scripts & dependencies definition
└── tsconfig.json           # TypeScript configuration
```

---

## 💾 Database Schema

The database is built on PostgreSQL inside Supabase. The primary tables and relationships include:

1. **`profiles`**: User information linked to Supabase Auth (`id`, `full_name`, `email`, `license_number`, `phone`).
2. **`user_roles`**: Links profiles to roles (`admin` | `customer`).
3. **`vehicles`**: Rental fleet details (`brand`, `model`, `vehicle_name`, `vehicle_type`, `registration_number`, `rent_per_day`, `status`).
4. **`bookings`**: Connects `profiles` (customers) and `vehicles` with start/end dates, total cost, and booking status.
5. **`payments`**: Captures booking billing details (`amount`, `payment_method`, `payment_status`, `payment_date`).
6. **`maintenance`**: Tracks maintenance logs for each vehicle (`service_type`, `service_date`, `cost`, `status`).

---

## 🚀 Getting Started

### 📋 Prerequisites

Ensure you have [Bun](https://bun.sh/) installed on your machine. Alternatively, you can use `npm` or `yarn`.

### 🔧 Installation Steps

1. **Clone the Repository**
   ```bash
   git clone <repository-url>
   cd vehicle-rental-system
   ```

2. **Install Dependencies**
   ```bash
   bun install
   ```

3. **Configure Environment Variables**
   Create a `.env` file in the root directory and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-key
   VITE_SUPABASE_PROJECT_ID=your-project-id

   # Server-side environment variables
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-key
   SUPABASE_PROJECT_ID=your-project-id
   ```

4. **Initialize Supabase Database**
   Apply the SQL migration files found in `supabase/migrations/` to your Supabase PostgreSQL instance using the Supabase CLI or SQL Editor:
   - Run the migration scripts in chronological order to create tables, relationships, and the `claim_first_admin` Postgres function.

5. **Run the Development Server**
   ```bash
   bun run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) (or the Vite port printed in the terminal) in your browser.

6. **Build for Production**
   ```bash
   bun run build
   ```
