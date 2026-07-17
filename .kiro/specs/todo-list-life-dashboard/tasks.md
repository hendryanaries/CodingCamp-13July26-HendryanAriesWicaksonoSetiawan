# Implementation Plan: Todo List Life Dashboard

## Overview

Implement a fully client-side, single-page productivity dashboard using plain HTML, CSS, and Vanilla JavaScript. The app ships as three files (`index.html`, `css/style.css`, `js/app.js`) with zero build tooling. Tasks are ordered so each step produces runnable, integrated code before the next step extends it.

---

## Tasks

- [x] 1. Scaffold project file structure and constants
  - Create `index.html` at the project root with a valid HTML5 boilerplate: `<meta charset>`, `<meta name="viewport">`, `<title>`, `<link>` to `css/style.css`, and `<script defer src="js/app.js">`
  - Create `css/style.css` as an empty file (populated in task 2)
  - Create `js/app.js` as an empty file (populated in subsequent tasks)
  - Verify the file tree matches `project-root/index.html`, `css/style.css`, `js/app.js`
  - _Requirements: 6.1, 6.5_

- [x] 2. Build the complete HTML widget structure in `index.html`
  - Add a `<main>` element that wraps all four `<section>` widgets
  - Add `<section id="widget-greeting">` with child `<div id="greeting-time">`, `<div id="greeting-date">`, `<div id="greeting-message">`
  - Add `<section id="widget-timer">` with `<div id="timer-display">25:00</div>` and `<div id="timer-controls">` containing `<button id="timer-start">`, `<button id="timer-stop" disabled>`, `<button id="timer-reset">`
  - Add `<section id="widget-todo">` with `<form id="todo-form">` (`<input id="todo-input">` + submit button) and `<ul id="todo-list">`
  - Add `<section id="widget-links">` with `<form id="links-form">` (`<input id="links-label">`, `<input id="links-url" type="url">`, submit button) and `<div id="links-list">`
  - All IDs must exactly match the design document to ensure JS selectors work
  - _Requirements: 6.3, 6.1_

- [x] 3. Implement CSS design tokens, global resets, and grid layout in `css/style.css`
  - [x] 3.1 Write CSS custom properties (design tokens) and global base styles
    - Define all `:root` custom properties: `--color-bg`, `--color-surface`, `--color-primary`, `--color-text`, `--color-muted`, `--color-danger`, `--radius`, `--font-sans`
    - Apply `box-sizing: border-box` reset; set `body` background to `var(--color-bg)` and font to `var(--font-sans)`
    - _Requirements: 6.1_

  - [x] 3.2 Implement CSS Grid layout for `<main>` and widget card styles
    - Set `main` to a 2-column grid with `gap: 1.5rem`, `padding: 2rem`, `max-width: 960px`, `margin: 0 auto`
    - Style each `section` as a card: `background: var(--color-surface)`, `border-radius: 12px`, `padding: 1.5rem`, `box-shadow`
    - Add responsive breakpoint: `@media (max-width: 600px) { main { grid-template-columns: 1fr; } }`
    - _Requirements: 6.3_

  - [x] 3.3 Add Flexbox styles for within-widget controls and task/link items
    - `.task-item { display: flex; align-items: center; gap: 0.5rem; }`
    - `#timer-controls { display: flex; gap: 0.75rem; justify-content: center; }`
    - `.link-item { display: flex; align-items: center; gap: 0.5rem; }`
    - `#todo-form, #links-form { display: flex; gap: 0.5rem; }`
    - Add `.task-done` style (e.g., `text-decoration: line-through; color: var(--color-muted)`)
    - Add button and input base styles for consistent appearance
    - _Requirements: 6.3_

