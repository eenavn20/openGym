# JACKED — Reference Edition (Android only)

This incremental update builds upon JACKED v8 Premium. It is inspired by the user's reviewed Sotto AI monitoring UI, futuristic battery power UI and a supplied flame/streak milestone animation.

## Features implemented
- A **Daily Power** dashboard card with an instrument-style progress ring, large clear value, layered dark-glass background and three tactile metric cards.
- Progress uses **only recorded activity**: equal weighting of hydration up to 3,000 ml, nutrition up to 3,500 kcal and completion of today's gym check-in. It is *not* a medical, biological, energy or recovery score.
- Tap a metric to navigate to the existing tracker; tap Quick Log to open the existing quick-add menu. No second tracking database.
- A **7/14/30/50/100/180/365/500/1000-day** workout streak celebration, triggered only when a logged gym check-in actually reaches that streak. It reuses the current Ember character when visible.
- Optional Share Milestone uses the native Web Share API where available, with a clipboard fallback.
- Clear focus styles, tactile spring feedback and reduced-motion preference.
- No features or local data keys deleted, merged or migrated. Shadow, Ember, hydration bottle, Friends/Pods, Health Connect, BLE support and backups are unchanged.

## Engineering
- The additive features live in `figma-final/public/jacked-reference.js` and `jacked-reference.css`, loaded from `figma-final/index.html`. The original React app remains intact.
- Playwright regression checks in `figma-final/tests/reference-edition.spec.ts`; test these in CI or locally before producing a production release.
- The standalone APK provided to the user was repackaged from the previously delivered v8 Premium APK with equivalent reference-inspired presentation scripts. The CI runner did **not** generate or sign it: its RSA signing certificate is different from the earlier APK.
- Reinstall may be required because the developer certificate differs. **Always export tracking records from Settings & Backup before uninstalling the old APK.**
- A physical Android install, Bluetooth scale, Health Connect, notification permission, battery usage and low-end 60 FPS have not been validated in-device.
