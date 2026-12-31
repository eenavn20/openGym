# JACKED v8 Premium build

This branch builds on `custom/jacked-v8-android-onboarding-backup` and preserves the exact local-tracker storage keys, original animated hydration bottle and Ember artwork, optional Friends/Pods, native scale/Health Connect integrations, Creator page, onboarding, data backup and application identifier.

## Approved visual refinement

- Original black, graphite, crimson color system in both Dark/Light modes.
- Consistent Manrope display headings plus Inter UI text.
- 8px spacing design token, selective neumorphic raised/inset controls, subtle static ambient gradients and glass menus.
- Transform/opacity GPU-friendly spring quick-add menu that reuses existing log dialogs.
- Subtle staggered card entry and menu feedback; no continuous decorative animation; respects reduced motion.

## Build

GitHub Actions `Custom openGym APK` builds and runs Playwright tests before creating a debug-signed Android APK. `JACKED Windows and iOS web packages` packages Windows EXE and an installable web distribution.

**Before installing:** export local data from Settings & Backup. Debug signing keys may differ from a previously installed APK, and installation over the old app can fail. An iOS native IPA is not provided: iPhone installation uses Safari Add to Home Screen after HTTPS hosting is configured.
