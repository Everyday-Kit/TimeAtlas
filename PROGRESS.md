# UI rollout · 270101

Base 14b5df7. Quick build baseline 179175 entry bytes / 68332 gzip, offline 1931587 / 932321 gzip.
1. Shared typed choices, accessible listbox and visual viewport placement. Use the nearest modal as owner and the browser top layer to escape scroll clipping.
2. Calendar year/month and shared editable time fields. Retain civil projection and the caller's draft transaction.
3. Replace dock, groups, map, annual and holiday selectors. Migrate browser drivers and audit source/rendered controls.
4. Check types, units, release inventory, focused Chromium interactions/offline and Pages.
P0 foundation added. Type checks and placement unit passed. Next integrate year/month and time.
Picker integration complete. Direct edits clamp the selected date. Previous/next browse only. Shared time input retains projection/step logic. Type and three picker tests passed.
Migration and browser drivers complete. No native dropdowns in application markup, templates or TS constructors. Kept segmented controls and search dialogs. Confirmed disabled options, type-ahead, clipping, simulated keyboard offsets, scrolling, focus and nested cancellation. Fixed the missing WebKit click on touch backdrop by consuming touchstart. Unit suite 70/70. Chromium smoke, picker, offline calendar, duration, map and mixed Chromium/WebKit zone and annual tests passed. WebKit picker passed with the origin returning errors after caching. No native Safari or physical iOS device available. Next verify final inventory and Pages.
