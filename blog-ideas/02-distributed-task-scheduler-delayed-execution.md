# Topic 02: Designing an In-Memory Task Scheduler with Delayed Execution

## Why This Builds Depth
Shows understanding of priority queues, monotonic time, thread synchronization with condition variables, and why busy-waiting (`while True: sleep(1)`) fails in production systems.

---

## Key Concepts to Study & Tinker With First
1. **Min-Heap for Scheduled Tasks:**
   - Tasks sorted by `run_at` timestamp.
   - Inspecting the next due task is $O(1)$ (`heap[0]`), inserting is $O(\log N)$.
2. **Monotonic Clocks (`time.monotonic()`):**
   - Why wall-clock time (`time.time()`) is vulnerable to NTP synchronization jumps and daylight saving shifts.
   - Measuring elapsed intervals must always use monotonic clocks.
3. **Condition Variables over Polling:**
   - `condition.wait(timeout)` sleeps the worker thread until either:
     a) The next task is due, OR
     b) A new task with an earlier deadline is submitted (calling `condition.notify()`).
   - Zero CPU waste while idle.

---

## Scratch Prototype Reference
```python
import heapq
import time
import threading
from dataclasses import dataclass, field
from typing import Callable, Any

@dataclass(order=True)
class Task:
    run_at: float
    task_id: str = field(compare=False)
    fn: Callable = field(compare=False)
    args: tuple = field(default=(), compare=False)
    cancelled: bool = field(default=False, compare=False)

class TaskScheduler:
    def __init__(self):
        self._heap: list[Task] = []
        self._tasks: dict[str, Task] = {}
        self._lock = threading.Lock()
        self._condition = threading.Condition(self._lock)
        self._running = True
        self._worker = threading.Thread(target=self._run_loop, daemon=True)
        self._worker.start()

    def schedule(self, task_id: str, delay_seconds: float, fn: Callable, *args) -> None:
        run_at = time.monotonic() + delay_seconds
        task = Task(run_at=run_at, task_id=task_id, fn=fn, args=args)

        with self._condition:
            heapq.heappush(self._heap, task)
            self._tasks[task_id] = task
            # Wake up worker if this is the earliest task
            if self._heap[0] is task:
                self._condition.notify()

    def cancel(self, task_id: str) -> bool:
        with self._lock:
            if task_id in self._tasks:
                self._tasks[task_id].cancelled = True
                del self._tasks[task_id]
                return True
            return False

    def _run_loop(self):
        while self._running:
            with self._condition:
                now = time.monotonic()
                while not self._heap or self._heap[0].run_at > now:
                    wait_time = (self._heap[0].run_at - now) if self._heap else None
                    self._condition.wait(timeout=wait_time)
                    if not self._running:
                        return
                    now = time.monotonic()

                task = heapq.heappop(self._heap)
                self._tasks.pop(task.task_id, None)

            if not task.cancelled:
                try:
                    task.fn(*task.args)
                except Exception as e:
                    print(f"Task {task.task_id} failed: {e}")
```

## Self-Check Questions Before Writing
- [ ] What happens when tasks take longer than expected to execute? (Do we need a thread pool for worker dispatch?)
- [ ] How does this model scale to a distributed system with Redis ZSETs?
