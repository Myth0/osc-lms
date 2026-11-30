# OSC LMS — Online Skill Center

A full Learning Management System for **Online Skill Center (OSC)** — live, instructor-led training in Graphic Designing, Video Editing, Shopify, Amazon, 2D/3D Animation and more.

Students enroll in batches, attend live classes, submit assignments, take quizzes and earn verified certificates. Instructors manage their batches, attendance and grading. Admins manage everything — courses, users, payments and audit logs.

**Live demo:** https://osc-lms.vercel.app

## Screenshots

![OSC LMS homepage — hero, Why Learn With OSC, and Get Started](docs/homepage.png)

## Features

### 👨‍🎓 Students
- Browse courses and workshops, enroll in the next available batch
- Student dashboard with progress tracking
- Live classes (Google Meet) + batch recordings
- Assignments with submissions, quizzes with attempts
- Attendance view
- Verified certificates with a public, verifiable ID (attendance-gated)
- Notifications

### 👨‍🏫 Instructors
- Batch dashboard with batch-wide student progress
- Mark attendance, manage live classes and recordings
- Create assignments and quizzes, grade submissions

### 🛡️ Admins
- Manage courses, batches, instructors and students
- Review payments (transaction ID + error handling)
- Site settings, payment settings
- Audit log of admin actions

### ✉️ Platform
- Email notifications via Gmail SMTP (batched, max 90 recipients/message)
- Mobile-responsive dashboards, enroll, courses and notifications
- Route loading states and interaction feedback

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| Auth & Database | Supabase (Auth + Postgres, SSR) |
| Email | Nodemailer + Gmail SMTP |
| Linting | ESLint (Next.js config) |

## Project Structure

```
src/
├── app/
│   ├── actions/        # Server actions: auth, courses, batches,
│   │                   # enrollments, payments, attendance, assignments,
│   │                   # quizzes, certificates, liveClasses, recordings,
│   │                   # progress, notifications, settings, users, audit
│   ├── admin/          # Admin dashboard: courses, batches, students,
│   │                   # instructors, payments, settings, audit log
│   ├── instructor/     # Instructor dashboard + batch management
│   ├── dashboard/      # Student dashboard, enroll, attendance
│   ├── courses/        # Public course list + course detail
│   ├── workshops/      # Public workshops
│   ├── login/ register/ verify/
│   └── page.tsx        # Homepage
├── components/         # Navbar, Footer, NotificationBell, MobileNavToggle
├── lib/
│   ├── supabase/      # Supabase browser + server clients, getProfile
│   ├── email.ts       # Gmail SMTP + HTML email templates
│   ├── audit.ts       # Audit logging
│   └── notify.ts      # Notifications
└── proxy.ts            # Supabase auth middleware
```

## Database (Supabase)

Tables used: `profiles`, `courses`, `batches`, `enrollments`, `payments`, `payment_settings`, `attendance`, `assignments`, `submissions`, `quizzes`, `questions`, `quiz_attempts`, `certificates`, `live_classes`, `recordings`, `recording_views`, `notifications`, `audit_logs`, `workshops`.

> You need a Supabase project with these tables and Row Level Security enabled. The app reads them through the Supabase client — see `.env.example` for the required keys.

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/Myth0/osc-lms.git
cd osc-lms
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Then fill in `.env.local`:

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Project Settings → API → anon / public key |
| `NEXT_PUBLIC_SITE_URL` | Your deployed URL, e.g. `https://osc-lms.vercel.app` (locally: `http://localhost:3000`) |
| `EMAIL_USER` | Gmail address used to send notifications |
| `EMAIL_APP_PASSWORD` | Gmail App Password (Google Account → Security → 2-Step Verification → App passwords) |
| `EMAIL_FROM_NAME` | Sender name shown in emails, e.g. `Online Skill Center` |

> Never commit `.env.local` — it is already in `.gitignore`. Email is optional: if `EMAIL_USER` / `EMAIL_APP_PASSWORD` are missing, the app runs and reports "Email is not configured".

### 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Lint, test and build

```bash
npm run lint
npm test
npm run build
npm start
```

Tests use [Vitest](https://vitest.dev/) and cover the email helpers in `src/lib/email.ts` (HTML escaping, email rendering, recipient batching). They need no Supabase connection or network.

## Deploy on Vercel

1. Push the repo to GitHub.
2. In Vercel, import the project and add the same environment variables from `.env.example`.
3. Set `NEXT_PUBLIC_SITE_URL` to your Vercel URL.
4. Deploy.

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

## License

MIT — see [LICENSE](LICENSE).
