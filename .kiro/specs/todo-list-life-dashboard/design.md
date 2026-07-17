# Design Document — Todo List Life Dashboard

## Overview

The Todo List Life Dashboard is a fully client-side, single-page productivity application. It ships as three plain files — `index.html`, `css/style.css`, and `js/app.js` — with zero build tooling and no backend dependency. Opening `index.html` in any modern browser is sufficient to run the application.

The page presents four widgets side-by-side (or stacked on narrow viewports):

| Widget | Responsibility |
|---|---|
| **Greeting** | Live clock, date, and time-of-day greeting |
| **Focus Timer** | 25-minute Pomodoro countdown |
| **Todo List** | CRUD task management with Local Storage persistence |
| **Quick Links** | User-managed website shortcut buttons |

All persistent state lives in `localStorage` under two keys (`"todo-tasks"` and `"quick-links"`). No external libraries are used.

---

## Architecture

### File Structure

```
project-root/
├── index.html          # Single HTML entry point
├── css/
│   └── style.css       # All styling
└── js/
    └── app.js          # All application logic
```

### Execution Flow

```mermaid
graph TD
    A[Browser loads index.html] --> B[CSS parsed & applied]
    A --> C[app.js parsed]
    C --> D[DOMContentLoaded fires]
    D --> E[initGreeting]
    D --> F[initTimer]
    D --> G[initTodoList]
    D --> H[initQuickLinks]
    E --> E1[startClock interval]
    F --> F1[render timer state]
    G --> G1[loadTasks from localStorage]
    G1 --> G2[renderTasks]
    H --> H1[loadLinks from localStorage]
    H1 --> H2[renderLinks]
```

### Module Organization inside `app.js`

`app.js` is organized into six clearly delimited sections using block comments. There are no ES modules or bundlers — the file is a single script that registers all logic in a structured, top-to-bottom readable form:

```
app.js
├── 1. Constants & Configuration
├── 2. Storage Utilities
│   ├── loadFromStorage(key, fallback)
│   └── saveToStorage(key, data)
├── 3. Greeting Widget
│   ├── getGreetingMessage(hour)   ← pure, testable
│   ├── formatTime(date)           ← pure, testable
│   ├── formatDate(date)           ← pure, testable
│   ├── updateGreeting()
│   └── initGreeting()
├── 4. Focus Timer Widget
│   ├── timerState  (object)
│   ├── formatTimerDisplay(seconds) ← pure, testable
│   ├── renderTimer()
│   ├── startTimer()
│   ├── stopTimer()
│   ├── resetTimer()
│   └── initTimer()
├── 5. Todo List Widget
│   ├── tasksState  (array)
│   ├── saveTasks()
│   ├── renderTasks()
│   ├── addTask(description)
│   ├── startInlineEdit(li, id)
│   ├── commitInlineEdit(li, id)
│   ├── cancelInlineEdit(li, id)
│   ├── toggleTask(id)
│   ├── deleteTask(id)
│   └── initTodoList()
├── 6. Quick Links Widget
│   ├── linksState  (array)
│   ├── saveLinks()
│   ├── renderLinks()
│   ├── addLink(label, url)
│   ├── deleteLink(id)
│   └── initQuickLinks()
└── 7. Bootstrap
    └── DOMContentLoaded listener → calls all init functions
```

Pure functions (`getGreetingMessage`, `formatTime`, `formatDate`, `formatTimerDisplay`) are intentionally extracted so they can be unit-tested and property-tested without touching the DOM.

---

## Components and Interfaces

### 1. Greeting Widget

**HTML anchor elements (in `index.html`):**

```html
<section id="widget-greeting">
  <div id="greeting-time"></div>
  <div id="greeting-date"></div>
  <div id="greeting-message"></div>
</section>
```

**`getGreetingMessage(hour)`** — pure function; returns one of three strings based on hour (0–23):

| Hour range | Return value |
|---|---|
| 5–11 | `"Good Morning"` |
| 12–17 | `"Good Afternoon"` |
| 18–23 and 0–4 | `"Good Evening"` |

**`formatTime(date)`** — pure function; returns a string in `HH:MM` format (zero-padded) for any `Date` object.

**`formatDate(date)`** — pure function; returns a human-readable string containing day of week, calendar date, month, and year (e.g., `"Sunday, 13 July 2025"`).

**`updateGreeting()`** — reads `new Date()`, calls the three pure functions above, and writes their results to the three DOM elements.

**`initGreeting()`** — calls `updateGreeting()` once immediately, then schedules `setInterval(updateGreeting, 60_000)`.

---

