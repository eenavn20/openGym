# Optional private Shadow AI / Gemini backend

GRIND MODE ships with a fully offline, rule-based Shadow coach. To use real Gemini AI, the app needs your **private server endpoint**. No Gemini key is stored in the Android APK or checked into GitHub.

This Cloudflare Worker is a deployable starting point, not an automatically activated cloud service. The service may cost money depending on Gemini/Cloudflare quotas.

1. Create a Cloudflare account, install Wrangler, and open this folder.
2. Run `npx wrangler login`.
3. Run `npx wrangler secret put GEMINI_API_KEY` and enter your personal key from Google AI Studio.
4. Run `npx wrangler secret put SHADOW_ACCESS_TOKEN` and enter a **random, unique 32+ character secret**. Do not reuse passwords. Keep it private.
5. Confirm the `ALLOWED_ORIGINS` list in `wrangler.jsonc`: Android Capacitor usually uses `https://localhost`; use the exact origin of your installed WebView.
6. Run `npx wrangler deploy`.
7. In GRIND MODE → Settings & Backup, enter the Worker HTTPS URL (not the Gemini API key). In Shadow AI, select Gemini and enter your **proxy access code** when needed. Access codes remain in volatile UI state (not local storage or backups).

The proxy requires Bearer authentication, validates allowed Origin, limits request size and makes an HTTPS call to Gemini server-side. It sends only the user's explicit message and limited workout/meal summaries, not photos, health records, or finances.

Security note: this personal shared-code approach is **not suitable for public multi-user distribution**. If you later publish GRIND MODE, add per-user auth, strong rate limits, spending limits, abuse monitoring and secure cloud data policies. You can rotate or revoke your server secrets at any time.

To verify Gemini model names and usage, check Google AI Studio and Gemini API documentation before deployment.

## Optional JACKED food photo scanner

The same authenticated Worker now exposes POST `/food-scan`. Deploy the updated Worker using the steps above. In JACKED → Macros → Open scanner → Private AI connection, enter the base HTTPS Worker URL and private proxy access code. Select a meal photo, optionally describe the portion/recipe, then explicitly select Analyze. Review the estimates and use the existing meal form to save. The photo is not stored by JACKED; only the compressed photo and optional details are forwarded to the configured Gemini provider, which has its own data-use policies. Free usage is limited and is not guaranteed forever. Configure a currently available image-capable model via FOOD_SCAN_MODEL if the default is unavailable; enforce provider quotas and request limits before exposing the service. Camera capture requires a device/browser that supports the HTML capture input; gallery and manual logging remain available. No provider keys in the repository or APK. The endpoint is not automatically deployed.

### Choose Claude instead of Gemini for food scanning

Gemini is the default. To explicitly opt into Claude, set `FOOD_SCAN_PROVIDER=claude` and `CLAUDE_FOOD_MODEL` to an available vision-capable Claude model supporting structured outputs in the Worker's environment. Set the `ANTHROPIC_API_KEY` as a Worker secret (`npx wrangler secret put ANTHROPIC_API_KEY`). The existing `SHADOW_ACCESS_TOKEN` and allowed origins are still required. Claude API usage is separately billed; configure a spending cap before enabling it. Food photos are sent only to the selected provider. No automatic cross-provider fallback or billing activation. To return to Gemini set `FOOD_SCAN_PROVIDER=gemini` and configure `GEMINI_API_KEY`. The Shadow chat route continues to use Gemini independently. Neither service is deployed by this change.
