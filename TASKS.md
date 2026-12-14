# Kitchen visualizer delivery tasks

The [PRD](PRD.md) defines the release scope. The [clickable mockup](mockup/index.html) validates the interaction before production artwork and Django development.

| Task | Depends on | Deliverable and acceptance |
|---|---|---|
| T1 · Validate one production cabinet zone | — | Composite all three real finish scans on one upper cabinet group. Compare with Blender references for grain scale, seams, and shadows. Choose runtime compositing or pre-rendered overlays based on quality and measured size. |
| T2 · Produce the two scene packs | T1 | Deliver original Window and Front kitchen assets with individual masks for the 15 and 14 cabinet fronts respectively. Identify each front by row, column and position in its stack. Exclude handles and foreground objects. |
| T3 · Publish scenes and finishes in Django | — | Add admin-managed scene and finish records plus a template and manifest. Publish exactly two scenes and three finishes in a stable display order. |
| T4 · Implement the selection flow | T3 | Connect expandable upper and lower menus, individual front selection, whole-row changes and Mixed status. Support repeated paint fills, kitchen-specific Undo, Warm White defaults and current-room Reset. Verify keyboard operation and accessible selected states. |
| T5 · Connect production imagery | T2, T4 | Composite finish changes without a reload. Keep drag handles accessible after moving panels, expanding menus and resizing. Load additional assets on demand and handle missing or failed assets gracefully. |
| T6 · Validate and release | T5 | Check all three finishes on each of the 29 fronts, including adjacent drawers in the same stack. Verify whole-row changes, cross-room state, Reset and reload behavior. Check mobile and desktop fidelity, asset budgets and cached interaction latency. |