### 2. Focus Timer Widget

**HTML:**

```html
<section id="widget-timer">
  <div id="timer-display">25:00</div>
  <div id="timer-controls">
    <button id="timer-start">Start</button>
    <button id="timer-stop" disabled>Stop</button>
    <button id="timer-reset">Reset</button>
  </div>
</section>
```

**State object:**

```js
const timerState = {
  totalSeconds: 25 * 60,  // 1500
  remaining: 25 * 60,
  intervalId: null,        // null when not running
  running: false
};
```

**`formatTimerDisplay(seconds)`** — pure function; converts a total-seconds integer to `"MM:SS"` string (e.g., `1500 → "25:00"`, `61 → "01:01"`).

**`renderTimer()`** — writes `formatTimerDisplay(timerState.remaining)` to `#timer-display`. Enables/disables Start and Stop buttons based on `timerState.running`:
- `running === true` → Start disabled, Stop enabled
- `running === false` → Start enabled, Stop disabled

**`startTimer()`** — guards against double-start (`if (timerState.running) return`), sets `running = true`, calls `renderTimer()`, then creates a `setInterval` that decrements `remaining` each second. When `remaining === 0`, calls `stopTimer()` and triggers `alert("Focus session complete!")`.

**`stopTimer()`** — clears the interval, sets `running = false`, calls `renderTimer()`.

**`resetTimer()`** — calls `stopTimer()`, resets `remaining = totalSeconds`, calls `renderTimer()`.

---

### 3. Todo List Widget

**HTML:**

```html
<section id="widget-todo">
  <form id="todo-form">
    <input id="todo-input" type="text" placeholder="Add a task…" />
    <button type="submit">Add</button>
  </form>
  <ul id="todo-list"></ul>
</section>
```

Each rendered task item (normal state):

```html
<li data-id="{task.id}" class="task-item {done ? 'task-done' : ''}">
  <input type="checkbox" class="task-toggle" {done ? 'checked' : ''} />
  <span class="task-text">{task.description}</span>
  <button class="task-edit">Edit</button>
  <button class="task-delete">Delete</button>
</li>
```

During inline edit, the `<span>` and two buttons are replaced with:

```html
<input type="text" class="task-edit-input" value="{task.description}" />
<button class="task-save">Save</button>
<button class="task-cancel">Cancel</button>
```

**State:** `let tasksState = []` — an array of `Task` objects (see Data Models).

**Event delegation** — a single `click` listener and a single `change` listener are attached to `#todo-list`. The handler reads `event.target.closest('li[data-id]')` to identify the task, then dispatches on `event.target`'s class name.

---

### 4. Quick Links Widget

**HTML:**

```html
<section id="widget-links">
  <form id="links-form">
    <input id="links-label" type="text" placeholder="Label" />
    <input id="links-url"   type="url"  placeholder="https://…" />
    <button type="submit">Add</button>
  </form>
  <div id="links-list"></div>
</section>
```

Each rendered link:

```html
<div class="link-item" data-id="{link.id}">
  <a href="{link.url}" target="_blank" rel="noopener noreferrer">{link.label}</a>
  <button class="link-delete" aria-label="Remove {link.label}">×</button>
</div>
```

**State:** `let linksState = []` — an array of `Link` objects (see Data Models).

---

### 5. Storage Utilities

```js
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function saveToStorage(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    // localStorage unavailable — silent fail per requirements
  }
}
```

---

## Data Models

### Task

```js
/**
 * @typedef {Object} Task
 * @property {string}  id          - Unique identifier (crypto.randomUUID() or timestamp-based)
 * @property {string}  description - Non-empty, trimmed task text
 * @property {boolean} done        - Completion status; false on creation
 */
```

Example:

```json
{
  "id": "1720000000000",
  "description": "Write design document",
  "done": false
}
```

### Link

```js
/**
 * @typedef {Object} Link
 * @property {string} id    - Unique identifier
 * @property {string} label - Non-empty display label for the button
 * @property {string} url   - Valid absolute URL string
 */
```

Example:

```json
{
  "id": "1720000001000",
  "label": "GitHub",
  "url": "https://github.com"
}
```

### Storage Schema

| `localStorage` key | Stored value | Schema |
|---|---|---|
| `"todo-tasks"` | JSON string | `Task[]` |
| `"quick-links"` | JSON string | `Link[]` |

### ID Generation

IDs are generated using `crypto.randomUUID()` (supported in all modern browsers), with a fallback to `Date.now().toString() + Math.random().toString(36).slice(2)`. IDs are always strings.

---

## CSS Architecture

### Layout

