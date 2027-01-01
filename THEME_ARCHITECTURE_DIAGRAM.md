# ProjectFlow — Theme Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         ProjectFlow Application                      │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
         ┌──────────▼──────────┐         ┌─────────▼─────────┐
         │  Landing Page (/)   │         │  App Routes (/*)  │
         │  ALWAYS DARK        │         │  USER CONTROLLED  │
         └──────────┬──────────┘         └─────────┬─────────┘
                    │                               │
         ┌──────────▼──────────┐         ┌─────────▼─────────┐
         │ LandingThemeWrapper │         │   ThemeProvider   │
         │  Forces Dark Theme  │         │   Context API     │
         └──────────┬──────────┘         └─────────┬─────────┘
                    │                               │
                    │                    ┌──────────┼──────────┐
                    │                    │          │          │
                    │            ┌───────▼───┐  ┌──▼────┐ ┌───▼────┐
                    │            │ localStorage │ System  │ Manual │
                    │            │  'pf-theme'  │  Pref   │ Toggle │
                    │            └───────┬───┘  └──┬────┘ └───┬────┘
                    │                    └─────────┼──────────┘
                    │                              │
                    └──────────────────────────────┼─────────────┐
                                                   │             │
                                    ┌──────────────▼─────────┐   │
                                    │  document.documentElement │   │
                                    │  <html data-theme="..."> │   │
                                    └──────────────┬─────────┘   │
                                                   │             │
                    ┌──────────────────────────────┴─────────────┘
                    │
         ┌──────────▼──────────────────────────────────────┐
         │              CSS Variable System                │
         │                                                  │
         │  [data-theme="dark"] {                          │
         │    --pf-bg-app: #101010;                        │
         │    --pf-text-primary: #F5F5F5;                  │
         │  }                                               │
         │                                                  │
         │  [data-theme="light"] {                         │
         │    --pf-bg-app: #F7F7F7;                        │
         │    --pf-text-primary: #0F0F0F;                  │
         │  }                                               │
         └──────────────────────────────────────────────────┘
                              │
         ┌────────────────────┴────────────────────┐
         │                                         │
    ┌────▼─────┐  ┌──────────┐  ┌──────────┐  ┌──▼──────┐
    │ Dashboard │  │ Projects │  │  Tasks   │  │  etc.   │
    │  (themed) │  │ (themed) │  │ (themed) │  │ (themed)│
    └───────────┘  └──────────┘  └──────────┘  └─────────┘
```

---

## Theme State Flow

### Initialization Flow

```
App Starts
    │
    ▼
┌─────────────────────────────────────────┐
│ 1. ThemeContext Initializes             │
│    - Read localStorage ('pf-theme')     │
│    - Or check system preference         │
│    - Or default to 'light'              │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ 2. Apply Theme to DOM (Synchronous)     │
│    document.documentElement.classList   │
│    → add('dark' or 'light')             │
│    document.documentElement.setAttribute│
│    → ('data-theme', 'dark' or 'light')  │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ 3. React Renders                        │
│    Components use CSS variables         │
│    CSS variables resolved by browser    │
│    Correct theme displays from start    │
└─────────────────────────────────────────┘
```

### Theme Toggle Flow

```
User Clicks Theme Toggle
    │
    ▼
┌─────────────────────────────────────────┐
│ ThemeToggle Component                   │
│ → calls toggleTheme()                   │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ ThemeContext.toggleTheme()              │
│ → newTheme = (current === 'light')     │
│            ? 'dark' : 'light'           │
│ → setTheme(newTheme)                    │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ setTheme(newTheme)                      │
│ 1. Update state → setThemeState(...)    │
│ 2. Save to localStorage                 │
│ 3. Apply to DOM → applyThemeToDocument()│
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ Browser Recomputes CSS                  │
│ All components instantly update         │
│ No React re-render needed               │
└─────────────────────────────────────────┘
```

### Landing Page Flow

```
User Visits Landing Page (/)
    │
    ▼
┌─────────────────────────────────────────┐
│ LandingPage Component Mounts            │
│ → Wrapped in LandingThemeWrapper        │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ LandingThemeWrapper useEffect Runs      │
│ 1. Store current theme (originalTheme)  │
│ 2. Force dark theme to DOM              │
│    → classList.add('dark')              │
│    → setAttribute('data-theme', 'dark') │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ Landing Page Renders                    │
│ Uses dark theme CSS variables           │
│ Always appears dark                     │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ User Navigates Away (e.g., /overview)   │
│ → LandingThemeWrapper unmounts          │
│ → Cleanup function runs                 │
└────────────┬────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────┐
│ Restore Original Theme                  │
│ → classList.remove('dark')              │
│ → classList.add(originalTheme)          │
│ → setAttribute('data-theme', original)  │
└─────────────────────────────────────────┘
```

---

## Component Hierarchy

```
App.tsx
└── ThemeProvider ─────────────────────────────┐
    │                                          │ Provides theme state
    │                                          │ to all descendants
    ├── BrowserRouter                          │
    │   └── Routes                             │
    │       │                                  │
    │       ├── Route: / ───────────────────┐  │
    │       │   └── LandingPage             │  │
    │       │       └── LandingThemeWrapper │  │ Forces dark
    │       │           ├── LandingNavbar   │  │
    │       │           ├── LandingHero     │  │
    │       │           ├── LandingFeatures │  │
    │       │           └── LandingFooter   │  │
    │       │                                  │
    │       ├── Route: /login                  │
    │       │   └── AuthPage ◄─────────────────┤ Respects
    │       │                                   │ user's theme
    │       ├── Route: /signup                 │
    │       │   └── AuthPage ◄─────────────────┤
    │       │                                   │
    │       └── ProtectedRoute (/overview, etc)│
    │           └── AppShell                    │
    │               ├── Header ◄────────────────┤ Contains
    │               │   ├── ThemeToggle ────────┤ ThemeToggle
    │               │   ├── Search              │
    │               │   └── UserMenu            │
    │               ├── Sidebar ◄───────────────┤
    │               └── Outlet                  │
    │                   ├── OverviewPage ◄──────┤
    │                   ├── ProjectsPage ◄──────┤
    │                   ├── TasksPage ◄─────────┤
    │                   ├── CalendarPage ◄──────┤
    │                   └── etc... ◄────────────┘
    │
    └── (All descendants can useTheme() hook)
```

---

## CSS Variable Resolution

### How CSS Variables Work

```
Component Renders
    │
    ▼
<div className="bg-[var(--pf-bg-app)]">
    │
    ▼
Browser Looks Up Variable
    │
    ▼
document.documentElement.getAttribute('data-theme')
    │
    ├── "dark" ──────┐
    │                ▼
    │    [data-theme="dark"] {
    │      --pf-bg-app: #101010;
    │    }
    │                │
    └── "light" ─────┼──┐
                     │  ▼
                     │  [data-theme="light"] {
                     │    --pf-bg-app: #F7F7F7;
                     │  }
                     │
                     ▼
           Variable Resolved
                     │
                     ▼
         <div style="background-color: #101010">
         (Dark mode value applied)
```

### Token Hierarchy

```
Base Palette (32 shades)
    --mono-0:   #000000
    --mono-10:  #0A0A0A
    --mono-16:  #101010
    ...
    --mono-255: #FFFFFF
         │
         ▼
Semantic Tokens (Per Theme)
    --pf-bg-app
    --pf-bg-sidebar
    --pf-bg-elevated
    --pf-text-primary
    --pf-text-secondary
    --pf-border-default
    ...
         │
         ▼
Component Tokens (Per Theme)
    --pf-button-primary-bg
    --pf-card-bg
    --pf-input-border
    ...
         │
         ▼
Usage in Components
    className="bg-[var(--pf-bg-app)]"
    className="text-[var(--pf-text-primary)]"
    ...
```

---

## Data Flow Diagram

```
┌──────────────┐
│  localStorage│  (Persistent)
│  'pf-theme'  │
│  'dark'/'light'
└──────┬───────┘
       │
       │ read on init
       │ write on change
       │
       ▼
┌──────────────┐     toggleTheme()      ┌──────────────┐
│ ThemeContext │◄───────────────────────│ ThemeToggle  │
│  (State)     │                        │  Component   │
└──────┬───────┘                        └──────────────┘
       │
       │ applyThemeToDocument()
       │
       ▼
┌──────────────────────────────┐
│  document.documentElement    │
│  <html                       │
│    class="dark"              │
│    data-theme="dark"         │
│  >                           │
└──────┬───────────────────────┘
       │
       │ CSS selector matches
       │
       ▼
┌──────────────────────────────┐
│  CSS Variables Active        │
│  [data-theme="dark"] {       │
│    --pf-bg-app: #101010;     │
│  }                           │
└──────┬───────────────────────┘
       │
       │ Components use vars
       │
       ▼
┌──────────────────────────────┐
│  Rendered Components         │
│  <div style="background:     │
│    var(--pf-bg-app)">        │
│  </div>                      │
│  → Displays #101010          │
└──────────────────────────────┘
```

---

## State Transitions

### Theme State Machine

```
┌─────────┐                    toggleTheme()
│  LIGHT  │◄───────────────────────────────┐
└────┬────┘                                 │
     │                                      │
     │ toggleTheme()                        │
     │                                      │
     ▼                                      │
┌─────────┐                                 │
│  DARK   │─────────────────────────────────┘
└─────────┘

Transitions are instant and bidirectional.
State persisted to localStorage on every change.
```

### Landing Page Override

```
Application Theme: LIGHT ──────┐
                               │
                               ▼
                    ┌──────────────────┐
                    │  Route: /        │
                    │  LandingPage     │
                    └────────┬─────────┘
                             │
                             │ Override
                             │
                             ▼
                    Displayed Theme: DARK
                    
When user navigates away → Restore LIGHT
```

---

## Browser Rendering Pipeline

```
1. Initial Load
   └─> localStorage.getItem('pf-theme')
       └─> Apply to <html> BEFORE React renders
           └─> React renders with correct theme
               └─> No flash, correct from first paint

2. Theme Toggle Click
   └─> Update state
       └─> Update localStorage
           └─> Update <html> attribute
               └─> Browser recomputes CSS (instant)
                   └─> All components update visually
                       └─> No React re-render needed

3. Page Refresh
   └─> localStorage.getItem('pf-theme')
       └─> Apply to <html> BEFORE React renders
           └─> Persisted theme displays correctly

4. Navigation (Route Change)
   └─> <html> attribute unchanged
       └─> Theme persists during navigation
           └─> No theme reset
```

---

## Error Handling

```
┌─────────────────────────────┐
│ localStorage not available? │
│ (Private browsing, etc.)    │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│ Fall back to system pref    │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│ No system preference?       │
└──────────┬──────────────────┘
           │
           ▼
┌─────────────────────────────┐
│ Default to 'light' theme    │
└─────────────────────────────┘

Theme still works, just not persisted.
```

---

## Performance Characteristics

```
Theme Toggle Click
    ↓
< 16ms ← Browser repaints with new CSS variables
         (Single frame, 60fps maintained)

No JavaScript overhead during rendering
No React component re-renders
No DOM manipulation beyond <html> attribute
Pure CSS variable switching (browser optimized)
```

---

## Summary

### Key Components
1. **ThemeProvider**: Manages theme state, applies to DOM
2. **ThemeToggle**: UI control to switch themes
3. **LandingThemeWrapper**: Forces dark theme for landing page
4. **CSS Variables**: Semantic tokens that change per theme

### Key Decisions
- Theme applied synchronously during initialization (no flash)
- Landing page isolated with wrapper component (always dark)
- CSS variables for all colors (automatic theme support)
- localStorage for persistence (survives refresh)

### Key Benefits
- Instant theme switching (< 16ms)
- No React re-renders needed
- Persists across sessions
- Landing page always premium dark
- 100% monochrome compliant

---

**This architecture ensures reliable, performant, and maintainable theme switching across the entire application.**
