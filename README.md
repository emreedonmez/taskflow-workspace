# TaskFlow Workspace

[Open TaskFlow Teams](https://taskflow-teams.e-emreedonmez.workers.dev/?lang=en) · [Team service](https://github.com/emreedonmez/taskflow-api/blob/main/docs/teams.md)

Try the shared board with two browsers. Create a board, save your personal key, then invite an editor from Team. Move a card in the second browser and refresh the first one. The board expires after seven days. Use fictional data only. The local workspace below stays on your device. Its data is never copied to the shared board.

TaskFlow Workspace is a local-first project management application. Plan tasks, track project progress, and review team workload in your browser.

[Live demo](https://emreedonmez.github.io/taskflow-workspace/) · [Architecture](docs/architecture.md) · [Test report](docs/test-report.md) · [Türkçe](README.tr.md)

![TaskFlow Workspace overview in the production preview](docs/screenshots/01-Overview-Desktop.png)

## Try the board with a keyboard

1. Open **Pano** (Board) in the demo. Tab to the move handle of a task in the middle column.
2. Press Space to lift it, Right Arrow to move it to **Tamamlandı** (Completed) and Space to drop it.
3. Check the completion rate in the overview. Reload the board to see that the change persists.

Try the same move on a different card but press **Escape** instead of dropping it. The original column, keyboard focus and activity history should be preserved. [Report a keyboard problem](https://github.com/emreedonmez/taskflow-workspace/issues/new?template=keyboard.yml) with the key sequence and browser you used.

The workspace lives in this browser. To switch devices, export a JSON backup in Settings. The [storage adapter](src/storage/workspaceStorage.js) checks links between records and validates the backup version before restoring it. The demo runs independently of [TaskFlow API](https://github.com/emreedonmez/taskflow-api).

## Features

- Create, open, edit, and delete tasks, projects, and team members.
- Move tasks by pointer, keyboard, or a status selector. Search, filter, and sort tasks.
- Review status totals, completion rate, upcoming deadlines, recent activity, and team workload.
- Switch between Turkish and English and light, dark, or system themes.
- Export a versioned JSON backup or task CSV. Preview and confirm a restore.

## Run locally

Use Node.js **24.19.0** and npm. The lockfile records the resolved versions.

```sh
git clone https://github.com/emreedonmez/taskflow-workspace.git
cd taskflow-workspace
npm ci
npm run dev
```

Use the local URL Vite prints. Run `npm run build` for the production bundle and `npm run preview` for a local production smoke test.

## Architecture

```mermaid
flowchart LR
  Pages["React Router pages"] --> Store["React Context + reducer"]
  Store --> Commands["Validated domain commands"]
  Commands --> Storage["Versioned LocalStorage"]
  Store --> Selectors["Derived metrics and filters"]
  Selectors --> Pages
```

React and Vite power the JavaScript application. Tailwind and custom CSS define the interface. Zod validates records and backup payloads. dnd-kit provides the board interaction, Recharts draws the status chart, and Lucide supplies icons. Settings and records share a versioned LocalStorage key. A first visit loads fictional example data. See the [data model](docs/data-model.md) and [architecture](docs/architecture.md).

## Test and deploy

```sh
npm run check
npx playwright install chromium
npm run test:e2e -- --project=chromium
npm audit --audit-level=moderate
```

The aggregate command runs lint, formatting, test coverage, and a build. Browser tests run separately against the production preview. GitHub Actions tests Ubuntu and Windows and runs Chromium on Ubuntu. Netlify uses the checked-in build command, Node pin, output directory, and SPA rewrite. [Deployment instructions](docs/deployment.md)

## Storage limits

Data belongs to the browser profile and origin. Anyone with access to that profile can access the records. The app provides no account or synchronization. Use one tab for editing and export backups before clearing site data or switching origins. A failed save leaves the previously stored records intact. [Security and privacy](docs/security.md)

**Author** Emre Dönmez

## Internship context

Emre Dönmez built this application for **Web Development and JavaScript Project Inventory**, project 2 of 4 in the 20th Cohort of the TNC Group – Software Persona Yazılım / Kariyer Merkezi two-month voluntary internship. The application runs independently of the TaskFlow API.

[Live demo](https://emreedonmez.github.io/taskflow-workspace/) · [Turkish README](README.tr.md) · [Requirements](docs/requirements-traceability.md) · [Test report](docs/test-report.md) · [Deployment](docs/deployment.md)