The four widgets are laid out using a **CSS Grid** container on the `<main>` element:

```css
main {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: auto auto;
  gap: 1.5rem;
  padding: 2rem;
  max-width: 960px;
  margin: 0 auto;
}
```

On narrow viewports (≤ 600 px), the grid collapses to a single column:

```css
@media (max-width: 600px) {
  main { grid-template-columns: 1fr; }
}
```

### Widget Card Style

Each `<section>` widget receives a consistent card treatment:

```css
section {
  background: var(--color-surface);
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}
```

### CSS Custom Properties (Design Tokens)

```css
:root {
  --color-bg:      #f5f5f5;
  --color-surface: #ffffff;
  --color-primary: #4f46e5;
  --color-text:    #1f2937;
  --color-muted:   #6b7280;
  --color-danger:  #ef4444;
  --radius:        8px;
  --font-sans:     system-ui, -apple-system, sans-serif;
}
```

### Flexbox within Widgets

Controls within each widget use Flexbox for row-level alignment:

```css
.task-item       { display: flex; align-items: center; gap: 0.5rem; }
#timer-controls  { display: flex; gap: 0.75rem; justify-content: center; }
.link-item       { display: flex; align-items: center; gap: 0.5rem; }
#todo-form,
#links-form      { display: flex; gap: 0.5rem; }
```

---

## Event Handling Patterns

### Event Delegation

To avoid attaching a listener to every dynamically rendered list item, the Todo List and Quick Links widgets use **event delegation**: a single listener on the container element inspects `event.target` and routes to the appropriate handler.

```js
// Todo List — click delegation
document.getElementById('todo-list').addEventListener('click', (e) => {
  const li = e.target.closest('li[data-id]');
  if (!li) return;
  const id = li.dataset.id;

  if (e.target.matches('.task-delete')) deleteTask(id);
  if (e.target.matches('.task-edit'))   startInlineEdit(li, id);
  if (e.target.matches('.task-save'))   commitInlineEdit(li, id);
  if (e.target.matches('.task-cancel')) cancelInlineEdit(li, id);
});

// Todo List — change delegation (checkbox)
document.getElementById('todo-list').addEventListener('change', (e) => {
  const li = e.target.closest('li[data-id]');
  if (!li) return;
  if (e.target.matches('.task-toggle')) toggleTask(li.dataset.id);
});

// Quick Links — click delegation
document.getElementById('links-list').addEventListener('click', (e) => {
  const item = e.target.closest('[data-id]');
  if (!item) return;
  if (e.target.matches('.link-delete')) deleteLink(item.dataset.id);
});
```

### Form Submit Handlers

Forms prevent default submission, validate, then call state-mutating functions:

```js
document.getElementById('todo-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('todo-input');
  const description = input.value.trim();
  if (!description) return;   // reject empty / whitespace-only
  addTask(description);
  input.value = '';
  input.focus();
});

document.getElementById('links-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const label = document.getElementById('links-label').value.trim();
  const url   = document.getElementById('links-url').value.trim();
  if (!label || !url) return;  // reject empty fields
  addLink(label, url);
  document.getElementById('links-label').value = '';
  document.getElementById('links-url').value   = '';
});
```

### Timer Controls

Individual `click` listeners are attached to the three static timer buttons:

```js
document.getElementById('timer-start').addEventListener('click', startTimer);
document.getElementById('timer-stop').addEventListener('click',  stopTimer);
document.getElementById('timer-reset').addEventListener('click', resetTimer);
```

---

## Local Storage Read/Write Strategy

### Write-Through on Every Mutation

Every state-mutating function immediately calls `saveTasks()` or `saveLinks()` after updating the in-memory array. This ensures `localStorage` is always consistent with the visible UI within the same synchronous call stack.

```js
function addTask(description) {
  const task = { id: generateId(), description, done: false };
  tasksState.push(task);
  saveTasks();     // write-through to localStorage
  renderTasks();   // re-render from tasksState
}
```

The same pattern applies to `editTask`, `toggleTask`, `deleteTask`, `addLink`, and `deleteLink`.

### Load on Init

`initTodoList()` calls `loadFromStorage("todo-tasks", [])` once at startup. The result becomes the initial `tasksState`. `renderTasks()` is then called immediately. Same pattern for `initQuickLinks()`.

### Error Containment