- [x] 4. Implement Storage Utilities section in `js/app.js`
  - [x] 4.1 Write the Constants & Configuration section and Storage Utilities
    - Add `Section 1: Constants & Configuration` block comment; define `STORAGE_KEYS = { TASKS: 'todo-tasks', LINKS: 'quick-links' }` and `TIMER_DURATION = 25 * 60`
    - Add `Section 2: Storage Utilities` block comment
    - Implement `loadFromStorage(key, fallback)`: wraps `localStorage.getItem` and `JSON.parse` in `try/catch`; returns `fallback` if value is `null` or if parsing throws
    - Implement `saveToStorage(key, data)`: wraps `localStorage.setItem(key, JSON.stringify(data))` in `try/catch`; silently discards errors
    - Implement `generateId()`: returns `crypto.randomUUID()` with fallback to `Date.now().toString() + Math.random().toString(36).slice(2)`
    - _Requirements: 5.1, 5.4, 3.10, 4.7_

  - [ ]* 4.2 Write property tests for serialization round-trip (Properties 1 and 2)
    - Create `js/app.test.js` with Vitest + fast-check setup
    - **Property 1: Task list serialization round-trip** — `fc.array(taskArbitrary)` → `JSON.parse(JSON.stringify(arr))` deep-equals `arr`
    - **Validates: Requirements 5.5**
    - **Property 2: Link list serialization round-trip** — `fc.array(linkArbitrary)` → `JSON.parse(JSON.stringify(arr))` deep-equals `arr`
    - **Validates: Requirements 5.6**
    - Tag each test: `// Feature: todo-list-life-dashboard, Property 1/2`

- [x] 5. Implement Greeting Widget in `js/app.js`
  - [x] 5.1 Implement pure Greeting helper functions
    - Add `Section 3: Greeting Widget` block comment
    - Implement `getGreetingMessage(hour)`: returns `"Good Morning"` for hours 5–11, `"Good Afternoon"` for 12–17, `"Good Evening"` for all other hours (0–4 and 18–23)
    - Implement `formatTime(date)`: returns a zero-padded `HH:MM` string from a `Date` object
    - Implement `formatDate(date)`: returns a human-readable string (e.g., `"Sunday, 13 July 2025"`) using `toLocaleDateString` or manual formatting
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [ ]* 5.2 Write property tests for greeting pure functions (Properties 6 and 10)
    - **Property 6: Greeting message exhaustive and non-overlapping** — `fc.integer({min:0, max:23})` → return value is one of three exact strings; correct string per range
    - **Validates: Requirements 1.3, 1.4, 1.5**
    - **Property 10: formatTime always produces HH:MM** — `fc.integer({min:0,max:23})` × `fc.integer({min:0,max:59})` → result matches `/^\d{2}:\d{2}$/`
    - **Validates: Requirements 1.1**

  - [x] 5.3 Implement `updateGreeting()` and `initGreeting()`
    - Implement `updateGreeting()`: reads `new Date()`, calls the three pure helpers, writes results to `#greeting-time`, `#greeting-date`, `#greeting-message`
    - Implement `initGreeting()`: calls `updateGreeting()` once immediately, then schedules `setInterval(updateGreeting, 60_000)`
    - _Requirements: 1.1, 1.2_

- [x] 6. Implement Focus Timer Widget in `js/app.js`
  - [x] 6.1 Implement timer state, pure display function, and `renderTimer()`
    - Add `Section 4: Focus Timer Widget` block comment
    - Define `timerState` object: `{ totalSeconds: TIMER_DURATION, remaining: TIMER_DURATION, intervalId: null, running: false }`
    - Implement `formatTimerDisplay(seconds)`: pure function converting total seconds to `"MM:SS"` string with zero-padding
    - Implement `renderTimer()`: writes formatted display to `#timer-display`; sets `#timer-start` disabled when `running`, enables it when not; sets `#timer-stop` enabled when `running`, disables it when not
    - _Requirements: 2.1, 2.7, 2.8_

  - [ ]* 6.2 Write unit tests for `formatTimerDisplay`
    - Test: `1500 → "25:00"`, `61 → "01:01"`, `0 → "00:00"`, `59 → "00:59"`, `3600 → "60:00"`
    - _Requirements: 2.1_

  - [x] 6.3 Implement `startTimer()`, `stopTimer()`, `resetTimer()`, and `initTimer()`
    - Implement `startTimer()`: guards `if (timerState.running) return`; sets `running = true`; calls `renderTimer()`; creates `setInterval` decrementing `remaining` each second; when `remaining === 0` calls `stopTimer()` then `alert("Focus session complete!")`
    - Implement `stopTimer()`: clears the interval, sets `running = false`, calls `renderTimer()`
    - Implement `resetTimer()`: calls `stopTimer()`, sets `remaining = totalSeconds`, calls `renderTimer()`
    - Implement `initTimer()`: calls `renderTimer()` to set initial display; attaches `click` listeners to `#timer-start`, `#timer-stop`, `#timer-reset`
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

- [x] 7. Checkpoint — verify structural integration
  - Open `index.html` in a browser; confirm all four widget sections render with correct layout
  - Confirm greeting widget shows time, date, and greeting message on load
  - Confirm timer shows "25:00", Start/Reset are enabled, Stop is disabled; clicking Start counts down; Stop pauses; Reset restores
  - Run any existing unit tests: `npx vitest --run`

