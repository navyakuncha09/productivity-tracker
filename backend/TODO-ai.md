# Basic AI Logic for Sessions - TODO

## Steps:
- [x] 1. Update endSession: compute focusScore=(duration-idleTime)/duration*100, distracted(idle>20%), break(duration>60min), return metrics
- [x] 2. Add getSessionInsights to statsController: avg duration past 5 sessions as prediction
- [x] 3. Update routes/stats.js: GET /insights 
- [x] 4. Backend restarted successfully

