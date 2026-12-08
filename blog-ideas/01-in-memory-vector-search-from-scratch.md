# Topic 01: Designing an In-Memory Vector Search Engine from Scratch (Python)

## Why This Builds Depth
Shows deep understanding of vector embeddings beyond calling `pinecone.upsert()` or `chromadb.query()`. Proves you understand how similarity math works at the hardware/SIMD level, how memory layout affects latency, and how to make retrieval thread-safe.

---

## Key Concepts to Study & Tinker With First
1. **Cosine vs Dot Product Math:**
   - Why normalizing vectors to unit length $\|\mathbf{v}\| = 1$ reduces cosine similarity to a pure dot product:
     $$\text{Cosine}(\mathbf{u}, \mathbf{v}) = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\| \|\mathbf{v}\|} \xrightarrow{\|\mathbf{u}\| = \|\mathbf{v}\| = 1} \mathbf{u} \cdot \mathbf{v}$$
   - How BLAS (Basic Linear Algebra Subprograms) vectorizes dot products using AVX2 CPU instructions.
2. **$O(N)$ vs $O(N \log N)$ Retrieval:**
   - Traditional `np.argsort()` sorts all $N$ scores ($O(N \log N)$).
   - `np.argpartition()` selects the top $K$ items in $O(N)$ linear time without sorting the rest.
3. **Reader-Writer Locking (RWLock):**
   - High read concurrency (hundreds of searches simultaneously without locking).
   - Exclusive write locking for inserts/updates to prevent `RuntimeError: dictionary changed size during iteration`.

---

## Scratch Prototype Reference
```python
import numpy as np
import threading
from dataclasses import dataclass
from typing import Optional

@dataclass(frozen=True)
class SearchResult:
    id: str
    score: float
    metadata: dict

class InMemoryVectorStore:
    def __init__(self, dimension: int, initial_capacity: int = 1000):
        self.dimension = dimension
        self.capacity = initial_capacity
        self.size = 0
        self._matrix = np.zeros((self.capacity, self.dimension), dtype=np.float32)
        self._id_to_idx: dict[str, int] = {}
        self._idx_to_id: list[str] = []
        self._metadata: list[dict] = []
        self._lock = threading.Lock()

    def _normalize(self, vec: np.ndarray) -> np.ndarray:
        norm = np.linalg.norm(vec)
        if norm == 0.0:
            raise ValueError("Zero-magnitude vector.")
        return vec / norm

    def insert(self, vector_id: str, vector: list[float], metadata: Optional[dict] = None) -> None:
        if len(vector) != self.dimension:
            raise ValueError(f"Expected dimension {self.dimension}, got {len(vector)}")
        vec_np = self._normalize(np.asarray(vector, dtype=np.float32))

        with self._lock:
            if vector_id in self._id_to_idx:
                idx = self._id_to_idx[vector_id]
                self._matrix[idx] = vec_np
                self._metadata[idx] = metadata or {}
                return

            if self.size >= self.capacity:
                new_cap = self.capacity * 2
                new_matrix = np.zeros((new_cap, self.dimension), dtype=np.float32)
                new_matrix[:self.size] = self._matrix[:self.size]
                self._matrix = new_matrix
                self.capacity = new_cap

            idx = self.size
            self._matrix[idx] = vec_np
            self._id_to_idx[vector_id] = idx
            self._idx_to_id.append(vector_id)
            self._metadata.append(metadata or {})
            self.size += 1

    def query(self, query_vector: list[float], top_k: int = 5) -> list[SearchResult]:
        if len(query_vector) != self.dimension:
            raise ValueError(f"Expected dimension {self.dimension}, got {len(query_vector)}")
        q_norm = self._normalize(np.asarray(query_vector, dtype=np.float32))

        with self._lock:
            if self.size == 0:
                return []
            k = min(top_k, self.size)
            scores = np.dot(self._matrix[:self.size], q_norm)
            if self.size > k:
                top_indices = np.argpartition(scores, -k)[-k:]
                top_indices = top_indices[np.argsort(-scores[top_indices])]
            else:
                top_indices = np.argsort(-scores)

            return [
                SearchResult(
                    id=self._idx_to_id[idx],
                    score=float(scores[idx]),
                    metadata=self._metadata[idx]
                )
                for idx in top_indices
            ]
```

## Self-Check Questions Before Writing
- [ ] Have I benchmarked this against 100k vectors and measured latency?
- [ ] Can I explain why FAISS uses HNSW (Hierarchical Navigable Small World) graphs instead of brute-force matrix multiplication?
- [ ] Have I verified concurrency with 10 parallel reader threads and 2 writer threads?
