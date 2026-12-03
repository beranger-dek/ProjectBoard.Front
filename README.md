# ProjectBoard — Frontend

The Angular client for **ProjectBoard**, a collaborative Kanban-style task board application.

> Looking for the backend API? See [Projectboard](https://github.com/beranger-dek/Projectboard).

## Features

- **Multi-board workspace** — create, rename and delete boards, each with its own columns
- **Drag-and-drop kanban board** — reorder cards within a column and move them across columns
- **Card details** — descriptions, due dates, priority levels, color labels, comments
- **Assignees** — assign board members to cards from a searchable picker
- **Collaboration** — invite teammates to a board by email; accept/decline pending invites from a dedicated mailbox page
- **Activity log** — see every change made to a board, with author and timestamp
- **Search & filters** — filter cards by assignee, priority or free-text search
- **Editable profile** — change your display name and avatar color from the navbar
- **Dark / light theme** — instant toggle, persisted across sessions
- **Responsive layout** — collapsible sidebar, mobile-friendly board view
- **Public landing page** for signed-out visitors

## Tech stack

- **Angular 22** — standalone components, signals, zoneless change detection
- **Optimus UI** — open-source component library (community fork of PrimeNG)
- **RxJS** / **TypeScript**
- **Vitest** for unit tests

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS) and npm
- The [ProjectBoard API](https://github.com/beranger-dek/Projectboard) running locally (or any reachable instance)

## Getting started

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/beranger-dek/projectboard.front.git
   cd projectboard.front
   npm install
   ```

2. Point the app at your API instance in `src/environments/environment.ts`:

   ```ts
   export const environment = {
     apiUrl: 'https://localhost:7073/api', // match your actual dotnet run port
   };
   ```

3. Start the dev server:

   ```bash
   npm start
   ```

   Open `http://localhost:4200` — the app reloads automatically on source changes.

## Available scripts

| Command | Description |
|---|---|
| `npm start` | Run the dev server (`ng serve`) |
| `npm run build` | Production build, output to `dist/` |
| `npm run watch` | Development build in watch mode |
| `npm test` | Run unit tests with Vitest |

## Project structure

```
src/app/
├── core/
│   ├── services/        # AuthService, BoardService, InviteService, ThemeService, UiService
│   ├── models/           # Board, Column, Card, Comment… TypeScript types
│   ├── guards/           # authGuard, guestGuard
│   └── data/             # Static data (card color presets, etc.)
├── features/
│   ├── auth/             # Login, register
│   ├── board/            # Board list, kanban board
│   ├── mailbox/          # Pending invites
│   ├── landing/          # Public landing page
│   └── layout/            # Navbar, sidebar
└── app.routes.ts
```

## Roadmap

Priority legend: 🔴 blocker for "it just runs" · 🟡 important polish · 🟢 nice-to-have extension

### 🔴 Make it trivially runnable
- [ ] Deploy a live, hosted demo (Vercel / Netlify) pointed at a hosted API, and link it at the top of this README — the single highest-impact item for someone who won't clone and run the code
- [ ] Docker setup matching the backend's, so the whole stack runs with one command

### 🔴 Correctness & safety
- [ ] Reflect board-role (Owner/Member) permissions in the UI once the backend enforces them — hide actions a Member shouldn't see
- [ ] Expand real test coverage — a few `.spec.ts` scaffolds exist (mostly default "should create" tests), nothing meaningful yet

### 🟡 Polish
- [ ] Forgot/reset password flow (pairs with the backend item)
- [ ] Remove or finish the unused `dashboard/` scaffold — currently dead code, not routed anywhere
- [ ] Audit loading/error states for consistency across all pages
- [ ] GitHub Actions CI: build + test on push

### 🟢 Nice-to-have extensions
- [ ] Real-time sync across clients (SignalR) instead of manual refresh
- [ ] Screenshots / a short demo GIF in this README
