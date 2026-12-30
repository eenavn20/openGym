# JACKED Friend Pods — Cloud setup

Friend Pods is optional. **Everything else in JACKED stays usable offline.** The existing animated water bottle, Ember, workouts, nutrition, Health Connect and Creator / By Naveen screen stay unchanged.

## 1. Create a Supabase project
1. Visit https://supabase.com/dashboard and create your own project (for example, JACKED Pods).
2. In your project open **SQL Editor → New query**.
3. Copy and run the *complete* migration from **supabase/migrations/20261230_friend_pods.sql** in this repository.
4. The migration protects Pod tables with row-level security, revokes direct client table access, and creates authenticated RPCs for invitation, approval, progress and revocation. **Do not** disable those restrictions.

## 2. Configure email sign-in
1. Open **Authentication → Providers → Email** and enable email sign-in.
2. Open **Authentication → Email Templates → Magic Link**. Configure the message to display the one-time code placeholder {{ .Token }} instead of only a magic link.
3. Save. Each friend signs in with a **different email address** and their own one-time code.
4. Supabase's built-in email sender may have limits. Follow its current instructions if you need an external SMTP service.

## 3. Connect JACKED on both devices
1. Install the JACKED preview APK on each Android device.
2. Open **Friend Progress → Friend Pods**.
3. Find your Project URL and **public publishable key** (or legacy anon key) under your Supabase project's API settings.
4. Enter the Project URL, for example https://your-project.supabase.co, and the public key (starts with sb_publishable_ in recent projects).
5. Tap **Connect Supabase**. Enter your email, request the six-digit code, then enter it to sign in. Set your Pod display name.
6. The same Supabase project must be configured on both phones.

**Never paste** a database password, service-role key, sb_secret_ key, Gemini secret or other private credentials into JACKED.

For a developer-built APK, optional public build values VITE_JACKED_SUPABASE_URL and VITE_JACKED_SUPABASE_PUBLISHABLE_KEY can preconfigure this connection. Runtime setup works without rebuilding.

## 4. Create and join a Pod
1. **Owner**: Create Pod → Generate invite code → Copy invite; send the code privately.
2. **Friend**: Enter code → Request to join.
3. **Owner**: Review the pending request and tap **Approve friend** or **Decline**.
4. Until accepted, the friend cannot view shared progress. Invites expire after 48 hours, are single-use, and are invalidated when regenerated.
5. Each Pod allows one owner plus one friend in this preview; an owner can create up to three Pods.

## 5. Choose what to share
Each member chooses and explicitly starts sharing their own categories:
- Workout check-ins, sets and dates of activity
- Habit counts and days with a completed habit
- Latest weight (OFF by default)
- Goals completed/total
- Meal and macro summary (OFF by default)

**All five categories start OFF** for live Pods. After selecting metrics, tap **Start sharing selected progress**. Accepted members then see the opted-in metrics, with refresh approximately every 15 seconds while the Friend Pods screen is open, and foreground publishing around every 25 seconds while using other JACKED screens.

Shared consistency streaks count consecutive dates when *both* members recorded a workout or completed habit, and only when both consented to share their corresponding activity days.

**Never sent to Pods:** physique photos, archived Finances, archived Shadow chats, sleep records, Bluetooth identifiers, raw Health Connect data, locations, device IDs or email addresses.

To update your permissions, change the checkboxes AND tap **Update sharing**. Until Update succeeds online, older already-shared metrics may still be visible; the UI warns about this. Tap **Stop sharing & delete cloud copy** to withdraw all shared progress. Leaving a Pod or removing a friend deletes the departing member's server-side progress and revokes access. Closing a Pod deletes its memberships, invitations and shared progress.

### Privacy and operational limits
- The database—not merely the UI—checks verified login, Pod ownership, invitation state, membership approval and selective categories.
- Changing consent while offline cannot revoke a previously published server record until connectivity returns.
- Screenshots or reports saved by a friend can't be retrieved or erased later.
- The app remains **offline-first**, and only consented summaries go to Supabase.
- This is foreground, near-live synchronization—not an always-on background Android service.
- Commiting the repository cannot create your Supabase account, execute the migration, configure email or verify actual two-phone cloud syncing. You must complete the steps above.
- Before public distribution, test permission revocation on separate devices and add server-side invite attempt rate-limiting, account deletion and abuse monitoring.
- Free plan quotas, email limits and costs can change; review current Supabase pricing.

## Verify on two devices
1. Sign into Phone A and Phone B with separate emails.
2. Invite and request-to-join; confirm friend cannot see progress before approval.
3. Approve, but leave all sharing toggles OFF; both screens should still show no shared metrics.
4. Enable gym/habit sharing on each, log an activity on A, then observe B's dashboard while online.
5. On A, turn OFF weight and hit Update sharing; verify that B loses access to it.
6. Stop sharing and check B no longer sees A's metrics. Remove friend and confirm Pod access is revoked.
7. Check that local JACKED workouts, water animation, Ember, and old archived records still work when signed out.

Official API references:
- https://supabase.com/docs/reference/javascript/auth-signinwithotp
- https://supabase.com/docs/reference/javascript/auth-verifyotp
- https://supabase.com/docs/guides/database/row-level-security
- https://supabase.com/docs/guides/database/functions
