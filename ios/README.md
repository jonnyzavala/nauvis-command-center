# Command Center for iPhone

This private-install Xcode project opens the published Command Center in a native WebKit view. Planner and Construction use the same web release and sync service. The wrapper adds native feedback to whole-count Construction slider changes, group completion, and project completion. Rapid slider events are throttled. Turn haptics off under **Settings → Apps → Command Center → Construction Haptics**.

## Install on an iPhone

1. Open **ios/CommandCenter.xcodeproj** in Xcode on a Mac. Select the **CommandCenter** app target.
2. In **Signing & Capabilities**, choose your Apple development team or Personal Team. If signing asks for a unique bundle identifier, change it there.
3. Connect and unlock your iPhone, choose it as the run destination, and run the app. Follow Xcode’s on-device Developer Mode and trust prompts if they appear.
4. In your existing synced app, open the sync menu and choose **Generate one-time code**. In the native app, open **Local**, enter the same Supabase project URL and publishable key plus the one-time code, and choose **Pair this device**. Confirm your factory data appears and the header says **Synced** before making changes.

The native app has separate local storage from the home-screen website. It behaves as a new device, so the website can remain installed and paired. Use the existing sync or backup/restore flow for local-only saves. The first native launch requires access to the published site. Check offline relaunch and sync on the phone before depending on them.

## Smoke test

Use a disposable Construction task. Move a machine slider a few steps in each direction, mark the group complete, then finish a project. Expect a light tick while changing counts, a light impact for a completed group, and the iOS success pulse for the completed project. Reopen the app, verify the changes persisted, and test the native Settings toggle. If you export Construction PNGs, also verify **Save PNG** opens the system share sheet.

The website keeps its normal release flow. Only changes to this native shell require an Xcode build and reinstall.
