## FluxBoard – Offline-first Task Board

FluxBoard is a normalized, offline-capable task board built with React + TypeScript. It implements undo/redo history, debounced persistence, native drag & drop, and a live "Modified X seconds ago" timer for each task.

### Running the app

- **Install**: `npm install`
- **Dev**: `npm run dev`
- Open the URL printed by Vite in your browser.

### Undo / Redo design

- State is normalized in `BoardState` with:
  - `tasks` entity map
  - `order` arrays per column
  - `filters`, `history`, `future`
- The reducer wraps all mutating actions (`ADD_TASK`, `UPDATE_TASK`, `DELETE_TASK`, `MOVE_TASK`) with a `pushHistory(state)` helper:
  - Takes a snapshot of the current board without `history`/`future`.
  - Appends it to `history`, trimming to a depth of 15.
  - Clears `future`.
- `UNDO` pops the last snapshot from `history` into the current state and pushes the current snapshot into `future`.
- `REDO` pops from `future` into current state and pushes the current snapshot back into `history`.

### Referential equality strategy

- All task operations (`addTask`, `updateTask`, `deleteTask`, `undo`, `redo`) are wrapped in `useCallback`, so the functions passed into components remain **stable** across renders.
- Column and card components use `React.memo` and receive:
  - Only their own `taskIds` and `tasksById` slice.
  - Stable callbacks for DnD and actions.
- Filters are computed by `useTaskFilters`, which `useMemo`s the filtered IDs per column so that:
  - A change in one column’s task only re-renders that column.
  - "Todo" changes do not force "Done" to re-render.

### How to trigger and verify the "stale closure" test

The timer is driven by a global `now` value from `useLiveNow(10_000)`:

- `useLiveNow` uses `setInterval` every 10s to update a `now` timestamp in state.
- Each task card computes `secondsAgo = (now - task.updatedAt) / 1000` at render time.
- There is **no interval that closes over the tasks array**, so the timer always reflects the latest `updatedAt`.

To test it:

1. Run the app and create a task with **Quick add task**.
2. Modify the task (e.g. change description in code / hook) or move it to another column so `updatedAt` changes.
3. Wait ~10–20 seconds and watch the "Modified Xs ago" text:
   - It should continue increasing over time, without you interacting with the page.
   - It should reset back to a small value (near 0) immediately after another edit or move.

### How to test flows manually

**1. Basic CRUD + Undo/Redo**

- Click **Quick add task** multiple times to create a few tasks.
- Move a task to another column using drag & drop.
- Press **Undo** repeatedly:
  - Tasks should "jump back" through their previous states and positions.
- Press **Redo** to move forward again.

**2. High-frequency undo + debounced persistence**

- With the dev tools open, watch `localStorage["fluxboard"]`.
- Perform many quick operations (add/move tasks) and then press Undo 10–15 times quickly.
- You should see only **one** write to localStorage after ~800ms of inactivity, not after each undo.

**3. Drag & Drop with filters**

- Use the search box or priority dropdown to filter.
- Drag a visible task into a different position/column.
- Clear the filter:
  - The task should appear in the correct position in the **full underlying list**, not just the filtered subset.

**4. Timer correctness / stale closure**

- Perform an operation that updates a task (`UPDATE_TASK` via move/priority/status change).
- Note the "Modified Xs ago" text for that card.
- Wait 10 seconds:
  - The text should increment by ~10s without any crashes or stale values.

**5. Persistence + offline-first**

- Create or rearrange some tasks.
- Refresh the browser:
  - The board should restore from localStorage with the same tasks and ordering.
- In Chrome DevTools:
  - Open the **Application → Service Workers** panel.
  - Confirm a service worker from Vite PWA is active for the app.
  - Switch the network to **Offline** and reload:
    - The app shell and existing tasks should still load from cache + localStorage.

**6. Performance at scale**

- (Optional) Temporarily add a debug utility that inserts a few thousand tasks (e.g. from within `Board` using a loop over `addTask`).
- Scroll each column:
  - Thanks to simple windowing, only the visible slice is rendered, keeping scrolling smooth.