- `loadFromStorage` wraps both `localStorage.getItem` and `JSON.parse` in `try/catch`. On any failure it returns the caller-supplied fallback (empty array). The app continues operating in-memory only.
- `saveToStorage` wraps `localStorage.setItem` in `try/catch` and silently discards errors (quota exceeded, private browsing restrictions). In-memory state remains correct.

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` unavailable on load | `loadFromStorage` catches and returns `[]`; app operates in-memory |
| `JSON.parse` fails on stored data | `loadFromStorage` catches and returns `[]` |
| `localStorage.setItem` throws (quota) | `saveToStorage` silently discards; in-memory state unaffected |
| Empty task description submitted | `trim()` → empty string; form handler returns before calling `addTask` |
| Whitespace-only task description | `trim()` → empty string; same early return |
| Invalid URL for link | `new URL(url)` constructor throws inside `addLink`; function returns without mutation |
| Empty label or URL for link | Form handler guards both fields with `!label || !url` check |
| Inline edit confirmed with whitespace | `commitInlineEdit` calls `trim()`; empty result → calls `cancelInlineEdit` instead |
| Timer reaches 00:00 | Interval detects `remaining === 0`, calls `stopTimer()`, then `alert()` |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Task list serialization round-trip

*For any* valid array of Task objects, serializing the array to JSON and then deserializing it back SHALL produce an array that is deeply equal to the original — every task's `id`, `description`, and `done` value is preserved.

**Validates: Requirements 5.5**

---

### Property 2: Link list serialization round-trip

*For any* valid array of Link objects, serializing the array to JSON and then deserializing it back SHALL produce an array that is deeply equal to the original — every link's `id`, `label`, and `url` value is preserved.

**Validates: Requirements 5.6**

---

### Property 3: Whitespace-only task descriptions are always rejected

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines, or any combination thereof), attempting to add it as a task SHALL leave the task list length unchanged and the task list contents unmodified.

**Validates: Requirements 3.2**

---

### Property 4: Valid task addition grows the list by exactly one

*For any* existing task list state and any non-empty, non-whitespace-only task description, adding that task SHALL result in the task list length increasing by exactly one, and the newly added task SHALL have the given description (trimmed) and `done: false`.

**Validates: Requirements 3.1**

---

### Property 5: Toggle completion is self-inverse

*For any* task in any task list state, toggling that task's completion status twice (on then off, or off then on) SHALL restore the `done` value to its original state.

**Validates: Requirements 3.6**

---

### Property 6: Greeting message is exhaustive and non-overlapping across all hours

*For any* integer hour in the range [0, 23], `getGreetingMessage(hour)` SHALL return exactly one of `"Good Morning"`, `"Good Afternoon"`, or `"Good Evening"`. The three return values SHALL be determined solely by the hour ranges 5–11, 12–17, and (18–23 ∪ 0–4) respectively, with no hour mapping to more than one greeting.

**Validates: Requirements 1.3, 1.4, 1.5**

---

### Property 7: Whitespace label or empty URL is always rejected for links

*For any* add-link submission where the label is composed entirely of whitespace characters or the URL field is empty, the link list SHALL remain unchanged in both length and content.

**Validates: Requirements 4.6**

---

### Property 8: Valid inline edit updates the task description

*For any* task in the list and any non-empty, non-whitespace-only new description string, committing an inline edit SHALL update that task's description to the trimmed new value while leaving all other tasks and their `done` states unchanged.

**Validates: Requirements 3.4**

---

### Property 9: Whitespace or cancelled inline edit discards changes

*For any* task in the list and any string composed entirely of whitespace, attempting to commit an inline edit with that string SHALL leave the task's description equal to its original value.

**Validates: Requirements 3.5**

---

### Property 10: Time format always produces HH:MM

*For any* integer hour in [0, 23] and any integer minute in [0, 59], `formatTime` SHALL return a string of exactly 5 characters matching the pattern `HH:MM`, where both hour and minute are zero-padded to two digits.

**Validates: Requirements 1.1**

---

### Property 11: Write-through — tasks state is always reflected in localStorage

*For any* sequence of task mutations (add, edit, toggle, delete), the value stored at `localStorage["todo-tasks"]` after each mutation SHALL equal `JSON.stringify(tasksState)`.

**Validates: Requirements 3.8, 5.2**

---

### Property 12: Write-through — links state is always reflected in localStorage

*For any* sequence of link mutations (add, delete), the value stored at `localStorage["quick-links"]` after each mutation SHALL equal `JSON.stringify(linksState)`.

**Validates: Requirements 4.4, 5.3**

---

### Property Reflection

After reviewing all twelve properties:

- **Properties 1 and 2** address the same serialization round-trip pattern but for distinct schemas (`Task[]` vs `Link[]`). Both must be independently verified. No redundancy.
- **Properties 3 and 4** are complementary: rejection path vs success path for task addition. Neither subsumes the other.
- **Properties 8 and 9** are complementary: success path vs rejection path for inline edit. Neither subsumes the other.
- **Property 5** (toggle self-inverse) is an idempotence property independent of all others.
- **Property 6** (greeting exhaustiveness) tests a pure classification function; independent of all other properties.
- **Properties 7** mirrors Property 3 for the links domain but validates different inputs and a different list. Not redundant.
- **Property 10** (time format) tests `formatTime`, a pure formatting function. Not covered by any other property.
- **Properties 11 and 12** test write-through consistency for two distinct storage keys and state arrays. Not redundant.

No properties are redundant. All twelve are retained.

---

## Testing Strategy

### Dual Testing Approach

Testing combines **example-based unit tests** for specific scenarios and **property-based tests** for universal correctness guarantees.

### Recommended Tooling

- **Test runner**: [Vitest](https://vitest.dev/) — zero-config, no build pipeline required for this project's pure-JS functions when tested in isolation
- **Property-based testing library**: [fast-check](https://fast-check.dev/) — well-maintained, first-class TypeScript/JS support, no dependencies
- Run with `vitest --run` for single execution (no watch mode required in CI)

### Structuring Testable Code

The key design decision that enables testing is extracting pure functions from DOM-coupled side effects. All testable functions take plain values and return plain values:

```
testable (pure functions):
  getGreetingMessage(hour)
  formatTime(date)
  formatDate(date)
  formatTimerDisplay(seconds)
  addTask / toggleTask / deleteTask / editTask (operating on plain arrays)
  loadFromStorage / saveToStorage (with mocked localStorage)

