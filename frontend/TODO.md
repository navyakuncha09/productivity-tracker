# Productivity Dashboard Upgrade - TODO

## Approved Plan Steps (SaaS-style Layout)

### 1. Create new components ✅ COMPLETE
- [x] src/components/Sidebar.jsx (left sidebar with logo + menu)
- [x] src/components/Layout.jsx (sidebar + navbar + main wrapper)
- [x] src/pages/Analytics.jsx (stub page for menu)

### 2. Install dependencies [IN PROGRESS]
- [ ] `npm i react-icons --legacy-peer-deps`

### 3. Update existing components ✅ COMPLETE

### 4. Update App.jsx
- [ ] Wrap protected routes (/dashboard, /tasks, /sessions) with Layout

### 5. Upgrade Dashboard.jsx
- [ ] Use Layout, change to #f9fafb bg (slate-50)
- [ ] 4 BIG responsive GRID cards (icons: clock/pause/brain/check)
- [ ] Center session card (col-span-full, green/red gradients)
- [ ] Left tasks panel, right sessions
- [ ] Animations/hovers

### 6. Test & Verify
- [ ] Responsive (mobile sidebar toggle, grid)
- [ ] `npm run dev`, navigate to /dashboard
- [ ] Mark COMPLETE when done

Progress: Core layout components created. Installing deps → editing Navbar/Card/App/Dashboard...

### 3. Update existing components
- [ ] src/components/Navbar.jsx (add page title, profile dropdown)
- [ ] src/components/Card.jsx (big cards: rounded-2xl, shadow-xl, hover scale)

### 4. Update App.jsx
- [ ] Wrap protected routes (/dashboard, /tasks, /sessions) with Layout

### 5. Upgrade Dashboard.jsx
- [ ] Use Layout, change to #f9fafb bg (slate-50)
- [ ] 4 BIG responsive GRID cards (icons: clock/pause/brain/check)
- [ ] Center session card (col-span-full, green/red gradients)
- [ ] Left tasks panel, right sessions
- [ ] Animations/hovers

### 6. Test & Verify
- [ ] Responsive (mobile sidebar toggle, grid)
- [ ] `npm run dev`, navigate to /dashboard
- [ ] Mark COMPLETE when done

Progress: Starting with new components...
