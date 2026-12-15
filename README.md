# TaskFlow

A modern full-stack task management web application for creating, updating, and tracking tasks.

## Features

- **Create & Edit Tasks**: Quick creation modal (`N` shortcut) and slide-over detail drawer with title, notes, status, priority, project tag, due date, and checklist subtasks.
- **Multiple Views**:
  - **Board (Kanban)**: Drag-and-drop across `To Do`, `In Progress`, `In Review`, and `Done` columns, plus inline status switching.
  - **List**: Scannable table view with one-click completion, inline status/priority dropdowns, and quick delete.
  - **Timeline**: Chronological deadline buckets (`Overdue`, `Due Today`, `Upcoming`, `Later`, `No Due Date`, `Completed`).
- **Live Tracking & Insights**: Real-time completion progress bar, overdue alerts, clickable KPI cards, subtask progress bars, and per-task activity history.
- **Filtering & Preferences**: Search (`/` shortcut), filter by status, priority, tag, or overdue state, sort options, and Undo toast on task deletion.
- **Persistent SQLite Storage**: Zero-external-DB setup using Node.js built-in `node:sqlite` (`data/taskflow.db`).

## Getting Started

```bash
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend API: `http://localhost:3001`

### Production Build & Run

```bash
npm run build
npm start
```

### Run Tests

```bash
npm test
```
