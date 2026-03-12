# Koto - Translation Management Dashboard

> **Koto** (言) — Japanese for "word." In Japanese, *koto* represents the fundamental unit of expression and meaning. Just as every translation begins with a single word, Koto bridges languages one word at a time. The name reflects the project's mission: making every word count across every language.

A comprehensive translation management system built with Next.js 14, TypeScript, Supabase, and Framer Motion.

## Features

- **Project Management**: Create and manage translation projects with namespaces
- **Translation Workflow**: Draft → Review → Approved/Rejected workflow with comments
- **Key Management**: Organize translation keys with tags, variables, and context
- **Real-time Collaboration**: Multiple translators working on the same project
- **Import/Export**: Support for CSV and JSON formats
- **AI Translation**: Optional OpenAI integration for translation suggestions
- **Activity Tracking**: Complete audit trail of all changes
- **Role-based Access**: Owner, Manager, Translator, Reviewer, Viewer roles

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: MongoDB Atlas (Mongoose)
- **Authentication**: Supabase Auth
- **Styling**: TailwindCSS + shadcn/ui
- **Animations**: Framer Motion
- **Forms**: React Hook Form + Zod
- **State Management**: TanStack Query + Zustand
- **API Client**: Axios with typed wrappers

## Setup

### 1. Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Required variables:
- `MONGODB_URI`: Your MongoDB Atlas connection string
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL (for auth)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon key (for auth)

Optional for AI features:
- `OPENAI_API_KEY`: Your OpenAI API key
- `OPENAI_MODEL`: Model to use (default: gpt-4-turbo-preview)

### 2. Database Setup

**MongoDB Atlas:**
1. Create a new cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Get your connection string and add it to `.env.local`
3. The database collections will be created automatically when you run the app

**Supabase Auth:**
1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Enable email authentication in your Supabase project settings
3. Copy your project URL and anon key to `.env.local`

### 3. Install Dependencies

```bash
npm install
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## Project Structure

```
koto/
├── app/                    # Next.js app router pages
│   ├── (auth)/            # Authentication pages
│   ├── api/               # API route handlers
│   └── projects/          # Project pages
├── components/            # React components
│   └── ui/               # shadcn/ui components
├── lib/                   # Utilities and configurations
│   ├── contracts.ts       # Zod schemas for API
│   ├── api.ts            # Axios client
│   ├── auth.ts           # Auth utilities
│   ├── mongodb.ts        # MongoDB connection
│   ├── motion.ts         # Framer Motion variants
│   ├── models/           # Mongoose models
│   └── supabase/         # Supabase auth clients

```

## API Architecture

The application follows a contract-first approach:
- All API shapes are defined in `/lib/contracts.ts` using Zod
- Frontend imports types from contracts, never directly from database
- Axios client validates all requests/responses against schemas
- OpenAPI spec can be generated from Zod schemas

## Authentication & Authorization

- Email/password authentication via Supabase
- Session management with cookies for SSR
- Role-based access control:
  - **Owner**: Full project control
  - **Manager**: Manage project, keys, and approve translations
  - **Translator**: Edit translations (draft status)
  - **Reviewer**: Review and approve/reject translations
  - **Viewer**: Read-only access

## Development

### Testing

```bash
npm run test        # Run unit tests
npm run test:e2e    # Run Playwright E2E tests
```

### Linting & Formatting

```bash
npm run lint        # Run ESLint
npm run format      # Format with Prettier
```

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Manual Deployment

Build the application:

```bash
npm run build
npm start
```

## Next Steps

To complete the implementation:

1. **API Route Handlers** (`/app/api/*`):
   - Implement all endpoints defined in contracts
   - Add proper error handling and validation
   - Implement rate limiting for AI endpoints

2. **Authentication Pages** (`/app/(auth)/*`):
   - Login page with email/password
   - Signup page with validation
   - Password reset flow

3. **Project Management UI** (`/app/projects/*`):
   - Project list with create/edit
   - Member management
   - Namespace management

4. **Translation Workspace** (`/app/projects/[slug]/keys`):
   - Data table with inline editing
   - Filter and search functionality
   - Side panel for details
   - Keyboard shortcuts

5. **Import/Export** (`/app/projects/[slug]/import`):
   - File upload interface
   - Dry run preview
   - Format selection for export

6. **AI Translation** (if OPENAI_API_KEY configured):
   - Suggestion interface in side panel
   - Streaming support
   - Rate limiting

## License

MIT
