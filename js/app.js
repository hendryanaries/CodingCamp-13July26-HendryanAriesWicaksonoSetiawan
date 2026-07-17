// app.js — Todo List Life Dashboard

/* =============================================================================
   Section 1: Constants & Configuration
   ============================================================================= */

const STORAGE_KEYS = {
  TASKS: 'todo-tasks',
  LINKS: 'quick-links',
  THEME: 'dashboard-theme',
  USER_NAME: 'dashboard-username',
};

const TIMER_DURATION = 25 * 60; // 1500 seconds

/* =============================================================================
   Section 2: Storage Utilities
   ============================================================================= */

/**
 * Loads and parses a value from localStorage.
 * Returns `fallback` if the key does not exist or if JSON parsing fails.
 *
 * @param {string} key - The localStorage key to read.
 * @param {*} fallback - The value to return on failure.
 * @returns {*} The parsed value, or `fallback`.
 */
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

/**
 * Serializes `data` to JSON and writes it to localStorage under `key`.
 * Errors (quota exceeded, private-browsing restrictions) are silently discarded.
 *
 * @param {string} key - The localStorage key to write.
 * @param {*} data - The value to serialize and store.
 */
function saveToStorage(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    // localStorage unavailable — silent fail per requirements
  }
}

/**
 * Generates a unique string identifier.
 * Uses `crypto.randomUUID()` when available; falls back to a timestamp +
 * random suffix when the Crypto API is unavailable.
 *
 * @returns {string} A unique ID string.
 */
function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString() + Math.random().toString(36).slice(2);
}

/* =============================================================================
   Section 3: Greeting Widget
   ============================================================================= */

/**
 * Returns a time-of-day greeting string based on the given hour (0–23).
 *
 * | Hour range      | Return value       |
 * |-----------------|--------------------|
 * | 5–11            | "Good Morning"     |
 * | 12–17           | "Good Afternoon"   |
 * | 18–23 and 0–4   | "Good Evening"     |
 *
 * @param {number} hour - Integer in the range [0, 23].
 * @returns {"Good Morning"|"Good Afternoon"|"Good Evening"}
 */
