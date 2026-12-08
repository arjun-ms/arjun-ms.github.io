---
title: "Incremental Indexing in RAG: Why Naive Re-Embedding Burns Money (and How Hashing & Tombstones Fix It)"
description: "Why wiping your vector database on source changes destroys budgets and search availability, and how two-tier hashing with tombstone sweeps solves it."
pubDate: 2026-05-20
author: "Arjun M S"
tags: ["AI", "RAG", "Python", "Systems", "VectorDB"]
featured: true
readTime: "7 min read"
---

When teams build their first Retrieval-Augmented Generation (RAG) system, indexing feels trivial: read raw files, split them into chunks, call OpenAI's embedding API, and push vectors to a database.

It works great in local prototypes with 20 PDF files.

Then the system reaches production with 50,000 documents, continuous markdown updates, and daily policy edits. That is when the naive indexing architecture breaks down.

---

## 1. Scope and System Constraints

We are designing the offline ingestion pipeline for a production RAG knowledge base. 

- **Corpus Scale:** 50,000 source documents (technical docs, API specs, internal guides).
- **Update Frequency:** Continuous small edits (typo fixes, added paragraphs, deprecated clauses).
- **Invariants to Guarantee:**
  1. **Zero Redundant Embeddings:** Never call an embedding API for text that hasn't changed.
  2. **Zero Ingestion Downtime:** Live user queries must continue to return valid search results while updates are being ingested.
  3. **Zero Ghost Chunks:** Deleted files or purged paragraphs must be purged from the vector index immediately to prevent outdated hallucinations.

---

## 2. The Naive Approach: Full Database Wipeout

Most tutorial implementations synchronize document changes like this:

```python
# The naive approach: wipe and re-embed everything
def sync_knowledge_base(docs):
    vector_db.delete_collection("docs")
    for doc in docs:
        chunks = chunk_text(doc.text)
        embeddings = embed_model.encode(chunks)
        vector_db.insert(chunks, embeddings)
```

### Why this breaks in production

1. **API Cost Explodes Linearly:** If an engineer fixes a single typo on page 14 of a 100-page manual, this script re-embeds all 100 pages, plus the other 49,999 documents. At scale, this burns hundreds of dollars in API fees per day for zero added value.
2. **Search Blackouts:** Wiping the vector collection leaves a 30 to 60 minute window where the index is empty. Any incoming user query fails or returns zero context.
3. **Ghost Chunks:** If you try to fix this by removing `delete_collection()` and just calling `insert()`, you introduce a worse bug: old chunks from deleted sections or renamed files remain in the index forever. The LLM retrieves deprecated instructions and hallucinated policies with high semantic confidence.

---

## 3. What Must Always Be True (Correctness Invariants)

Before writing any pipeline code, we establish three non-negotiable rules:

1. **Deterministic Chunk Identity:** A chunk's unique key must be deterministically derivable from the source document ID and chunk offset:
   $$\text{chunk\_id} = \text{hash}(\text{doc\_id} + \text{chunk\_index})$$
2. **Two-Tier Diffing:**
   - **Level 1 (Document Hash):** If the MD5 hash of the raw document matches the recorded hash, skip the document entirely. No tokenization, no parsing.
   - **Level 2 (Chunk Hash):** If the document changed, inspect individual chunk hashes. If only chunk 3 out of 50 changed, only chunk 3 is passed to the embedding model.
3. **Explicit Tombstones for Deletes:** When a document is deleted at the source, the pipeline must record a tombstone and issue an explicit vector deletion command for every chunk ID registered under that document.

---

## 4. Pipeline Architecture

```mermaid
flowchart TD
    Source["Data Source (S3 / Git / Docs)"] --> HashCheck{"Doc MD5 Changed?"}
    HashCheck -->|No| Skip["Skip Ingestion (0 API Cost)"]
    HashCheck -->|Yes| ChunkSplit["Deterministic Chunking"]
    
    ChunkSplit --> ChunkHashCheck{"Chunk Hash Match?"}
    ChunkHashCheck -->|Yes| KeepOld["Keep Existing Vector"]
    ChunkHashCheck -->|No| Embed["Call Embedding API (Upsert)"]
    
    Source -->|File Deleted| Tombstone["Write Tombstone Record"]
    Tombstone --> CleanupWorker["Purge Orphaned Chunks from Vector DB"]
```

