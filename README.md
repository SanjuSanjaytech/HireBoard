# HireBoard — Developer Job Search Platform

A job-search application built with React and Vite. HireBoard searches JSearch listings through server-side API routes, supports filters and job details, and lets visitors save jobs locally or use optional Supabase accounts for cross-device saved jobs.

---

## Live Demo

The deployed link remains on the previous release; the changes in this working tree are local and have not been deployed.

🔗 **[hire-board-omega.vercel.app](https://hire-board-omega.vercel.app)**

---

## Earlier Screenshots

The screenshots below are from the assessment submission and do not show the current local redesign.

### Landing Page
![Landing Page](https://github.com/user-attachments/assets/a2eae5bf-61fe-4c8a-8bfa-d9935102c6c4)

### Job Search
![Job Search](https://github.com/user-attachments/assets/75c48d06-3f32-4535-9553-eb513f28794a)

### Job Details
![Job Details](https://github.com/user-attachments/assets/4aee3a28-54c7-4e8e-ac9c-4cb897c383ac)

### Saved Jobs
![Saved Jobs](https://github.com/user-attachments/assets/f4fc81ae-990a-4064-b495-669116d50ac2)

---

## Features

- **Job listings** via JSearch API (RapidAPI), called through server-side routes
- **Keyword + location search** with paginated results
- **Advanced filters** — job type, remote only, date posted, sort order
- **Job detail page** — description, responsibilities, requirements, benefits, similar jobs
- **Save jobs** — localStorage for signed-out visitors; Supabase Postgres for signed-in users when configured
- **Optional email/password accounts** via Supabase Auth
- **Saved searches** — persist and rerun a keyword/location/filter snapshot for signed-in users
- **Application tracker** — track status and private notes for a job; user-owned rows are protected by RLS
- **Profile and preferences** — owner-scoped name, headline, location, skills, employment type, and remote preference
- **Dark mode** — system preference + manual toggle
- **Loading skeletons** — smooth perceived performance
- **Toast notifications** — save/remove feedback
- **Empty & error states** — clear user guidance
- **Fully responsive** — mobile, tablet, desktop
- **CI checks** — GitHub Actions runs lint, mocked tests, and a production build

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js 18, Vite 7 |
| Styling | Tailwind CSS 3 |
| Routing | React Router DOM v7 |
| HTTP Client | Native `fetch` |
| Icons | Lucide React |
| Notifications | React Hot Toast |
| API | JSearch (RapidAPI) |
| Accounts and saved-job storage | Supabase Auth and Postgres (optional configuration) |
| CI/CD | GitHub Actions |
| Deployment | Vercel |

---

## Folder Structure

```
src/
├── components/        # Reusable UI components
│   ├── Navbar.jsx
│   ├── Footer.jsx
│   ├── SearchBar.jsx
│   ├── FilterPanel.jsx
│   ├── JobCard.jsx
│   ├── LoadingSkeleton.jsx
│   ├── EmptyState.jsx
│   └── ThemeToggle.jsx
├── pages/             # Route-level page components
│   ├── Landing.jsx
│   ├── Jobs.jsx
│   ├── JobDetails.jsx
│   ├── SavedJobs.jsx
│   ├── SavedSearches.jsx
│   └── Applications.jsx
├── services/          # Browser calls to same-origin API routes
│   ├── jobService.js
│   └── userDataService.js
├── hooks/             # Custom React hooks
│   ├── useJobs.js
│   ├── useSavedSearches.js
│   └── useApplications.js
├── utils/             # Utility/helper functions
│   └── helpers.js
├── context/           # React context providers
│   ├── ThemeContext.jsx
│   └── SavedContext.jsx
├── data/              # Static mock data for API fallback
│   └── mockJobs.js 
└── App.jsx
api/                   # Vercel serverless JSearch proxy routes
src/server/            # Shared server-only JSearch request helpers
supabase/migrations/   # Row-level-security schemas for user-owned data
```

---

## Getting Started

### Prerequisites

- Node.js v20.19+ or v22.12+
- npm v9+
- RapidAPI account with JSearch API access

### Installation

```bash
# Clone the repository
git clone https://github.com/SanjuSanjaytech/HireBoard.git
cd HireBoard

# Install dependencies
npm install

# Copy .env.example to .env and fill in local configuration values
```

---

## Environment Variables

Create a `.env` file in the root directory:

```env
JSEARCH_API_KEY=your_rapidapi_key_here
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

Only `VITE_SUPABASE_*` values are exposed to browser code. The Supabase anon key is a public client key; keep row-level security enabled and never use a Supabase service-role key here. `VITE_JSEARCH_API_KEY` is still accepted for local development for compatibility, but it is not exposed to the client by the current Vite config. Prefer the server-only `JSEARCH_API_KEY` name. On Vercel, set `JSEARCH_API_KEY` as a server environment variable; set the two Supabase variables as build/runtime environment variables if account features are enabled.

To enable account-backed features, create a Supabase project and review/apply the migrations in filename order. Migration 001 creates saved jobs, migration 002 adds saved searches and applications, migration 003 adds private profiles, and migration 004 adds private profile photos with per-user Storage policies. The migration files are local source code; their presence does not mean they have been applied to a hosted project. In the current project status, the owner reports migration 001 is applied while migrations 002–004 remain local and unapplied. Configure the Supabase variables after the project exists. Do not use service-role credentials in this frontend.

### Getting your JSearch API Key

1. Go to [RapidAPI — JSearch](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch)
2. Create a free account and subscribe to JSearch (free tier available)
3. Copy your API key from the **Header Parameters** section
4. Paste it into your `.env` file

### Run locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

Run the mocked unit tests with `npm test`. They do not use Supabase or JSearch credentials.

---

## GitHub Actions CI

The pipeline is defined in `.github/workflows/ci.yml` and triggers on every push to `main`.

### Pipeline Steps

1. **Checkout** — pulls the latest code
2. **Set up Node.js 22** — with npm cache enabled
3. **Install dependencies** — `npm ci` for clean, reproducible installs
4. **Lint** — runs ESLint across all `.js` and `.jsx` files
5. **Test** — runs credential-free mocked data-service tests
6. **Build** — runs `vite build`; secrets are not required at build time
7. **Verify** — confirms the `dist/` folder was created successfully
8. **Upload artifact** — stores the build for 7 days

The workflow only lints, tests, and builds. It does not deploy. Configure `JSEARCH_API_KEY` in the deployment platform, not as a `VITE_` build variable.

---

## Deployment on Vercel

### One-click deploy

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project**
3. Import your GitHub repository
4. Add `JSEARCH_API_KEY` as a server environment variable. To enable accounts, also add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` and apply the SQL migration.
5. Click **Deploy**

Vercel auto-detects Vite. The `vercel.json` handles SPA routing so direct URL access works correctly.

### Manual deploy via Vercel CLI

```bash
npm i -g vercel
vercel --prod
```

---


## Architecture

The application follows a component-driven architecture with clear separation of concerns:

- **Components** → Reusable UI elements
- **Pages** → Route-level screens
- **Services** → API communication layer
- **Hooks** → Business logic and state handling
- **Context** → Theme and saved jobs state
- **Utils** → Helper functions and formatters
- **Data** → Static mock data for API fallback

This structure improves maintainability, scalability, and developer experience.

---

## Reliability Features

To ensure uninterrupted user experience, the application includes a fallback mechanism.

If JSearch returns HTTP 429 during job search, the client displays bundled demo jobs and a toast. Other provider failures are shown as errors. The API proxy keeps the RapidAPI key server-side and uses short shared-cache headers; this project does not yet have a distributed per-user rate limiter, automated provider retry policy, or request analytics.

This allows the application to remain fully functional during external API failures.

---

## Future Improvements

- [ ] Distributed API rate limiting and monitoring
- [ ] Credential-bearing account and hosted API integration tests (manual/controlled environment)
- [ ] Job alerts via email subscription
- [ ] Advanced salary range filter
- [ ] Company profile pages
- [ ] Resume upload + AI job matching
- [ ] PWA support for offline saved jobs
- [ ] Distributed API rate limiting and monitoring

---

## Author

**Bangaru Sanjay**
[LinkedIn](https://www.linkedin.com/in/bangaru-sanjay-423b82303) · [GitHub](https://github.com/SanjuSanjaytech) · [Portfolio](https://bangaru-sanjay.netlify.app)

---

## License

MIT