function getGreetingMessage(hour) {
  if (hour >= 5 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  return 'Good Evening';
}

/**
 * Formats a Date object as a zero-padded HH:MM string.
 *
 * @param {Date} date - Any valid Date object.
 * @returns {string} Time string in "HH:MM" format (e.g., "08:05", "23:59").
 */
function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Formats a Date object as a human-readable date string.
 * Example output: "Sunday, 13 July 2025"
 *
 * @param {Date} date - Any valid Date object.
 * @returns {string} Human-readable date string with day of week, day, month, and year.
 */
function formatDate(date) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Reads the current time, formats it, and writes the results to the
 * three greeting DOM elements:
 *   - #greeting-time    → "HH:MM" formatted time
 *   - #greeting-date    → human-readable date string
 *   - #greeting-message → time-of-day greeting
 */
function updateGreeting() {
  const now = new Date();
  document.getElementById('greeting-time').textContent = formatTime(now);
  document.getElementById('greeting-date').textContent = formatDate(now);
  const greeting = getGreetingMessage(now.getHours());
  const name = loadFromStorage(STORAGE_KEYS.USER_NAME, '');
  document.getElementById('greeting-message').textContent =
    name ? `${greeting}, ${name}!` : `${greeting}!`;
  document.getElementById('greeting-name-display').textContent =
    name ? name : 'Set your name';
}

/**
 * Initialises the greeting widget.
 * Calls `updateGreeting()` immediately so the widget shows correct values
 * on page load, then schedules it to refresh every 60 seconds so the
 * clock and greeting stay in sync without a full page reload.
 */
function initGreeting() {
  updateGreeting();
  setInterval(updateGreeting, 60_000);
}

/* =============================================================================
   Section 4: Focus Timer Widget
   ============================================================================= */

const timerState = {
  totalSeconds: TIMER_DURATION, // 1500
  remaining: TIMER_DURATION,
  intervalId: null,             // null when not running
  running: false,
};

/**
 * Converts a total-seconds integer to a zero-padded "MM:SS" string.
 *
 * @param {number} seconds - Non-negative integer representing total seconds.
 * @returns {string} Time string in "MM:SS" format (e.g., 1500 → "25:00", 61 → "01:01").
 */
function formatTimerDisplay(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Renders the current timer state to the DOM.
 * - Writes the formatted remaining time to #timer-display.
 * - Disables #timer-start when running; enables it when not running.
 * - Enables #timer-stop when running; disables it when not running.
 */
function renderTimer() {
  document.getElementById('timer-display').textContent =
    formatTimerDisplay(timerState.remaining);

  const startBtn = document.getElementById('timer-start');
  const stopBtn  = document.getElementById('timer-stop');

  startBtn.disabled = timerState.running;
  stopBtn.disabled  = !timerState.running;
}

/**
 * Starts the focus timer countdown.
 * Guards against double-start — if the timer is already running, returns immediately.
 * Sets `running = true`, renders the updated button states, then creates a
 * 1-second interval that decrements `remaining` on each tick.
 * When `remaining` reaches 0, stops the timer and alerts the user.
 */
function startTimer() {
  if (timerState.running) return;

  timerState.running = true;
  renderTimer();

  timerState.intervalId = setInterval(() => {
    timerState.remaining -= 1;
    renderTimer();

    if (timerState.remaining === 0) {
      stopTimer();
      alert('Focus session complete!');
    }
  }, 1000);
}

/**
 * Stops the focus timer countdown.
 * Clears the active interval, sets `running = false`, and re-renders the timer
 * so button states reflect the stopped state.
 */
function stopTimer() {
  clearInterval(timerState.intervalId);
  timerState.intervalId = null;
  timerState.running = false;
  renderTimer();
}

/**
 * Resets the focus timer to its initial state.
 * Stops any running countdown, restores `remaining` to `totalSeconds`, and
 * re-renders so the display returns to "25:00".
 */
function resetTimer() {
  stopTimer();
  timerState.remaining = timerState.totalSeconds;
  renderTimer();
}

/**
 * Initialises the Focus Timer widget.
 * Renders the initial display ("25:00") and attaches click listeners to the
 * Start, Stop, and Reset buttons.
 */
function initTimer() {
  renderTimer();

  document.getElementById('timer-start').addEventListener('click', startTimer);
  document.getElementById('timer-stop').addEventListener('click', stopTimer);
  document.getElementById('timer-reset').addEventListener('click', resetTimer);
}

/* =============================================================================
   Section 6: Quick Links Widget
   ============================================================================= */

/** @type {Array<{id: string, label: string, url: string}>} */
let linksState = [];

/**
 * Persists the current `linksState` array to localStorage.
 * Errors are silently discarded by the underlying `saveToStorage` utility.
 */
function saveLinks() {
  saveToStorage(STORAGE_KEYS.LINKS, linksState);
}

/**
 * Renders the current `linksState` array into the `#links-list` container.
 * Each link is rendered as a div containing an anchor and a delete button.
 * DOM nodes are created programmatically to prevent XSS from user-supplied
 * label and URL values.
 */
function renderLinks() {
  const list = document.getElementById('links-list');
  list.innerHTML = '';

  linksState.forEach((link) => {
    // Outer container
    const item = document.createElement('div');
    item.className = 'link-item';
    item.dataset.id = link.id;

    // Anchor element — href and text content set via properties (not innerHTML)
    const anchor = document.createElement('a');
    anchor.href = link.url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = link.label;

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'link-delete';
    deleteBtn.setAttribute('aria-label', `Remove ${link.label}`);
    deleteBtn.textContent = '×';

    item.appendChild(anchor);
    item.appendChild(deleteBtn);
    list.appendChild(item);
  });
}

/**
 * Removes the link with the given `id` from `linksState`, then persists
 * and re-renders the updated list.
 *
 * @param {string} id - The unique identifier of the link to remove.
 */
function deleteLink(id) {
  linksState = linksState.filter((link) => link.id !== id);
  saveLinks();
  renderLinks();
}

/**
 * Validates `label` and `url`, creates a new Link object, appends it to
 * `linksState`, persists, and re-renders the list.
 *
 * Validation rules:
 *   1. `label.trim()` must be non-empty.
 *   2. `url.trim()` must be non-empty.
 *   3. `url` must be a valid absolute URL (verified with `new URL(url)`).
 *
 * If any validation fails the function returns without mutating state.
 *
 * @param {string} label - Display label for the link.
 * @param {string} url   - Absolute URL string (e.g. "https://github.com").
 */
function addLink(label, url) {
  if (!label.trim() || !url.trim()) return;
  try {
    new URL(url);
  } catch {
    return;
  }
  const link = { id: generateId(), label: label.trim(), url: url.trim() };
  linksState.push(link);
  saveLinks();
  renderLinks();
}

/**
 * Initialises the Quick Links widget.
 *
 * - Loads persisted links from localStorage into `linksState`.
 * - Renders the initial list.
 * - Attaches a `submit` listener to `#links-form` that validates inputs,
 *   calls `addLink`, and clears both fields on success.
 * - Attaches a `click` event-delegation listener to `#links-list` that
 *   routes delete-button clicks to `deleteLink`.
 */
function initQuickLinks() {
  linksState = loadFromStorage(STORAGE_KEYS.LINKS, []);
  renderLinks();

  document.getElementById('links-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const labelInput = document.getElementById('links-label');
    const urlInput   = document.getElementById('links-url');
    const label = labelInput.value.trim();
    const url   = urlInput.value.trim();
    if (!label || !url) return;
    addLink(label, url);
    labelInput.value = '';
    urlInput.value   = '';
  });

  document.getElementById('links-list').addEventListener('click', (e) => {
    const item = e.target.closest('[data-id]');
    if (!item) return;
    if (e.target.matches('.link-delete')) deleteLink(item.dataset.id);
  });
}

/* =============================================================================
   Section 5: Todo List Widget
   ============================================================================= */

/** @type {Array<{id: string, description: string, done: boolean}>} */
let tasksState = [];

/**
 * Persists the current `tasksState` array to localStorage.
 * Delegates to `saveToStorage` — errors are silently discarded.
 */
function saveTasks() {
  saveToStorage(STORAGE_KEYS.TASKS, tasksState);
}

/**
 * Re-renders the entire `#todo-list` from `tasksState`.
 *
 * Each task produces an `<li>` with:
 *   - a checkbox (checked when task.done)
 *   - a `<span>` containing the task description
 *   - an "Edit" button
 *   - a "Delete" button
 *
 * The `task-done` class is applied to the `<li>` when `task.done === true`.
 */
function renderTasks() {
  const list = document.getElementById('todo-list');
  list.innerHTML = '';

  tasksState.forEach((task) => {
    // <li data-id="{task.id}" class="task-item [task-done]">
    const li = document.createElement('li');
    li.dataset.id = task.id;
    li.className = 'task-item' + (task.done ? ' task-done' : '');

    // <input type="checkbox" class="task-toggle" [checked]>
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-toggle';
    checkbox.checked = task.done;

    // <span class="task-text">{task.description}</span>
    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.description;

    // <button class="task-edit">Edit</button>
    const editBtn = document.createElement('button');
    editBtn.className = 'task-edit';
    editBtn.textContent = 'Edit';

    // <button class="task-delete">Delete</button>
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'task-delete';
    deleteBtn.textContent = 'Delete';

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);

    list.appendChild(li);
  });
}