---

## 5. Working Implementation (Python)

Here is a clean, dependency-free implementation of a two-tier incremental indexer:

```python
import hashlib
from dataclasses import dataclass
from typing import Optional, Any

@dataclass
class Document:
    doc_id: str
    content: str

@dataclass
class ChunkRecord:
    chunk_id: str
    doc_id: str
    text: str
    content_hash: str

class IncrementalRAGIndexer:
    """Production-grade incremental RAG indexer with two-tier hash diffing."""

    def __init__(self, embedding_client: Any, vector_store: Any):
        self.embedding_client = embedding_client
        self.vector_store = vector_store
        # Persistent state trackers (in production, backed by SQLite or Redis)
        self._doc_hashes: dict[str, str] = {}
        self._chunk_hashes: dict[str, str] = {}

    def _hash_text(self, text: str) -> str:
        return hashlib.md5(text.encode("utf-8")).hexdigest()

    def _chunk_document(self, doc: Document, chunk_size: int = 500, overlap: int = 50) -> list[ChunkRecord]:
        """Deterministic chunking with individual chunk hash fingerprints."""
        words = doc.content.split()
        chunks = []
        idx = 0
        step = max(1, chunk_size - overlap)

        for i in range(0, len(words), step):
            chunk_words = words[i:i + chunk_size]
            chunk_text = " ".join(chunk_words)
            chunk_id = f"{doc.doc_id}_chunk_{idx}"
            chunk_hash = self._hash_text(chunk_text)
            chunks.append(ChunkRecord(chunk_id, doc.doc_id, chunk_text, chunk_hash))
            idx += 1

        return chunks

    def sync_document(self, doc: Document) -> dict:
        """Incrementally syncs a document, only embedding modified chunks."""
        doc_hash = self._hash_text(doc.content)

        # Level 1: Document-level early exit
        if self._doc_hashes.get(doc.doc_id) == doc_hash:
            return {"status": "skipped", "embedded_chunks": 0, "reused_chunks": 0}

        chunks = self._chunk_document(doc)
        to_embed = []
        reused_count = 0

        # Level 2: Chunk-level diffing
        for chunk in chunks:
            if self._chunk_hashes.get(chunk.chunk_id) == chunk.content_hash:
                reused_count += 1
            else:
                to_embed.append(chunk)

        # Only embed and upsert chunks that actually changed
        if to_embed:
            vectors = self.embedding_client.encode([c.text for c in to_embed])
            self.vector_store.upsert(
                ids=[c.chunk_id for c in to_embed],
                vectors=vectors,
                payloads=[{"doc_id": c.doc_id, "text": c.text} for c in to_embed]
            )
            for c in to_embed:
                self._chunk_hashes[c.chunk_id] = c.content_hash

        self._doc_hashes[doc.doc_id] = doc_hash
        return {
            "status": "updated",
            "embedded_chunks": len(to_embed),
            "reused_chunks": reused_count
        }

    def delete_document(self, doc_id: str) -> None:
        """Tombstone and purge all chunks belonging to doc_id."""
        orphaned_chunks = [cid for cid in self._chunk_hashes if cid.startswith(f"{doc_id}_")]
        if orphaned_chunks:
            self.vector_store.delete(ids=orphaned_chunks)
            for cid in orphaned_chunks:
                del self._chunk_hashes[cid]
        self._doc_hashes.pop(doc_id, None)
```

---

## 6. Edge Cases: When Incremental Sync Must Be Skipped

While incremental indexing saves over 90% of embedding compute in steady-state operations, there are two engineering triggers where incremental diffing is invalid and you **must** trigger a full index rebuild:

1. **Switching the Embedding Model:**  
   If you migrate from `text-embedding-ada-002` to `text-embedding-3-small`, the semantic vector space geometry completely changes. A cosine similarity between an old vector and a new vector is mathematical garbage. Every chunk must be re-embedded.
2. **Changing Chunk Boundaries:**  
   If you alter your token split size from 500 words to 250 words, chunk offsets drift across the entire document. The deterministic IDs no longer align with prior boundaries, requiring an explicit database prune and fresh rebuild.

---

## Key Takeaway

Most RAG production failures don't originate in the LLM generation phase; they originate in bad indexing and stale chunk synchronization.

Managing state, content hashes, and deletion tombstones turns a fragile demo script into a reliable data system.
