# ProjectFlow Monochrome Design — Quick Start Guide

## 🎯 What Changed?

ProjectFlow has been transformed from a colorful "Fresh Lavender" theme to a **premium monochrome design** that looks like a professional SaaS platform.

---

## 🚀 Getting Started

### 1. View the New Dashboard

The application is already running at **http://localhost:3000**

Navigate to the **Overview** page to see the new monochrome dashboard featuring:
- ✨ Animated stat cards with trend indicators
- 📊 Circular progress ring
- 📝 Recent activity feed
- 📈 Quick stats bar

### 2. Key Visual Changes

**Before (Lavender Theme):**
- Purple/lavender accent colors (#6854C7)
- Colorful status indicators
- Lavender backgrounds and borders

**After (Monochrome):**
- Black, grey, and white only
- Different shades create visual hierarchy
- Professional, sophisticated appearance

---

## 🎨 Using the Monochrome Design System

### Color Tokens

All new components should use the `pf-*` token system:

```tsx
// Text colors
text-[var(--pf-text-primary)]      // Deep black (#171717)
text-[var(--pf-text-secondary)]    // Medium grey (#686868)
text-[var(--pf-text-muted)]        // Light grey (#777777)

// Backgrounds
bg-[var(--pf-bg-primary)]          // Off-white (#FAFAFA)
bg-[var(--pf-bg-elevated)]         // Pure white (#FFFFFF)
bg-[var(--pf-bg-hover)]            // Light grey (#F8F8F8)

// Borders
border-[var(--pf-border-default)]  // Grey border (#DCDCDC)
border-[var(--pf-border-strong)]   // Darker border (#B8B8B8)

// Shadows
shadow-[var(--pf-shadow-sm)]       // Subtle card shadow
shadow-[var(--pf-shadow-md)]       // Medium depth
shadow-[var(--pf-shadow-lg)]       // Prominent shadow
```

### Component Examples

#### Button
```tsx
import { Button } from '@/components/ui/Button';

// Primary (black background, white text)
<Button variant="primary">Save Changes</Button>

// Secondary (light grey background)
<Button variant="secondary">Cancel</Button>

// Outline (transparent with border)
<Button variant="outline">View Details</Button>

// Ghost (transparent, text only)
<Button variant="ghost">Learn More</Button>
```

#### Card
```tsx
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';

<Card>
  <CardHeader>
    <CardTitle>Project Statistics</CardTitle>
  </CardHeader>
  <CardContent>
    <p className="text-[var(--pf-text-secondary)]">
      Your content here
    </p>
  </CardContent>
</Card>
```

#### Input
```tsx
import { Input } from '@/components/ui/Input';

<Input 
  type="text"
  placeholder="Enter project name..."
  className="w-full"
/>
```

---

## 🌈 When to Use Color

The monochrome design is intentional, but you can still use **semantic colors** for status:

```tsx
// Success (subtle green-grey)
className="text-[var(--pf-status-success)] bg-[var(--pf-status-success-bg)]"

// Warning (subtle yellow-grey)
className="text-[var(--pf-status-warning)] bg-[var(--pf-status-warning-bg)]"

// Error (subtle red-grey)
className="text-[var(--pf-status-error)] bg-[var(--pf-status-error-bg)]"

// Info (subtle blue-grey)
className="text-[var(--pf-status-info)] bg-[var(--pf-status-info-bg)]"
```

**Note:** Even status colors are muted and monochrome-ish to maintain the premium aesthetic.

---

## ✨ Motion & Animation

### Using Framer Motion

The new dashboard uses **motion** (Framer Motion) for smooth animations:

```tsx
import { motion } from 'motion/react';

// Fade in on mount
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
>
  Your content
</motion.div>

// Hover animation
<motion.button
  whileHover={{ scale: 1.02 }}
  whileTap={{ scale: 0.98 }}
>
  Click me
</motion.button>
```

### Timing Guidelines

- **Fast** (150ms): Button hovers, simple state changes
- **Base** (200ms): Card hovers, border transitions
- **Slow** (300ms): Page transitions, complex animations

---

## 📐 Layout Best Practices

### Spacing
```tsx
// Use consistent spacing
className="space-y-6"       // 24px vertical spacing
className="gap-4"           // 16px grid gap
className="p-6"             // 24px padding
```

### Rounded Corners
```tsx
// Cards and surfaces
className="rounded-xl"      // 12px radius

// Buttons and inputs
className="rounded-lg"      // 8px radius

// Pills and badges
className="rounded-full"    // Full radius
```

### Shadows for Depth
```tsx
// Subtle cards
className="shadow-[var(--pf-shadow-sm)]"

// Elevated modals
className="shadow-[var(--pf-shadow-lg)]"

// Popovers and dropdowns
className="shadow-[var(--pf-shadow-xl)]"
```

---

## 🎯 Design Principles

### 1. Visual Hierarchy Through Contrast
Use different shades of grey to create hierarchy:
- **Primary content:** Deep black (`--pf-text-primary`)
- **Secondary content:** Medium grey (`--pf-text-secondary`)
- **Tertiary content:** Light grey (`--pf-text-muted`)

### 2. Subtle Depth
Create depth with:
- Soft shadows (`--pf-shadow-sm`, `--pf-shadow-md`)
- Layered surfaces (white cards on grey background)
- Border contrast

### 3. Purposeful Motion
Animations should:
- Feel snappy and responsive
- Never block user interaction
- Respect `prefers-reduced-motion`

### 4. Breathing Room
- Don't cram content
- Use whitespace generously
- Comfortable padding and margins

---

## 🔄 Migrating Existing Components

If you have components using the old lavender theme:

### Before (Lavender)
```tsx
<div className="bg-[var(--ph-bg-card)] border-[var(--ph-border)] text-[var(--ph-text-primary)]">
  <button className="bg-[var(--ph-accent)] text-white">
    Click me
  </button>
</div>
```

### After (Monochrome)
```tsx
<div className="bg-[var(--pf-card-bg)] border-[var(--pf-card-border)] text-[var(--pf-text-primary)]">
  <button className="bg-[var(--pf-button-primary-bg)] text-[var(--pf-button-primary-text)]">
    Click me
  </button>
</div>
```

**Search & Replace Guide:**
- `--ph-bg-card` → `--pf-card-bg`
- `--ph-border` → `--pf-border-default`
- `--ph-text-` → `--pf-text-`
- `--ph-accent` → `--pf-primary`

---

## 🌙 Dark Mode

Dark mode is automatically supported via system preference:

```css
@media (prefers-color-scheme: dark) {
  /* All tokens automatically invert */
  --pf-bg-primary: #0A0A0A;
  --pf-text-primary: #F3F3F3;
  /* ... etc */
}
```

No additional code needed in your components!

---

## 🎨 Adding Subtle Gradients (Optional)

For hero sections or special highlights:

```tsx
// Subtle dark gradient
<div className="bg-[var(--pf-gradient-dark)] text-white p-12">
  <h1>Premium Feature</h1>
</div>

// Custom monochrome gradient
<div style={{
  background: 'linear-gradient(135deg, #F8F8F8 0%, #FFFFFF 100%)'
}}>
  Content
</div>
```

**Remember:** Use gradients sparingly for maximum impact.

---

## 📦 Available Components

### Updated Components (Using Monochrome)
- ✅ Button
- ✅ Card
- ✅ Input
- ✅ ProjectFlowDashboard

### Legacy Components (Still using Lavender)
These will need updating in Phase 2:
- Badge
- Dialog
- DropdownMenu
- EmptyState
- Select
- Switch
- Table
- Tabs
- Textarea
- Tooltip

---

## 🛠️ Common Patterns

### Stat Card
```tsx
<div className="rounded-2xl border border-[var(--pf-border-default)] bg-[var(--pf-card-bg)] p-6 shadow-[var(--pf-shadow-sm)]">
  <div className="flex items-center justify-between mb-4">
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--pf-bg-secondary)]">
      <Icon className="h-5 w-5" />
    </div>
    <span className="text-sm font-semibold text-[var(--pf-text-muted)]">
      +12%
    </span>
  </div>
  <h3 className="text-sm font-medium text-[var(--pf-text-secondary)] mb-1">
    Active Projects
  </h3>
  <p className="text-3xl font-bold text-[var(--pf-text-primary)]">
    24
  </p>
</div>
```

### List Item with Hover
```tsx
<button className="w-full flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-[var(--pf-bg-hover)]">
  <div className="h-8 w-8 rounded-lg bg-[var(--pf-bg-secondary)]">
    <Icon />
  </div>
  <div className="text-left">
    <p className="font-medium text-[var(--pf-text-primary)]">Item Title</p>
    <p className="text-sm text-[var(--pf-text-muted)]">Description</p>
  </div>
</button>
```

### Progress Bar
```tsx
<div className="h-2 w-full bg-[var(--pf-border-subtle)] rounded-full overflow-hidden">
  <div 
    className="h-full bg-[var(--pf-primary)] transition-all duration-300"
    style={{ width: '75%' }}
  />
</div>
```

---

## 🔍 Troubleshooting

### Tokens Not Showing?
Make sure `monochrome-tokens.css` is imported in `index.css`:
```css
@import "./styles/monochrome-tokens.css";
```

### Dark Mode Not Working?
Check your system preferences:
- Windows: Settings > Personalization > Colors
- Mac: System Preferences > General > Appearance

### Animations Too Fast/Slow?
Adjust transition durations:
```tsx
className="transition-all duration-[var(--pf-transition-fast)]"  // 150ms
className="transition-all duration-[var(--pf-transition-base)]"  // 200ms
className="transition-all duration-[var(--pf-transition-slow)]"  // 300ms
```

---

## 📚 Additional Resources

- **Full Documentation:** `MONOCHROME_REBRANDING.md`
- **Token Reference:** `src/styles/monochrome-tokens.css`
- **Example Component:** `src/components/dashboard/ProjectFlowDashboard.tsx`
- **Updated Components:** `src/components/ui/`

---

## 🎓 Learning Path

1. **Explore the new dashboard** at http://localhost:3000
2. **Review token definitions** in `monochrome-tokens.css`
3. **Study the ProjectFlowDashboard** component for patterns
4. **Experiment** with creating new monochrome components
5. **Migrate** existing components following the guide above

---

**Happy Building! 🚀**

The monochrome design system is production-ready and fully functional. Start creating beautiful, professional interfaces!