/**
 * Creates a new Task object from the given description, appends it to
 * `tasksState`, persists the updated list, and re-renders the todo list.
 *
 * @param {string} description - Non-empty, non-whitespace-only task text.
 *   The value is stored trimmed. Callers are responsible for trimming before
 *   calling this function (the form submit handler does this).
 */
function addTask(description) {
  const duplicate = tasksState.some(
    (t) => t.description.toLowerCase() === description.trim().toLowerCase()
  );
  if (duplicate) {
    const msg = document.getElementById('todo-duplicate-msg');
    const input = document.getElementById('todo-input');
    msg.hidden = false;
    input.classList.remove('input-shake');
    void input.offsetWidth; // force reflow to restart animation
    input.classList.add('input-shake');
    input.addEventListener('animationend', () => input.classList.remove('input-shake'), { once: true });
    return;
  }
  // hide any previous duplicate message
  document.getElementById('todo-duplicate-msg').hidden = true;

  const task = {
    id: generateId(),
    description: description.trim(),
    done: false,
  };
  tasksState.push(task);
  saveTasks();
  renderTasks();
}

/**
 * Flips the `done` property of the task with the given `id` in `tasksState`,
 * then persists and re-renders the todo list.
 *
 * If no task with the given `id` exists, the function is a no-op.
 *
 * @param {string} id - The unique identifier of the task to toggle.
 */
