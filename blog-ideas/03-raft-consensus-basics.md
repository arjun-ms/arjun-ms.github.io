# Topic 03: Raft Consensus & Leader Election from First Principles

## Why This Builds Depth
Distributed consensus is the pinnacle of backend systems engineering. Understanding how etcd, Consul, and Kafka (KRaft) keep state consistent across server crashes separates 10+ LPA senior engineers from ordinary CRUD developers.

---

## Key Concepts to Study & Tinker With First
1. **The Three Roles:**
   - **Leader:** Handles all client requests, writes to log, replicates to followers.
   - **Follower:** Completely passive; responds to incoming RPCs from leader/candidates.
   - **Candidate:** Transitions when heartbeat election timer expires without hearing from a leader.
2. **Heartbeat Timers & Randomized Timeouts:**
   - Why election timeouts are randomized (e.g. 150ms to 300ms) to prevent split-vote deadlocks where multiple candidates start elections at the exact same millisecond.
3. **Log Invariants:**
   - If two entries in different logs have the same index and term, they store the same command.
   - If two entries in different logs have the same index and term, then their logs are identical in all preceding entries.

---

## Self-Check Questions Before Writing
- [ ] Have I simulated node network partitions (e.g. 3 nodes in partition A, 2 nodes in partition B)?
- [ ] Why can't a partition of 2 nodes commit any entries? (Quorum rule: $\lfloor N/2 \rfloor + 1$).