- [x] 8. Implement Todo List Widget in `js/app.js`
  - [x] 8.1 Implement `tasksState`, `saveTasks()`, and `renderTasks()`
    - Add `Section 5: Todo List Widget` block comment
    - Declare `let tasksState = []`
    - Implement `saveTasks()`: calls `saveToStorage(STORAGE_KEYS.TASKS, tasksState)`
    - Implement `renderTasks()`: clears `#todo-list`, then for each task in `tasksState` creates an `<li data-id>` with checkbox, `<span class="task-text">`, Edit button, and Delete button; applies `task-done` class when `task.done === true`
    - _Requirements: 3.9, 5.2_

  - [x] 8.2 Implement `addTask(description)` and the todo form submit handler
    - Implement `addTask(description)`: creates a `Task` object with `generateId()`, trimmed description, `done: false`; pushes to `tasksState`; calls `saveTasks()` then `renderTasks()`
    - Attach `submit` listener to `#todo-form`: `e.preventDefault()`; trim input value; return early if empty; call `addTask`; clear and focus input
    - _Requirements: 3.1, 3.2, 3.8_

  - [ ]* 8.3 Write property tests for task addition (Properties 3 and 4)
    - **Property 3: Whitespace-only descriptions are always rejected** — `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` → `tasksState` length unchanged
    - **Validates: Requirements 3.2**
    - **Property 4: Valid addition grows list by exactly one** — `fc.array(taskArbitrary)` + non-empty non-whitespace string → length +1; new task has correct description and `done: false`
    - **Validates: Requirements 3.1**

  - [x] 8.4 Implement `toggleTask(id)` and `deleteTask(id)`
    - Implement `toggleTask(id)`: finds task by id, flips `done`; calls `saveTasks()` then `renderTasks()`
    - Implement `deleteTask(id)`: filters out task with matching id; calls `saveTasks()` then `renderTasks()`
    - _Requirements: 3.6, 3.7, 3.8_

  - [ ]* 8.5 Write property test for toggle self-inverse (Property 5)
    - **Property 5: Toggle completion is self-inverse** — `fc.array(taskArbitrary, {minLength:1})` → toggle task twice restores original `done`
    - **Validates: Requirements 3.6**

  - [x] 8.6 Implement inline edit: `startInlineEdit()`, `commitInlineEdit()`, `cancelInlineEdit()`
    - Implement `startInlineEdit(li, id)`: replaces `<span>` and Edit/Delete buttons with `<input class="task-edit-input">` (pre-filled), Save button, Cancel button
    - Implement `commitInlineEdit(li, id)`: reads input value, trims; if empty calls `cancelInlineEdit`; else updates task description in `tasksState`, calls `saveTasks()` then `renderTasks()`
    - Implement `cancelInlineEdit(li, id)`: calls `renderTasks()` to restore original display
    - _Requirements: 3.3, 3.4, 3.5, 3.8_

  - [ ]* 8.7 Write property tests for inline edit (Properties 8 and 9)
    - **Property 8: Valid inline edit updates task description** — non-empty non-whitespace description → task description updated; other tasks unchanged
    - **Validates: Requirements 3.4**
    - **Property 9: Whitespace inline edit discards changes** — whitespace string → task description unchanged
    - **Validates: Requirements 3.5**

  - [x] 8.8 Attach event delegation listeners and implement `initTodoList()`
    - Attach `click` event delegation to `#todo-list`: route to `deleteTask`, `startInlineEdit`, `commitInlineEdit`, `cancelInlineEdit` based on `event.target` class
    - Attach `change` event delegation to `#todo-list`: route to `toggleTask` for `.task-toggle` targets
    - Implement `initTodoList()`: loads `tasksState = loadFromStorage(STORAGE_KEYS.TASKS, [])`; calls `renderTasks()`; attaches all event listeners
    - _Requirements: 3.9, 3.10_

  - [ ]* 8.9 Write property test for write-through consistency (Property 11)
    - **Property 11: Tasks state always reflected in localStorage after mutation** — any sequence of add/toggle/delete operations → `localStorage["todo-tasks"] === JSON.stringify(tasksState)` after each op (use mocked localStorage)
    - **Validates: Requirements 3.8, 5.2**