function toggleTask(id) {
  const task = tasksState.find((t) => t.id === id);
  if (!task) return;
  task.done = !task.done;
  saveTasks();
  renderTasks();
}

/**
 * Removes the task with the given `id` from `tasksState`, then persists
 * and re-renders the todo list.
 *
 * If no task with the given `id` exists, the state is unchanged.
 *
 * @param {string} id - The unique identifier of the task to delete.
 */
function deleteTask(id) {
  tasksState = tasksState.filter((t) => t.id !== id);
  saveTasks();
  renderTasks();
}

/**
 * Switches a rendered task list item into inline-edit mode.
 *
 * Replaces the `<span class="task-text">` and the Edit/Delete buttons
 * inside `li` with a pre-filled text input and Save/Cancel buttons.
 * The checkbox is left untouched.
 *
 * @param {HTMLLIElement} li - The list item element to switch into edit mode.
 * @param {string} id - The unique identifier of the task being edited.
 */
function startInlineEdit(li, id) {
  const task = tasksState.find((t) => t.id === id);
  if (!task) return;

  // Remove the span and the two action buttons
  const span      = li.querySelector('.task-text');
  const editBtn   = li.querySelector('.task-edit');
  const deleteBtn = li.querySelector('.task-delete');

  span.remove();
  editBtn.remove();
  deleteBtn.remove();

  // Pre-filled text input
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-edit-input';
  input.value = task.description;

  // Save button
  const saveBtn = document.createElement('button');
  saveBtn.className = 'task-save';
  saveBtn.textContent = 'Save';

  // Cancel button
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'task-cancel';
  cancelBtn.textContent = 'Cancel';

  li.appendChild(input);
  li.appendChild(saveBtn);
  li.appendChild(cancelBtn);

  input.focus();
}

/**
 * Commits an inline edit for the task identified by `id`.
 *
 * Reads the value from the `.task-edit-input` inside `li` and trims it.
 * - If the trimmed value is empty, delegates to `cancelInlineEdit` and returns.
 * - Otherwise updates `task.description` to the trimmed value, persists via
 *   `saveTasks()`, and re-renders via `renderTasks()`.
 *
 * @param {HTMLLIElement} li - The list item element currently in edit mode.
 * @param {string} id - The unique identifier of the task being edited.
 */
function commitInlineEdit(li, id) {
  const input = li.querySelector('.task-edit-input');
  const value = input.value.trim();

  if (!value) {
    cancelInlineEdit(li, id);
    return;
  }

  const duplicate = tasksState.some(
    (t) => t.id !== id && t.description.toLowerCase() === value.toLowerCase()
  );
  if (duplicate) {
    cancelInlineEdit(li, id);
    return;
  }

  const task = tasksState.find((t) => t.id === id);
  if (!task) return;

  task.description = value;
  saveTasks();
  renderTasks();
}