not unit-tested (side effects only):
  updateGreeting() — writes to DOM
  renderTasks()    — writes to DOM
  renderLinks()    — writes to DOM
  renderTimer()    — writes to DOM
```

### Example / Unit Tests

Concrete scenarios to cover:

- **Greeting**: hour 5 → "Good Morning"; hour 12 → "Good Afternoon"; hour 18 → "Good Evening"; hour 0 → "Good Evening"; hour 4 → "Good Evening"; hour 11 → "Good Morning"
- **Timer**: initial state displays "25:00"; start decrements remaining by 1 per tick (fake timers); stop pauses decrement; reset restores `remaining = 1500`; button states match `running` flag
- **Todo**: empty string rejected; whitespace string rejected; adding task creates item with `done: false`; toggling flips `done`; deleting removes by id; editing updates description
- **Quick Links**: empty label rejected; empty URL rejected; adding link includes in `linksState`; deleting removes from `linksState`
- **Storage**: `loadFromStorage` returns fallback on null; returns fallback on malformed JSON; `saveToStorage` writes correct JSON

### Property-Based Tests

Minimum **100 iterations** per property (fast-check default). Each test is tagged with a comment referencing the design property it validates.

Tag format: `// Feature: todo-list-life-dashboard, Property N: <short property description>`

| Design Property | fast-check Arbitraries | Assertion |
|---|---|---|
| Property 1 | `fc.array(taskArbitrary)` | `JSON.parse(JSON.stringify(arr))` deep-equals `arr` |
| Property 2 | `fc.array(linkArbitrary)` | `JSON.parse(JSON.stringify(arr))` deep-equals `arr` |
| Property 3 | `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` | `tasksState` unchanged after attempted add |
| Property 4 | `fc.array(taskArbitrary)` + `fc.string().filter(s => s.trim())` | Length increases by 1; new task has correct description and `done: false` |
| Property 5 | `fc.array(taskArbitrary, {minLength: 1})` | Toggle twice restores original `done` |
| Property 6 | `fc.integer({min: 0, max: 23})` | Return value is one of three strings; correct string for each range |
| Property 7 | whitespace `fc.string` + empty URL | `linksState` unchanged |
| Property 8 | `fc.array(taskArbitrary, {minLength: 1})` + non-empty description | Task description updated; all others unchanged |
| Property 9 | `fc.array(taskArbitrary, {minLength: 1})` + whitespace string | Task description unchanged |
| Property 10 | `fc.integer({min: 0, max: 23})` × `fc.integer({min: 0, max: 59})` | Result matches `/^\d{2}:\d{2}$/` |
| Property 11 | mutation sequences on `tasksState` with mocked `localStorage` | `localStorage["todo-tasks"] === JSON.stringify(tasksState)` after each op |
| Property 12 | mutation sequences on `linksState` with mocked `localStorage` | `localStorage["quick-links"] === JSON.stringify(linksState)` after each op |
