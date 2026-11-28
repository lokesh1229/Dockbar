import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckSquare, Square, Trash2 } from "lucide-react";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./TodosWidget.module.css";

const STORAGE_KEY = "dockbar-todos";

interface Todo {
  id: string;
  text: string;
  done: boolean;
}

function loadTodos(): Todo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Todo[]) : [];
  } catch {
    return [];
  }
}

function saveTodos(todos: Todo[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function useTodos() {
  const [todos, setTodosState] = useState<Todo[]>(loadTodos);

  const setTodos = useCallback((updater: (prev: Todo[]) => Todo[]) => {
    setTodosState((prev) => {
      const next = updater(prev);
      saveTodos(next);
      return next;
    });
  }, []);

  const addTodo = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      setTodos((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random()}`, text: text.trim(), done: false },
      ]);
    },
    [setTodos]
  );

  const toggleTodo = useCallback(
    (id: string) => {
      setTodos((prev) =>
        prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
      );
    },
    [setTodos]
  );

  const deleteTodo = useCallback(
    (id: string) => {
      setTodos((prev) => prev.filter((t) => t.id !== id));
    },
    [setTodos]
  );

  return { todos, addTodo, toggleTodo, deleteTodo };
}

// ── Tile ─────────────────────────────────────────────────────────────────────

export const TileComponent: React.FC<WidgetTileProps> = ({
  size,
  isActive,
  onClick,
}) => {
  const [todos] = useState<Todo[]>(loadTodos);
  const pending = todos.filter((t) => !t.done).length;

  return (
    <button
      className={`${styles.tile} ${isActive ? styles.active : ""}`}
      onClick={onClick}
      title={`To-do – ${pending} pending`}
    >
      <CheckSquare size={16} className={styles.tileIcon} />
      {size !== "icon" && (
        <span className={styles.tileLabel}>
          {pending > 0 ? (
            <>
              <span className={styles.badge}>{pending}</span>
              <span className={styles.tileText}>to-do{pending !== 1 ? "s" : ""}</span>
            </>
          ) : (
            <span className={styles.tileDone}>All done</span>
          )}
        </span>
      )}
    </button>
  );
};

// ── Flyout ───────────────────────────────────────────────────────────────────

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = () => {
  const { todos, addTodo, toggleTodo, deleteTodo } = useTodos();
  const [inputVal, setInputVal] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleAdd = () => {
    addTodo(inputVal);
    setInputVal("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleAdd();
  };

  const pending = todos.filter((t) => !t.done);
  const done = todos.filter((t) => t.done);

  return (
    <div className={styles.flyout}>
      {/* Add input */}
      <div className={styles.addRow}>
        <input
          ref={inputRef}
          className={styles.addInput}
          placeholder="Add a to-do…"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          className={styles.addBtn}
          onClick={handleAdd}
          aria-label="Add"
          disabled={!inputVal.trim()}
        >
          +
        </button>
      </div>

      {/* Todo list */}
      <div className={styles.todoList}>
        {pending.length === 0 && done.length === 0 && (
          <div className={styles.emptyHint}>No to-dos yet</div>
        )}

        {pending.map((todo) => (
          <div key={todo.id} className={styles.todoRow}>
            <button
              className={styles.checkBtn}
              onClick={() => toggleTodo(todo.id)}
              aria-label="Mark done"
            >
              <Square size={15} />
            </button>
            <span className={styles.todoText}>{todo.text}</span>
            <button
              className={styles.deleteBtn}
              onClick={() => deleteTodo(todo.id)}
              aria-label="Delete"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}

        {done.length > 0 && (
          <>
            <div className={styles.sectionLabel}>Completed</div>
            {done.map((todo) => (
              <div key={todo.id} className={`${styles.todoRow} ${styles.todoRowDone}`}>
                <button
                  className={styles.checkBtn}
                  onClick={() => toggleTodo(todo.id)}
                  aria-label="Mark pending"
                >
                  <CheckSquare size={15} className={styles.checkDone} />
                </button>
                <span className={`${styles.todoText} ${styles.todoTextDone}`}>{todo.text}</span>
                <button
                  className={styles.deleteBtn}
                  onClick={() => deleteTodo(todo.id)}
                  aria-label="Delete"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};
