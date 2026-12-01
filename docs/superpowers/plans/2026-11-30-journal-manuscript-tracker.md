# Journal Manuscript Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a secure, cash-flow-inspired web application to track journal manuscripts across `submission`, `review`, and `production` stages (plus incoming/outgoing ledger), backed by Google Sheets via Google Apps Script and deployed to GitHub Pages.

**Architecture:** A static React + TypeScript + Vite SPA hosted on GitHub Pages communicates via `fetch` (JSON over HTTPS) with a Google Apps Script (`Code.gs`) Web App bound to a Google Spreadsheet (`Manuscripts` and `Logs` sheets). Authentication uses hardcoded/configured credentials (salted SHA-256 hashes) inside `Code.gs` (no user database) that issue expiring HMAC/cache-backed session tokens verified on every read/write request.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS, Vitest + React Testing Library, Google Apps Script (`SpreadsheetApp`, `CacheService`, `Utilities`), GitHub Actions (GitHub Pages deploy).

**Spec:** User request in conversation (no separate spec file; requirements captured in Global Constraints below).

## Global Constraints

- Three core active manuscript statuses: `submission`, `review`, `production` (plus terminal outcomes `published` and `rejected` for "Keluar"/outgoing tracking).
- Target publication volume/issue tracking: each manuscript can be assigned a `targetVolume` (e.g., `Vol. 5 No. 2 (2026)`), editable anytime and prompted when moving to `production` or `published`, with board filtering by volume.
- Cash-flow ("uang masuk dan keluar") mental model: track incoming manuscripts (`Masuk`), active pipeline (`Submission`, `Review`, `Production`), and outgoing/completed manuscripts (`Keluar`), with an immutable status-change ledger (`Logs`).
- Backend storage: Google Spreadsheet (accessed via Google Apps Script Web App; no traditional SQL/NoSQL database).
- Frontend hosting: GitHub Pages (static build with `base` path support).
- Authentication: Configured directly in code (no user database), protecting both the UI and the Google Apps Script API endpoints.

## Review Focus

- **Unauthenticated API access:** Direct `GET`/`POST` requests to the Google Apps Script URL without a valid token must return `401` / `{ ok: false, error: "UNAUTHORIZED" }` and never leak spreadsheet rows.
- **Invalid status transitions or malformed payloads:** Submitting a status outside `submission | review | production | published | rejected` or missing `title`/`author` must be rejected by both client validation and `Code.gs` before writing to the sheet.
- **Concurrent or duplicate manuscript IDs:** Creating manuscripts rapidly must generate unique IDs (e.g., `MS-YYYYMMDD-XXXX`) and never overwrite an existing row.
- **CORS & Google Apps Script `POST` behavior:** GAS `doPost` redirects and CORS preflight quirks require sending `Content-Type: text/plain;charset=utf-8` with JSON string body from the frontend so browsers do not fail preflight `OPTIONS` requests.
- **Stale/aging manuscript calculation with invalid dates:** Missing or malformed `updatedAt` / `submittedAt` dates must not produce `NaN` days in the aging indicator.

---

## File Structure

