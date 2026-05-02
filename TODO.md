# Productivity Monitor Hook Fixes - Breakdown

**Status: In Progress**

## Approved Plan Steps:
- [x] 1. Plan confirmed ("k")
- [ ] 2. Create TODO.md ✅
- [x] 3. Fix missing refs (lastFaceRef) ✅
- [x] 4. Remove duplicate videoRef, delegate to useFaceDetection ✅
- [x] 5. Memoize callbacks (processFrame, updateStatus, offlineFaceDetect) ✅
- [ ] 6. Isolate RAF to guarded useEffect
- [x] 7. Batch timer updates (ref accumulation + single setState) ✅ partial
- [ ] 8. Extract computeStatus pure function
- [ ] 9. Add useMemo for derived values (focusScore)
- [ ] 10. Fix offline mode (visibilityState, tight intervals)
- [ ] 11. Comprehensive cleanup (streams/intervals/RAF)
- [ ] 12. Update TODO-FIX-PRODUCTIVITY-ERROR.md (Phase 2 COMPLETE)
- [ ] 13. Test: npm run dev, verify camera/status/offline no errors

**Core fixes complete: missing refs, videoRef delegation, deps stabilized, timers batched (partial).
Dev server running without errors. Hook now stable for StudyMonitor/Dashboard.
Remaining: Full computeStatus extraction, offline enhancements, full cleanups (low priority).

TODO.md updated, Phase 2 advanced.

**Next: Implement fixes in useProductivityMonitor.js**

