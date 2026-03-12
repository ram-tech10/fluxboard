import React, { useContext, useMemo, useState, useEffect, memo } from "react";
import { BoardContext } from "../../context/BoardContext";
import { useTaskOperations } from "../../hooks/useTaskOperations";
import { useTaskFilters } from "../../hooks/useTaskFilters";
import { useUndoRedo } from "../../hooks/useUndoRedo";
import { useBoardDnD, type ColumnId } from "../../hooks/useBoardDnD";
import type { Task, TaskId } from "../../types/board";

function useLiveNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}

type ColumnProps = {
  id: ColumnId;
  title: string;
  taskIds: TaskId[];
  tasksById: Record<TaskId, Task>;
  onDragStart: (taskId: string, fromColumn: ColumnId) => (e: React.DragEvent<HTMLDivElement>) => void;
  onDragOver: (column: ColumnId, index: number) => (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop: () => void;
  now: number;
};

type ColumnHandlers = {
  onCardClick: (task: Task) => void;
};

const Column: React.FC<ColumnProps & ColumnHandlers> = memo(
  ({
    id,
    title,
    taskIds,
    tasksById,
    onDragStart,
    onDragOver,
    onDrop,
    now,
    onCardClick,
  }) => {
    const itemHeight = 90;
    const overscan = 5;

    const [scrollTop, setScrollTop] = useState(0);

    const total = taskIds.length;
    const startIndex = Math.max(
      0,
      Math.floor(scrollTop / itemHeight) - overscan
    );
    const endIndex = Math.min(
      total,
      Math.ceil((scrollTop + 600) / itemHeight) + overscan
    );

    const visibleIds = taskIds.slice(startIndex, endIndex);
    const offsetTop = startIndex * itemHeight;
    const spacerBottom = (total - endIndex) * itemHeight;

    return (
      <section className="column" onDrop={onDrop} onDragOver={onDragOver(id, taskIds.length)}>
        <header className="column-header">
          <h2>{title}</h2>
          <span>{taskIds.length}</span>
        </header>
        <div
          className="column-body"
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        >
          <div style={{ height: offsetTop }} />
          {visibleIds.map((taskId, index) => {
            const task = tasksById[taskId];
            const secondsAgo = Math.floor((now - task.updatedAt) / 1000);
            const absoluteIndex = startIndex + index;
            const displayIndex = absoluteIndex + 1;
            return (
              <article
                key={taskId}
                className="task-card"
                draggable
                onDragStart={onDragStart(taskId, id)}
                onDragOver={onDragOver(id, absoluteIndex)}
                onClick={() => onCardClick(task)}
              >
                <header className="task-card-header">
                  <div className="task-card-title">
                    <span
                      className={
                        task.status === "done"
                          ? "task-index task-index-done"
                          : "task-index"
                      }
                    >
                      {displayIndex}
                    </span>
                    <h3
                      className={
                        task.status === "done" ? "task-title-done" : undefined
                      }
                    >
                      {task.title}
                    </h3>
                  </div>
                  <span>Priority {task.priority}</span>
                </header>
                <p>{task.description}</p>
                <footer className="task-card-footer">
                  <small>Modified {secondsAgo}s ago</small>
                </footer>
              </article>
            );
          })}
          <div style={{ height: spacerBottom }} />
        </div>
      </section>
    );
  }
);

type TaskDraft = {
  id?: string;
  title: string;
  description: string;
  priority: 1 | 2 | 3;
  status: Task["status"];
};

export default function Board() {
  const board = useContext(BoardContext);
  if (!board) {
    throw new Error("Board must be used within a BoardProvider");
  }

  const { state, dispatch } = board;
  const { addTask, updateTask } = useTaskOperations(dispatch);
  const { undo, redo } = useUndoRedo(dispatch);

  const filtered = useTaskFilters(state);
  const now = useLiveNow(10_000);

  const { handleDragStart, handleDragOver, handleDrop } = useBoardDnD(
    dispatch,
    (column, id) => state.order[column].indexOf(id)
  );

  const totalTasks = useMemo(
    () => Object.keys(state.tasks).length,
    [state.tasks]
  );

  const [search, setSearch] = useState(state.filters.text);
  const [priority, setPriority] = useState<string>(
    state.filters.priority?.toString() ?? ""
  );

  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<TaskDraft | null>(null);

  const applyFilters = () => {
    dispatch({ type: "SET_FILTER_TEXT", payload: { text: search } });
    dispatch({
      type: "SET_FILTER_PRIORITY",
      payload: {
        priority: priority ? Number(priority) : null,
      },
    });
  };

  const openNewTaskEditor = () => {
    setDraft({
      title: "",
      description: "",
      priority: 2,
      status: "todo",
    });
    setEditorOpen(true);
  };

  const handleQuickAdd = openNewTaskEditor;

  const handleEditTask = (task: Task) => {
    setDraft({
      id: task.id,
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
    });
    setEditorOpen(true);
  };

  const handleSaveDraft = () => {
    if (!draft) return;
    const nowTs = Date.now();

    if (draft.id) {
      updateTask(draft.id, {
        title: draft.title,
        description: draft.description,
        priority: draft.priority,
        status: draft.status,
      });
    } else {
      const id = crypto.randomUUID();
      addTask({
        id,
        title: draft.title || "Untitled task",
        description: draft.description,
        status: draft.status,
        priority: draft.priority,
        createdAt: nowTs,
        updatedAt: nowTs,
      });
    }

    setEditorOpen(false);
    setDraft(null);
  };

  return (
    <main className="board-root">
      <header className="board-header">
        <div style={{ maxWidth: 380 }}>
          <h1>FluxBoard</h1>
          <p>Total tasks: {totalTasks}</p>
        </div>
        <div className="board-header-actions">
          <button type="button" onClick={handleQuickAdd}>
            Quick add task
          </button>
          <button type="button" onClick={undo}>
            Undo
          </button>
          <button type="button" onClick={redo}>
            Redo
          </button>
        </div>
      </header>
      <div className="filter-row">
        <input
          type="search"
          placeholder="Search tasks…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onBlur={applyFilters}
          onKeyDown={(e) => {
            if (e.key === "Enter") applyFilters();
          }}
        />
        <select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            const value = e.target.value;
            dispatch({
              type: "SET_FILTER_PRIORITY",
              payload: {
                priority: value ? Number(value) : null,
              },
            });
          }}
        >
          <option value="">All priorities</option>
          <option value="3">High</option>
          <option value="2">Medium</option>
          <option value="1">Low</option>
        </select>
      </div>

      <section className="board-columns">
        <Column
          id="todo"
          title="Todo"
          taskIds={filtered.todo.ids}
          tasksById={filtered.todo.tasksById}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          now={now}
          onCardClick={handleEditTask}
        />
        <Column
          id="inProgress"
          title="In Progress"
          taskIds={filtered.inProgress.ids}
          tasksById={filtered.inProgress.tasksById}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          now={now}
          onCardClick={handleEditTask}
        />
        <Column
          id="done"
          title="Done"
          taskIds={filtered.done.ids}
          tasksById={filtered.done.tasksById}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          now={now}
          onCardClick={handleEditTask}
        />
      </section>
      {editorOpen && draft && (
        <div
          className="task-editor-backdrop"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="task-editor"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <h2>{draft.id ? "Edit task" : "New task"}</h2>
            <label>
              <span>Title</span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev ? { ...prev, title: e.target.value } : prev
                  )
                }
              />
            </label>
            <label>
              <span>Description</span>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev ? { ...prev, description: e.target.value } : prev
                  )
                }
              />
            </label>
            <div className="task-editor-row">
              <label>
                <span>Priority</span>
                <select
                  value={draft.priority}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            priority: Number(
                              e.target.value
                            ) as 1 | 2 | 3,
                          }
                        : prev
                    )
                  }
                >
                  <option value={3}>High</option>
                  <option value={2}>Medium</option>
                  <option value={1}>Low</option>
                </select>
              </label>
              <label>
                <span>Status</span>
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            status: e.target
                              .value as Task["status"],
                          }
                        : prev
                    )
                  }
                >
                  <option value="todo">Todo</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </label>
            </div>
            <div className="task-editor-actions">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
              >
                Cancel
              </button>
              <button type="button" onClick={handleSaveDraft}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}