- `package.json` — Dependencies, scripts (`dev`, `build`, `test`).
- `vite.config.ts` — Vite + Vitest config with GitHub Pages `base` path.
- `index.html`, `src/main.tsx`, `src/index.css` — App entry & Tailwind CSS.
- `src/types/manuscript.ts` — Core domain types (`Manuscript`, `ManuscriptStatus`, `StatusLog`, `DashboardSummary`, `AuthSession`).
- `src/lib/summary.ts` — Pure functions for cash-flow summary (In/Out/Pipeline counts) and aging/SLA days calculation.
- `src/lib/api.ts` — Typed client for Google Apps Script (`login`, `logout`, `listManuscripts`, `createManuscript`, `updateStatus`, `listLogs`), using `text/plain` POSTs.
- `src/components/LoginScreen.tsx` — Auth gate UI.
- `src/components/SummaryCards.tsx` — Cash-flow-style KPI cards (`Masuk`, `Submission`, `Review`, `Production`, `Keluar`).
- `src/components/ManuscriptFormModal.tsx` — Add/edit manuscript modal.
- `src/components/ManuscriptBoard.tsx` — Kanban / Table toggle view with search, status filter, aging badge, and quick status transition.
- `src/components/ManuscriptDetailDrawer.tsx` — Manuscript details + status mutation history (`Logs`).
- `src/App.tsx` — Auth state wrapper, dashboard layout, CSV export trigger.
- `gas/Code.gs` — Google Apps Script backend (auth token issuance/verification, CRUD on `Manuscripts` & `Logs` sheets).
- `.github/workflows/deploy.yml` — GitHub Actions workflow to test, build, and deploy `dist/` to GitHub Pages.

---

### Task 1: Project Scaffolding & Core Domain Types

**Files:**
- Modify: `package.json`
- Create: `vite.config.ts`
- Create: `src/types/manuscript.ts`
- Test: `src/types/manuscript.test.ts`

**Interfaces:**
- Produces: `ManuscriptStatus`, `TerminalStatus`, `AnyStatus`, `Manuscript`, `StatusLog`, `DashboardSummary`, `AuthSession`, `STATUS_LABELS`, `isValidStatus(value: string): value is AnyStatus`.

- [ ] **Step 1: Write the failing test**

```ts
// src/types/manuscript.test.ts
import { describe, it, expect } from 'vitest';
import { isValidStatus, ACTIVE_STATUSES } from './manuscript';

describe('manuscript types', () => {
  it('recognizes the 3 active statuses and 2 terminal statuses', () => {
    expect(ACTIVE_STATUSES).toEqual(['submission', 'review', 'production']);
    expect(isValidStatus('submission')).toBe(true);
    expect(isValidStatus('review')).toBe(true);
    expect(isValidStatus('production')).toBe(true);
    expect(isValidStatus('published')).toBe(true);
    expect(isValidStatus('rejected')).toBe(true);
    expect(isValidStatus('unknown')).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/types/manuscript.test.ts`
Expected: FAIL (module `./manuscript` not found or `vitest` not installed yet).

- [ ] **Step 3: Initialize Vite + React + TypeScript + Vitest + Tailwind and create `src/types/manuscript.ts`**

Install `react`, `react-dom`, `lucide-react`, and devDependencies `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `tailwindcss`, `@tailwindcss/vite`. Configure `vite.config.ts` with `test: { environment: 'jsdom', globals: true }` and `base: './'`. Define `ACTIVE_STATUSES`, `TERMINAL_STATUSES`, `isValidStatus`, `Manuscript` (including optional `targetVolume?: string`), `StatusLog`, `DashboardSummary`, and `AuthSession` in `src/types/manuscript.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/types/manuscript.test.ts`
Expected: PASS (1 passed).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json vite.config.ts src/types/manuscript.ts src/types/manuscript.test.ts
git commit -m "chore: scaffold Vite React TS project and define manuscript domain types"
```

---

### Task 2: Cash-Flow Summary & Aging Logic

**Files:**
- Create: `src/lib/summary.ts`
- Test: `src/lib/summary.test.ts`

**Interfaces:**
- Consumes: `Manuscript`, `DashboardSummary` from `src/types/manuscript.ts`.
- Produces: `computeSummary(manuscripts: Manuscript[], now?: Date): DashboardSummary`, `getAgingDays(updatedAt: string, now?: Date): number | null`, `exportManuscriptsCsv(manuscripts: Manuscript[]): string`.

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/summary.test.ts
import { describe, it, expect } from 'vitest';
import { computeSummary, getAgingDays } from './summary';
import type { Manuscript } from '../types/manuscript';

