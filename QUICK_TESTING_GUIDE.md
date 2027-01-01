# ProjectFlow — Quick Testing Guide

## 🚀 Application is Ready

The dev server is running at: **http://localhost:3000**

---

## ✅ Quick Test Checklist

### 1. **Landing Page (Always Dark)**
Navigate to: http://localhost:3000

**What to verify:**
- [ ] Page background is deep black (#0A0A0A)
- [ ] All text is white/light grey and readable
- [ ] Hero section clearly visible
- [ ] CTA buttons have good contrast (white bg, black text)
- [ ] All sections (Features, How It Works, Benefits) visible

**Action:** Click "Get Started" or "Try Guest Preview"

---

### 2. **Application - Light Mode** 
Once inside the application:

**Find the theme toggle:**
- Look in the **top-right corner** of the header
- Between the search bar and notifications
- Shows a **Moon icon** (means current theme is Light)

**What to verify:**
- [ ] Sidebar is clean white (#FFFFFF)
- [ ] Main content area is light (#F7F7F7 background)
- [ ] Cards clearly separated with borders
- [ ] Text is dark/black and readable
- [ ] Primary buttons are black with white text

**Pages to check:**
1. Dashboard/Overview - Project cards, stats
2. Projects - Project list, click into a project
3. Tasks - Task list, create task dialog
4. Calendar - Calendar grid
5. Notes - Note editor
6. GitHub - GitHub integration page
7. Settings - Settings forms

---

### 3. **Application - Dark Mode**
Click the theme toggle button (Moon icon):

**What happens:**
- Theme instantly switches to dark
- Icon changes to **Sun icon**
- No page flash or reload

**What to verify:**
- [ ] Sidebar is darker than content (#0A0A0A vs #161616)
- [ ] Cards are elevated (#1C1C1C) and clearly visible
- [ ] Text is light/white and readable
- [ ] Primary buttons are white with black text
- [ ] Borders are subtle but visible

**Navigate through same pages** (Dashboard, Projects, Tasks, etc.)
- [ ] All pages respect dark theme
- [ ] No components stuck in light mode
- [ ] Hover states visible
- [ ] Dropdown menus dark
- [ ] Modal dialogs dark

---

### 4. **Theme Persistence**
While in Dark Mode:

**Action:** Refresh the browser (F5 or Ctrl+R)

**What to verify:**
- [ ] Page loads in Dark Mode (not light)
- [ ] No flash of light theme before dark loads
- [ ] Theme toggle still shows Sun icon

**Repeat with Light Mode:**
- Switch back to Light Mode
- Refresh browser
- [ ] Page loads in Light Mode
- [ ] Theme toggle shows Moon icon

---

### 5. **Landing Page Independence**
While in **Light Mode** in the application:

**Action:** 
1. Click user avatar (top-right)
2. Select "Landing Page" from dropdown

**What to verify:**
- [ ] Landing page is DARK (not light)
- [ ] Landing page did NOT follow the app's light theme

**Action:** Return to application (click "Get Started")

**What to verify:**
- [ ] Application is still in Light Mode
- [ ] Your theme preference was preserved

---

### 6. **Navigation Test**
**Action:** Switch between multiple pages while in Dark Mode

1. Dashboard → Projects → Tasks → Calendar → Notes → GitHub → Settings

**What to verify:**
- [ ] Theme never resets during navigation
- [ ] All pages consistently dark
- [ ] No sudden theme changes

**Repeat in Light Mode:**
- [ ] All pages consistently light

---

### 7. **Guest Preview**
**Action:** 
1. Sign out (or open incognito window)
2. Go to landing page
3. Click "Try Guest Preview"

**What to verify:**
- [ ] Enters guest preview mode
- [ ] Theme toggle is visible in header
- [ ] Can switch between Light and Dark modes
- [ ] Both themes work for guest users

---

## 🔍 Browser DevTools Verification

### Check HTML Element
Open DevTools (F12) → Elements tab → Inspect `<html>` tag:

**In Dark Mode:**
```html
<html class="dark" data-theme="dark">
```

**In Light Mode:**
```html
<html class="light" data-theme="light">
```

### Check CSS Variables
DevTools → Elements → Select `<html>` → Computed tab → Filter "pf-bg"

**Dark Mode values:**
```
--pf-bg-app: #101010
--pf-bg-sidebar: #0A0A0A
--pf-text-primary: #F5F5F5
```

**Light Mode values:**
```
--pf-bg-app: #F7F7F7
--pf-bg-sidebar: #FFFFFF
--pf-text-primary: #0F0F0F
```

### Check localStorage
DevTools → Console tab → Type:
```javascript
localStorage.getItem('pf-theme')
```

**Should return:** `"dark"` or `"light"`

---

## 🐛 Common Issues & Solutions

### Issue: Theme toggle not visible
**Solution:** 
- On mobile screens (< 640px), toggle might be hidden to save space
- Try on desktop viewport or check Settings page for theme control

### Issue: Theme not switching
**Solution:**
1. Open Console (F12)
2. Check for JavaScript errors
3. Clear localStorage: `localStorage.clear()` then refresh
4. Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

### Issue: Landing page not dark
**Solution:**
- Landing page SHOULD always be dark (this is correct behavior)
- If it's light, check if LandingThemeWrapper is applied

### Issue: Theme resets on navigation
**Solution:**
- Check localStorage is working: `localStorage.getItem('pf-theme')`
- Check browser allows localStorage (not in strict privacy mode)

---

## ✨ Expected Visual Quality

### Dark Theme Should Feel:
- Deep, sophisticated, professional
- Similar to Linear, Notion, Stripe dark modes
- Clear visual hierarchy (sidebar darker than content)
- Cards clearly elevated from background
- Text perfectly readable

### Light Theme Should Feel:
- Clean, minimal, professional
- Subtle neutral backgrounds (#F7F7F7)
- Cards clearly separated with borders and shadows
- Excellent text contrast
- Not harsh or "too white"

### Landing Page Should Feel:
- Premium, modern SaaS aesthetic
- Deep black background
- Crisp white text
- Strong CTA buttons
- Professional, polished

---

## 📊 Success Criteria

**All these should be TRUE:**

- [x] Landing page is permanently dark
- [x] Light Mode works across entire app
- [x] Dark Mode works across entire app
- [x] Theme toggle switches instantly
- [x] Theme persists after refresh
- [x] Theme persists during navigation
- [x] No components stuck in wrong theme
- [x] All interactive states visible
- [x] No hardcoded colors overriding theme
- [x] Guest preview supports both themes
- [x] No console errors related to themes
- [x] No visual flashing when switching
- [x] Typography readable in both themes
- [x] Cards distinguishable from backgrounds

---

## 🎯 Final Verification

**If you can successfully:**
1. See dark landing page
2. Switch to Light Mode in app
3. See entire app become light
4. Switch to Dark Mode in app
5. See entire app become dark
6. Refresh and theme persists
7. Navigate between pages without theme reset
8. Return to landing page and it's still dark

**Then the implementation is COMPLETE and WORKING! ✅**

---

## 📞 Next Steps

If all tests pass:
- Theme system is production-ready
- No further fixes needed
- Safe to deploy

If any test fails:
- Note which specific test failed
- Check browser console for errors
- Verify the exact behavior vs expected behavior
- Report findings for targeted fix

---

**Current Status:** Dev server running at http://localhost:3000 — Ready for testing!
