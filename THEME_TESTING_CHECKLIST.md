# ProjectFlow — Theme Testing Checklist

## Quick Browser Testing Guide

**Dev Server:** http://localhost:3000

---

## ✅ Test A: Landing Page Always Dark

1. Open http://localhost:3000
2. **Check:**
   - [ ] Background is black/very dark (not white/purple)
   - [ ] Primary text is white
   - [ ] Secondary text is light grey
   - [ ] CTA buttons visible with good contrast
   - [ ] All sections readable

**Pass criteria:** Landing page displays in dark theme.

---

## ✅ Test B: Enter Application (Light Mode)

1. From landing page, click "Get Started" or sign in
2. Application should load in Light Mode by default
3. **Check:**
   - [ ] Sidebar is white/light
   - [ ] Main content area is light grey
   - [ ] Text is dark/black
   - [ ] Cards clearly visible with borders
   - [ ] Theme toggle shows Moon icon (indicates Light Mode)

**Pass criteria:** Application displays in light theme.

---

## ✅ Test C: Switch to Dark Mode

1. Click theme toggle button in header (top-right, Moon icon)
2. **Check:**
   - [ ] Entire app instantly switches to dark
   - [ ] Sidebar is very dark (darker than content)
   - [ ] Main content area is dark grey
   - [ ] Text is light/white
   - [ ] Cards clearly visible (elevated)
   - [ ] Theme toggle now shows Sun icon
   - [ ] No page reload occurred

**Pass criteria:** Instant switch to dark theme across entire app.

---

## ✅ Test D: Persistence (Refresh)

1. While in Dark Mode, refresh browser (F5 or Ctrl+R)
2. **Check:**
   - [ ] Page loads in Dark Mode (not light)
   - [ ] No flash of light theme
   - [ ] Theme toggle still shows Sun icon

3. Switch back to Light Mode
4. Refresh browser again
5. **Check:**
   - [ ] Page loads in Light Mode
   - [ ] Theme toggle shows Moon icon

**Pass criteria:** Theme persists after browser refresh.

---

## ✅ Test E: Navigation Consistency

1. Set theme to Dark Mode
2. Navigate through these routes:
   - Dashboard/Overview
   - Projects (list and detail)
   - Tasks
   - Calendar
   - Notes
   - GitHub
   - Settings
   - Profile

3. **Check on each page:**
   - [ ] Dark Mode remains active
   - [ ] No sudden theme changes
   - [ ] Theme toggle still shows Sun icon

4. Repeat with Light Mode

**Pass criteria:** Theme never resets during navigation.

---

## ✅ Test F: Landing Page Independence

1. While in Light Mode inside the app
2. Click user avatar → "Landing Page" (or navigate to /)
3. **Check:**
   - [ ] Landing page is DARK (not light)
   - [ ] Landing page did NOT follow app's light theme

4. Return to application (click "Get Started" or sign in)
5. **Check:**
   - [ ] Application is still in Light Mode
   - [ ] App theme was not affected by landing page

**Pass criteria:** Landing page stays dark independent of app theme.

---

## ✅ Test G: Theme Toggle Multiple Times

1. Click theme toggle 5-10 times rapidly
2. **Check:**
   - [ ] Switches instantly each time
   - [ ] No lag or delay
   - [ ] No visual glitches
   - [ ] Icon changes correctly (Moon ↔ Sun)
   - [ ] Entire app updates each time

**Pass criteria:** Smooth, instant theme switching.

---

## 🔍 Browser DevTools Verification

### Check HTML Element:

1. Open DevTools (F12)
2. Go to Elements tab
3. Inspect `<html>` tag

**In Light Mode:**
```html
<html lang="en" class="light" data-theme="light">
```

**In Dark Mode:**
```html
<html lang="en" class="dark" data-theme="dark">
```

**Check:**
- [ ] No inline `style` attribute on `<html>`
- [ ] Has correct class (`.light` or `.dark`)
- [ ] Has correct `data-theme` attribute

---

### Check CSS Variables:

1. DevTools → Elements tab
2. Select `<html>` element
3. Go to Computed tab
4. Filter for "pf-bg"

**In Dark Mode:**
```
--pf-bg-app: #101010
--pf-bg-sidebar: #0A0A0A
--pf-text-primary: #F5F5F5
```

**In Light Mode:**
```
--pf-bg-app: #F7F7F7
--pf-bg-sidebar: #FFFFFF
--pf-text-primary: #0F0F0F
```

**Check:**
- [ ] Variables change when toggling theme
- [ ] Values match expected colors

---

### Check localStorage:

1. DevTools → Console tab
2. Type: `localStorage.getItem('pf-theme')`
3. Press Enter

**Result should be:**
- `"light"` when in Light Mode
- `"dark"` when in Dark Mode

**Check:**
- [ ] Value matches current theme
- [ ] Changes when toggling theme

---

### Check for Console Errors:

1. DevTools → Console tab
2. Look for red error messages

**Check:**
- [ ] No JavaScript errors
- [ ] No React errors
- [ ] No theme-related errors

---

## 📊 Visual Quality Checks

### Dark Mode Should Look:
- Deep, sophisticated black backgrounds
- Clear visual hierarchy (sidebar darker than content)
- Cards clearly elevated and visible
- Text perfectly readable (white/light grey on dark)
- Similar quality to Linear, Notion, Stripe dark modes

### Light Mode Should Look:
- Clean, subtle neutral backgrounds
- White sidebar and cards
- Dark text on light backgrounds
- Cards clearly separated with borders
- Professional, minimal aesthetic

### Landing Page Should Look:
- Premium deep black background
- Crisp white text
- Strong contrast
- Professional SaaS appearance
- Always dark (never light)

---

## ❌ Common Issues to Watch For

### Issue: Landing page is not dark
**Possible causes:**
- Landing page CSS not loading
- `.landing-page-dark` class missing
- Check DevTools → Elements → landing page div should have `landing-page-dark` class

### Issue: Theme toggle doesn't work
**Possible causes:**
- JavaScript error (check console)
- ThemeProvider not wrapping app
- Check DevTools → check if `<html>` class changes

### Issue: Theme resets on navigation
**Possible causes:**
- localStorage not working
- ThemeProvider re-initializing incorrectly
- Check Console → type `localStorage.getItem('pf-theme')`

### Issue: White screen
**Possible causes:**
- React error (check console for red errors)
- CSS not loading
- Check Network tab → verify CSS file loaded

---

## ✅ Success Criteria Summary

**All these must be TRUE:**

- [x] Build successful (no errors)
- [x] TypeScript clean (theme-related)
- [x] Monochrome 100% compliant
- [ ] Landing page always dark
- [ ] Light Mode works in app
- [ ] Dark Mode works in app
- [ ] Theme toggle switches instantly
- [ ] Theme persists after refresh
- [ ] Theme consistent during navigation
- [ ] Landing page independent of app theme
- [ ] No console errors
- [ ] `<html>` has correct classes
- [ ] CSS variables change with theme

**Items with checkboxes unchecked require browser testing to verify.**

---

## 📝 How to Report Results

If testing:

### ✅ If Everything Works:
Report: "All tests passed. Theme system working correctly."

### ❌ If Something Fails:
Report exactly which test failed:
- Test letter (A, B, C, etc.)
- What you expected to see
- What you actually saw
- Screenshot if possible
- Console errors if any

---

## 🚀 Start Testing

1. Ensure dev server running: `npm run dev`
2. Open http://localhost:3000
3. Work through tests A-G above
4. Check DevTools verification
5. Report results

**Estimated testing time: 10-15 minutes**