const sample: Manuscript[] = [
  { id: 'MS-1', title: 'A', author: 'Ana', status: 'submission', submittedAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-10T00:00:00Z' },
  { id: 'MS-2', title: 'B', author: 'Budi', status: 'review', submittedAt: '2026-11-05T00:00:00Z', updatedAt: '2026-11-15T00:00:00Z' },
  { id: 'MS-3', title: 'C', author: 'Citra', status: 'production', submittedAt: '2026-11-10T00:00:00Z', updatedAt: '2026-11-28T00:00:00Z' },
  { id: 'MS-4', title: 'D', author: 'Dedi', status: 'published', submittedAt: '2026-10-01T00:00:00Z', updatedAt: '2026-11-20T00:00:00Z' },
];

describe('summary & aging', () => {
  it('computes incoming, active pipeline, and outgoing counts', () => {
    const now = new Date('2026-11-30T00:00:00Z');
    const s = computeSummary(sample, now);
    expect(s.totalInThisMonth).toBe(3);
    expect(s.byStatus.submission).toBe(1);
    expect(s.byStatus.review).toBe(1);
    expect(s.byStatus.production).toBe(1);
    expect(s.totalActive).toBe(3);
    expect(s.totalOut).toBe(1);
  });

  it('returns null aging days for invalid dates', () => {
    expect(getAgingDays('not-a-date', new Date('2026-11-30T00:00:00Z'))).toBeNull();
    expect(getAgingDays('2026-11-20T00:00:00Z', new Date('2026-11-30T00:00:00Z'))).toBe(10);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/summary.test.ts`
Expected: FAIL (`./summary` not found).

- [ ] **Step 3: Implement `computeSummary`, `getAgingDays`, and `exportManuscriptsCsv` in `src/lib/summary.ts`**

Count `totalInThisMonth` by matching `submittedAt` year/month with `now`; group counts into `byStatus`; `totalActive` = `submission + review + production`; `totalOut` = `published + rejected`. Guard `getAgingDays` against `Number.isNaN(parsed.getTime())`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/summary.test.ts`
Expected: PASS (2 passed).

- [ ] **Step 5: Commit**

```bash
git add src/lib/summary.ts src/lib/summary.test.ts
git commit -m "feat: add cash-flow summary, aging calculation, and CSV export helpers"
```

---

### Task 3: Google Apps Script Backend (`Code.gs`) with Code-Configured Auth

**Files:**
- Create: `gas/Code.gs`
- Create: `gas/README.md` (setup instructions for Google Sheet tabs, Script Properties, and Web App deployment)

**Interfaces:**
- Produces HTTP JSON endpoints via `doPost(e)`:
  - `{ action: "login", username, password }` -> `{ ok: true, token, username, role, expiresAt }` | `{ ok: false, error }`
  - `{ action: "list", token }` -> `{ ok: true, manuscripts: Manuscript[], logs: StatusLog[] }`
  - `{ action: "create", token, payload: { title, author, email?, targetVolume?, driveUrl?, notes? } }` -> `{ ok: true, manuscript: Manuscript }`
  - `{ action: "updateStatus", token, id, toStatus, targetVolume?, notes? }` -> `{ ok: true, manuscript: Manuscript, log: StatusLog }`

- [ ] **Step 1: Document the `Code.gs` contract and auth mechanism**

In `gas/Code.gs`, store configured users in code/Script Properties as `{ username: { salt, passwordHash, role } }` (using `Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + password)`), so no user database is needed. On `login`, generate a random UUID token, store `{ username, role }` in `CacheService.getScriptCache()` for 6 hours (`21600` seconds), and return it. On every other action, verify `token` from `CacheService`; return `{ ok: false, error: "UNAUTHORIZED" }` if missing/expired.

- [ ] **Step 2: Implement sheet initialization & CRUD in `gas/Code.gs`**

Ensure `Manuscripts` sheet (`id, title, author, email, status, targetVolume, driveUrl, notes, submittedAt, updatedAt`) and `Logs` sheet (`logId, manuscriptId, fromStatus, toStatus, actor, notes, timestamp`) are auto-created with headers if absent. Validate `toStatus` against `['submission', 'review', 'production', 'published', 'rejected']`. Generate `MS-YYYYMMDD-XXXX` IDs. Allow updating `targetVolume` when transitioning status (e.g., into `production` or `published`).

- [ ] **Step 3: Write `gas/README.md` with step-by-step deployment & password hash generation snippet**

Include instructions for creating the Google Sheet, pasting `gas/Code.gs`, running `setupSheets()` once, and deploying as Web App (`Execute as: Me`, `Who has access: Anyone`).

- [ ] **Step 4: Commit**

```bash
git add gas/Code.gs gas/README.md
git commit -m "feat: add Google Apps Script backend with code-configured auth and sheet ledger"
```

---

### Task 4: Frontend API Client & Auth Session Handling

**Files:**
- Create: `src/lib/api.ts`
- Test: `src/lib/api.test.ts`

**Interfaces:**
- Consumes: `Manuscript`, `StatusLog`, `AnyStatus`, `AuthSession` from `src/types/manuscript.ts`.
- Produces: `createApiClient(baseUrl: string)` returning `{ login, list, createManuscript, updateStatus }`, plus `saveSession`, `loadSession`, `clearSession`.

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/api.test.ts
import { describe, it, expect, vi } from 'vitest';
import { createApiClient } from './api';

describe('api client', () => {
  it('sends text/plain JSON body to avoid GAS CORS preflight and throws on UNAUTHORIZED', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: false, error: 'UNAUTHORIZED' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const api = createApiClient('https://script.google.com/macros/s/demo/exec');
    await expect(api.list('bad-token')).rejects.toThrow('UNAUTHORIZED');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://script.google.com/macros/s/demo/exec',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      })
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/api.test.ts`
Expected: FAIL (`./api` not found).

- [ ] **Step 3: Implement `src/lib/api.ts`**

Implement `createApiClient` using `fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(...) })` and session helpers backed by `sessionStorage`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/api.test.ts`
Expected: PASS (1 passed).

- [ ] **Step 5: Commit**

```bash
git add src/lib/api.ts src/lib/api.test.ts
git commit -m "feat: add typed Google Apps Script API client and session storage helpers"
```

---

### Task 5: Login Screen & Auth Gate

**Files:**
- Create: `src/components/LoginScreen.tsx`
- Test: `src/components/LoginScreen.test.tsx`

**Interfaces:**
- Consumes: `AuthSession` from `src/types/manuscript.ts`.
- Produces: `<LoginScreen onLogin={(username: string, password: string) => Promise<void>} error?: string | null loading?: boolean />`.

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/LoginScreen.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LoginScreen } from './LoginScreen';

describe('LoginScreen', () => {
  it('submits username and password on form submit', async () => {
    const onLogin = vi.fn().mockResolvedValue(undefined);
    render(<LoginScreen onLogin={onLogin} />);
    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'editor' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: /masuk/i }));
    expect(onLogin).toHaveBeenCalledWith('editor', 'secret');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/LoginScreen.test.tsx`
Expected: FAIL (`./LoginScreen` not found).

- [ ] **Step 3: Implement `src/components/LoginScreen.tsx`**

Render a clean login card with `Username` and `Password` inputs, inline error banner when `error` is set, and disabled submit button while `loading` is true.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/LoginScreen.test.tsx`
Expected: PASS (1 passed).

- [ ] **Step 5: Commit**

```bash
git add src/components/LoginScreen.tsx src/components/LoginScreen.test.tsx
git commit -m "feat: add LoginScreen component"
```

---

### Task 6: Cash-Flow Dashboard, Kanban/Table Board, Form Modal & Detail Drawer

**Files:**
- Create: `src/components/SummaryCards.tsx`
- Create: `src/components/ManuscriptFormModal.tsx`
- Create: `src/components/ManuscriptBoard.tsx`
- Create: `src/components/ManuscriptDetailDrawer.tsx`
- Create: `src/App.tsx`
- Test: `src/components/ManuscriptBoard.test.tsx`

**Interfaces:**
- Consumes: `Manuscript`, `StatusLog`, `AnyStatus`, `DashboardSummary`, `computeSummary`, `getAgingDays`, `exportManuscriptsCsv`, `createApiClient`, `LoginScreen`.
- Produces: Complete interactive journal tracking UI.

- [ ] **Step 1: Write the failing test**

```tsx
// src/components/ManuscriptBoard.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ManuscriptBoard } from './ManuscriptBoard';
import type { Manuscript } from '../types/manuscript';

const items: Manuscript[] = [
  { id: 'MS-1', title: 'AI in Medicine', author: 'Rina', status: 'submission', submittedAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z' },
  { id: 'MS-2', title: 'Solar Grid', author: 'Tono', status: 'review', submittedAt: '2026-11-10T00:00:00Z', updatedAt: '2026-11-28T00:00:00Z' },
];

describe('ManuscriptBoard', () => {
  it('filters manuscripts by search query and triggers status change', () => {
    const onStatusChange = vi.fn();
    render(<ManuscriptBoard manuscripts={items} onStatusChange={onStatusChange} onSelect={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/cari/i), { target: { value: 'Solar' } });
    expect(screen.queryByText('AI in Medicine')).toBeNull();
    expect(screen.getByText('Solar Grid')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/ManuscriptBoard.test.tsx`
Expected: FAIL (`./ManuscriptBoard` not found).

- [ ] **Step 3: Implement `SummaryCards`, `ManuscriptBoard`, `ManuscriptFormModal`, `ManuscriptDetailDrawer`, and wire them in `src/App.tsx`**

Include:
- `SummaryCards`: 5 KPI cards (`Masuk Bulan Ini`, `Submission`, `Review`, `Production`, `Keluar / Terbit`).
- `ManuscriptBoard`: Search input, volume filter dropdown (`targetVolume`), Kanban/Table view toggle, volume badge on cards/rows, aging badge (`> 14 hari` warning), and status transition dropdown/buttons.
- `ManuscriptFormModal`: Add new manuscript (`Masuk`) with `title`, `author`, `email`, `targetVolume` (opsional, misal `Vol. 5 No. 2 (2026)`), `driveUrl`, `notes`.
- `ManuscriptDetailDrawer`: Shows full metadata (including editable `targetVolume` saat akan masuk `production`/`published`) + chronological status mutation `Logs` for the selected manuscript.
- `App.tsx`: Reads `VITE_GAS_WEBAPP_URL`, manages `AuthSession`, renders `LoginScreen` when unauthenticated, and provides CSV export button.

- [ ] **Step 4: Run all tests and production build**

Run: `npx vitest run && npm run build`
Expected: All tests PASS and `dist/` builds cleanly.

- [ ] **Step 5: Commit**

```bash
git add src/components/ src/App.tsx
git commit -m "feat: implement journal dashboard, board, modal, and detail drawer"
```

---

### Task 7: GitHub Pages Deployment Workflow

**Files:**
- Create: `.github/workflows/deploy.yml`

- [ ] **Step 1: Create `.github/workflows/deploy.yml`**

Configure GitHub Actions on push to `main`: `npm ci`, `npx vitest run`, `npm run build` (with `VITE_GAS_WEBAPP_URL` from GitHub repository `vars` or `secrets`), and `actions/deploy-pages@v4`.

- [ ] **Step 2: Verify build locally**

Run: `npm run build`
Expected: Exit code 0, `dist/index.html` generated.

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/deploy.yml
git commit -m "ci: add GitHub Pages test, build, and deploy workflow"
```
