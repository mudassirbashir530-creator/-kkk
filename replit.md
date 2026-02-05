# AllMyStore - Daraz Multi-Store Management Platform

## Overview

AllMyStore is a web application that allows Daraz sellers in Pakistan to manage multiple seller accounts from a single dashboard. The platform enables users to connect their Daraz stores via OAuth, sync orders across all connected stores, view unified analytics, and generate bulk shipping labels. Built as a full-stack TypeScript application with React frontend and Express backend.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state and caching
- **Styling**: Tailwind CSS with custom dark theme (neon cyan/purple accents)
- **UI Components**: Shadcn/ui component library (New York style) with Radix primitives
- **Charts**: Recharts for dashboard analytics visualization
- **Build Tool**: Vite with path aliases (@/, @shared/, @assets/)

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: REST endpoints with typed route contracts in shared/routes.ts
- **Authentication**: Replit Auth (OpenID Connect) with Passport.js
- **Session Storage**: PostgreSQL-backed sessions via connect-pg-simple
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Validation**: Zod with drizzle-zod integration

### Data Storage
- **Database**: PostgreSQL (required via DATABASE_URL environment variable)
- **Schema Location**: shared/schema.ts defines all tables
- **Key Tables**:
  - `users` - User accounts from Replit Auth
  - `sessions` - Session storage for authentication
  - `stores` - Connected Daraz seller accounts with OAuth tokens
  - `orders` - Synced orders from all connected stores
- **Migrations**: Drizzle Kit with `db:push` command

### Authentication Flow
- Uses Replit's OpenID Connect authentication
- Session-based auth with PostgreSQL session store
- Protected routes check authentication via `isAuthenticated` middleware
- User data synced to local users table on login

### Third-Party API Integration (Daraz)
- OAuth 2.0 flow for store authorization
- HMAC-SHA256 request signing for API calls
- Token refresh handling for access/refresh tokens
- API wrapper in server/daraz.ts

### Project Structure
```
client/           # React frontend
  src/
    components/   # UI components and layout
    hooks/        # Custom React hooks (auth, orders, stores)
    pages/        # Route pages (dashboard, orders, stores, landing)
    lib/          # Utilities and query client
server/           # Express backend
  replit_integrations/auth/  # Replit Auth setup
  routes.ts       # API route handlers
  storage.ts      # Database operations
  daraz.ts        # Daraz API client
shared/           # Shared types and schemas
  schema.ts       # Drizzle database schema
  routes.ts       # API contract definitions
  models/         # Auth models
```

## External Dependencies

### Database
- PostgreSQL database (provisioned via Replit, requires DATABASE_URL)
- Drizzle ORM for type-safe database access

### Authentication
- Replit OpenID Connect (ISSUER_URL, REPL_ID environment variables)
- SESSION_SECRET for session encryption

### Third-Party APIs
- **Daraz Open Platform**: OAuth authorization and seller APIs
  - Requires DARAZ_APP_KEY and DARAZ_APP_SECRET environment variables
  - OAuth callback handled at /api/stores/callback

### PDF Generation
- pdf-lib for generating shipping labels

### Key NPM Packages
- @tanstack/react-query - Data fetching and caching
- drizzle-orm / drizzle-zod - Database ORM and validation
- express-session / connect-pg-simple - Session management
- passport / openid-client - Authentication
- recharts - Dashboard charts
- date-fns - Date formatting