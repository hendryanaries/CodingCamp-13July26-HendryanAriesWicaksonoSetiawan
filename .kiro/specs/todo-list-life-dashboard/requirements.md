# Requirements Document

## Introduction

The Todo List Life Dashboard is a client-side personal productivity web application built with HTML, CSS, and Vanilla JavaScript. It provides four core modules on a single page: a live Greeting widget displaying the current time, date, and a context-sensitive greeting; a Focus Timer implementing the classic 25-minute Pomodoro countdown; a To-Do List with full CRUD operations persisted to Local Storage; and a Quick Links panel for user-managed shortcut buttons to favorite websites. All data is stored in the browser's Local Storage — no backend server is required.

---

## Glossary

- **Dashboard**: The single-page web application that hosts all four widgets.
- **Greeting_Widget**: The UI component that displays current time, date, and a time-of-day greeting.
- **Focus_Timer**: The countdown timer widget implementing a 25-minute Pomodoro session.
- **Todo_List**: The task management widget where users can create, edit, complete, and delete tasks.
- **Task**: A single to-do item with a description and a completion status.
- **Quick_Links**: The widget that displays user-managed shortcut buttons to external websites.
- **Link**: A record consisting of a label and a URL stored in Quick_Links.
- **Local_Storage**: The browser's Web Storage API (`localStorage`) used for all persistent data.
- **Inline_Edit**: The ability to modify a Task's description directly within its list item, without navigating to a separate form.

---

## Requirements

### Requirement 1: Greeting Widget — Time and Date Display

**User Story:** As a user, I want to see the current time and date when I open the Dashboard, so that I am immediately oriented without checking another device.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Greeting_Widget SHALL display the current local time in HH:MM format, updated every 60 seconds.
2. WHEN the Dashboard loads, THE Greeting_Widget SHALL display the current local date including the day of the week, calendar date, month, and year.
3. WHEN the current local hour is between 05:00 and 11:59 inclusive, THE Greeting_Widget SHALL display the greeting message "Good Morning".
4. WHEN the current local hour is between 12:00 and 17:59 inclusive, THE Greeting_Widget SHALL display the greeting message "Good Afternoon".
5. WHEN the current local hour is between 18:00 and 23:59 inclusive, or between 00:00 and 04:59 inclusive, THE Greeting_Widget SHALL display the greeting message "Good Evening".

---

### Requirement 2: Focus Timer — Countdown Functionality

**User Story:** As a user, I want a 25-minute countdown timer, so that I can use the Pomodoro technique to manage focused work sessions.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Focus_Timer SHALL display an initial countdown of 25:00 (minutes:seconds).
2. WHEN a user clicks the Start button, THE Focus_Timer SHALL begin counting down one second per second from the currently displayed time.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL update the displayed time every second.
4. WHEN a user clicks the Stop button, THE Focus_Timer SHALL pause the countdown and retain the current remaining time.
5. WHEN a user clicks the Reset button, THE Focus_Timer SHALL stop any active countdown and restore the display to 25:00.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and notify the user that the session has ended.
7. WHILE the Focus_Timer is in a stopped or reset state, THE Focus_Timer SHALL disable the Stop button.
8. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL disable the Start button.

---

### Requirement 3: To-Do List — Task Management

**User Story:** As a user, I want to manage a list of tasks, so that I can track and organize things I need to accomplish.

#### Acceptance Criteria

1. WHEN a user types a non-empty task description and submits the add-task form, THE Todo_List SHALL create a new Task and append it to the task list.
2. WHEN a user attempts to submit an add-task form with a description composed entirely of whitespace characters, THE Todo_List SHALL reject the input and leave the task list unchanged.
3. WHEN a user clicks the edit control for a Task, THE Todo_List SHALL replace the Task's display text with an editable text input pre-filled with the current description, allowing Inline_Edit.
4. WHEN a user confirms an Inline_Edit with a non-empty description, THE Todo_List SHALL update the Task's description to the new value.
5. WHEN a user cancels an Inline_Edit or confirms it with a description composed entirely of whitespace, THE Todo_List SHALL discard the change and restore the original description.
6. WHEN a user clicks the completion toggle for a Task, THE Todo_List SHALL toggle the Task's completion status between done and not-done.
7. WHEN a user clicks the delete control for a Task, THE Todo_List SHALL remove that Task from the task list permanently.
8. WHEN any change is made to the task list (add, edit, complete, delete), THE Todo_List SHALL persist the updated task list to Local_Storage immediately.
9. WHEN the Dashboard loads, THE Todo_List SHALL read all previously saved tasks from Local_Storage and render them in the task list.
10. IF Local_Storage is unavailable or returns a parse error, THEN THE Todo_List SHALL display an empty task list and continue operating without persisting data.

---

### Requirement 4: Quick Links — Shortcut Management

**User Story:** As a user, I want to manage shortcut buttons to my favorite websites, so that I can open them quickly without typing URLs manually.

#### Acceptance Criteria

1. WHEN a user submits the add-link form with a non-empty label and a valid URL, THE Quick_Links SHALL create a new Link and display it as a button.
2. WHEN a user clicks a Link button, THE Quick_Links SHALL open the associated URL in a new browser tab.
3. WHEN a user removes a Link, THE Quick_Links SHALL delete that Link from the display and from Local_Storage.
4. WHEN any change is made to the link list (add, remove), THE Quick_Links SHALL persist the updated link list to Local_Storage immediately.
5. WHEN the Dashboard loads, THE Quick_Links SHALL read all previously saved links from Local_Storage and render them as buttons.
6. WHEN a user submits the add-link form with an empty label or an empty URL field, THE Quick_Links SHALL reject the input and leave the link list unchanged.
7. IF Local_Storage is unavailable or returns a parse error, THEN THE Quick_Links SHALL display an empty link list and continue operating without persisting data.

---

### Requirement 5: Data Persistence and Storage

**User Story:** As a user, I want my tasks and links to be remembered between sessions, so that I do not have to re-enter them every time I open the Dashboard.

#### Acceptance Criteria

1. THE Dashboard SHALL use the browser's Local_Storage API as the sole storage mechanism for all persistent data.
2. WHEN tasks are saved, THE Todo_List SHALL serialize the task list to JSON and write it to the Local_Storage key `"todo-tasks"`.
3. WHEN links are saved, THE Quick_Links SHALL serialize the link list to JSON and write it to the Local_Storage key `"quick-links"`.
4. WHEN the Dashboard loads, THE Dashboard SHALL deserialize data from Local_Storage by parsing the stored JSON strings back into JavaScript objects.
5. FOR ALL valid task list states, serializing then deserializing the task list SHALL produce an equivalent task list (round-trip property).
6. FOR ALL valid link list states, serializing then deserializing the link list SHALL produce an equivalent link list (round-trip property).

---

### Requirement 6: Layout and Non-Functional Constraints

**User Story:** As a user, I want a clean, minimal, and responsive interface, so that the Dashboard is pleasant and efficient to use on any screen.

#### Acceptance Criteria

1. THE Dashboard SHALL be delivered as a single HTML file that references exactly one CSS file located in a `css/` directory and exactly one JavaScript file located in a `js/` directory.
2. THE Dashboard SHALL render correctly and remain fully functional in the current stable versions of Chrome, Firefox, Edge, and Safari.
3. THE Dashboard SHALL present all four widgets (Greeting_Widget, Focus_Timer, Todo_List, Quick_Links) on a single page without requiring navigation.
4. WHEN any interactive UI element is updated, THE Dashboard SHALL reflect the change within 100 milliseconds.
5. THE Dashboard SHALL NOT require any backend server, build tools, or package manager to run.