- [x] 9. Implement Quick Links Widget in `js/app.js`
  - [x] 9.1 Implement `linksState`, `saveLinks()`, `renderLinks()`, and `deleteLink(id)`
    - Add `Section 6: Quick Links Widget` block comment
    - Declare `let linksState = []`
    - Implement `saveLinks()`: calls `saveToStorage(STORAGE_KEYS.LINKS, linksState)`
    - Implement `renderLinks()`: clears `#links-list`; for each link renders a `<div class="link-item" data-id>` containing an `<a href target="_blank" rel="noopener noreferrer">` and a `<button class="link-delete" aria-label="Remove {label}">×</button>`
    - Implement `deleteLink(id)`: filters out link with matching id; calls `saveLinks()` then `renderLinks()`
    - _Requirements: 4.2, 4.3, 4.4, 4.5_

  - [x] 9.2 Implement `addLink(label, url)`, form submit handler, event delegation, and `initQuickLinks()`
    - Implement `addLink(label, url)`: validates `label.trim()` and `url.trim()` are both non-empty; validates URL with `new URL(url)` (return early on throw); creates Link object with `generateId()`; pushes to `linksState`; calls `saveLinks()` then `renderLinks()`
    - Attach `submit` listener to `#links-form`: `e.preventDefault()`; read and trim label and url; return early if either is empty; call `addLink`; clear both inputs
    - Attach `click` event delegation to `#links-list`: if `event.target.matches('.link-delete')` call `deleteLink(item.dataset.id)`
    - Implement `initQuickLinks()`: loads `linksState = loadFromStorage(STORAGE_KEYS.LINKS, [])`; calls `renderLinks()`; attaches form submit listener and click delegation
    - _Requirements: 4.1, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 9.3 Write property tests for Quick Links (Properties 7 and 12)
    - **Property 7: Whitespace label or empty URL is always rejected** — whitespace label or empty url → `linksState` unchanged
    - **Validates: Requirements 4.6**
    - **Property 12: Links state always reflected in localStorage after mutation** — any sequence of add/delete → `localStorage["quick-links"] === JSON.stringify(linksState)` (mocked localStorage)
    - **Validates: Requirements 4.4, 5.3**

- [x] 10. Implement Bootstrap section in `js/app.js`
  - Add `Section 7: Bootstrap` block comment
  - Add a single `DOMContentLoaded` event listener that calls `initGreeting()`, `initTimer()`, `initTodoList()`, `initQuickLinks()` in that order
  - Confirm all `init*` functions are defined before this listener in the file (top-to-bottom execution)
  - _Requirements: 6.1, 6.4_

- [x] 11. Final checkpoint — integration and cross-widget verification
  - Ensure all tests pass: `npx vitest --run`
  - Open `index.html` directly in Chrome, Firefox, and Edge; verify all four widgets load correctly
  - Verify greeting updates correctly for morning/afternoon/evening hours
  - Verify timer: Start → counts down; Stop → pauses; Reset → returns to 25:00; alert fires at 00:00
  - Verify todo: add task, edit task, toggle checkbox, delete task; reload page and confirm persistence
  - Verify quick links: add link, confirm it opens in new tab, delete link; reload page and confirm persistence
  - Verify responsive layout collapses to single column at ≤ 600 px viewport width
  - _Requirements: 6.2, 6.4_

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP; they add property-based and unit tests but do not change runtime behavior
- Each task references specific requirements for traceability
- `js/app.test.js` requires Vitest and fast-check; install with `npm init -y && npm install --save-dev vitest@1.6.0 fast-check@3.20.0`, then run `npx vitest --run`
- Property tests operate on pure functions and in-memory state arrays — no DOM or browser APIs needed in test context
- All DOM-mutating functions (`renderTasks`, `renderLinks`, `renderTimer`, `updateGreeting`) are deliberately excluded from property testing; they are covered by the manual verification checkpoint

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["3.1"] },
    { "id": 1, "tasks": ["3.2", "4.1"] },
    { "id": 2, "tasks": ["3.3", "4.2", "5.1"] },
    { "id": 3, "tasks": ["5.2", "5.3", "6.1", "8.1"] },
    { "id": 4, "tasks": ["6.2", "6.3", "8.2", "9.1"] },
    { "id": 5, "tasks": ["8.3", "8.4", "9.2"] },
    { "id": 6, "tasks": ["8.5", "8.6", "9.3"] },
    { "id": 7, "tasks": ["8.7", "8.8"] },
    { "id": 8, "tasks": ["8.9"] }
  ]
}
```