/**
 * Cancels an inline edit, discarding any changes.
 *
 * Simply calls `renderTasks()` to restore the original display from
 * `tasksState` without mutating any state.
 *
 * @param {HTMLLIElement} li - The list item element currently in edit mode (unused).
 * @param {string} id - The unique identifier of the task (unused).
 */
function cancelInlineEdit(li, id) { // eslint-disable-line no-unused-vars
  renderTasks();
}

/**
 * Initialises the Todo List widget.
 *
 * - Loads persisted tasks from localStorage into `tasksState`.
 * - Renders the initial task list.
 * - Attaches a `submit` listener to `#todo-form` that validates input,
 *   calls `addTask`, and clears/focuses the input on success.
 * - Attaches a `click` event-delegation listener to `#todo-list` that
 *   routes delete, edit, save, and cancel button clicks to their handlers.
 * - Attaches a `change` event-delegation listener to `#todo-list` that
 *   routes checkbox changes to `toggleTask`.
 */
function initTodoList() {
  tasksState = loadFromStorage(STORAGE_KEYS.TASKS, []);
  renderTasks();

  // Form submit — add new task
  document.getElementById('todo-form').addEventListener('submit', function (e) {
    e.preventDefault();
    const input = document.getElementById('todo-input');
    const description = input.value.trim();
    if (!description) return;
    const prevLength = tasksState.length;
    addTask(description);
    if (tasksState.length > prevLength) {
      input.value = '';
      input.focus();
    }
  });

  // Clear duplicate message when user types
  document.getElementById('todo-input').addEventListener('input', () => {
    document.getElementById('todo-duplicate-msg').hidden = true;
  });

  // Click delegation — delete, edit, save, cancel
  document.getElementById('todo-list').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-id]');
    if (!li) return;
    const id = li.dataset.id;

    if (e.target.matches('.task-delete')) deleteTask(id);
    if (e.target.matches('.task-edit'))   startInlineEdit(li, id);
    if (e.target.matches('.task-save'))   commitInlineEdit(li, id);
    if (e.target.matches('.task-cancel')) cancelInlineEdit(li, id);
  });

  // Change delegation — toggle completion checkbox
  document.getElementById('todo-list').addEventListener('change', (e) => {
    const li = e.target.closest('li[data-id]');
    if (!li) return;
    if (e.target.matches('.task-toggle')) toggleTask(li.dataset.id);
  });
}

/* =============================================================================
   Section 8: Theme
   ============================================================================= */

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  document.getElementById('theme-toggle').textContent =
    theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
}

function initTheme() {
  const saved = loadFromStorage(STORAGE_KEYS.THEME, 'light');
  applyTheme(saved);
  document.getElementById('theme-toggle').addEventListener('click', () => {
    const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    saveToStorage(STORAGE_KEYS.THEME, next);
  });
}

/* =============================================================================
   Section 9: Custom Name
   ============================================================================= */

function initCustomName() {
  const editBtn   = document.getElementById('greeting-name-edit-btn');
  const form      = document.getElementById('greeting-name-form');
  const input     = document.getElementById('greeting-name-input');
  const cancelBtn = document.getElementById('greeting-name-cancel');

  editBtn.addEventListener('click', () => {
    const current = loadFromStorage(STORAGE_KEYS.USER_NAME, '');
    input.value = current;
    form.hidden = false;
    editBtn.hidden = true;
    input.focus();
  });

  cancelBtn.addEventListener('click', () => {
    form.hidden = true;
    editBtn.hidden = false;
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = input.value.trim();
    saveToStorage(STORAGE_KEYS.USER_NAME, name);
    form.hidden = true;
    editBtn.hidden = false;
    updateGreeting();
  });
}

/* =============================================================================
   Section 7: Bootstrap
   ============================================================================= */

document.addEventListener('DOMContentLoaded', function () {
  initTheme();
  initGreeting();
  initCustomName();
  initTimer();
  initTodoList();
  initQuickLinks();
});
