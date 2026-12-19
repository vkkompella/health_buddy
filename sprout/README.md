# Sprout

## Build the companion app

Install Node 24 and Android SDK 37. Run `npm ci` at the repository root. In this folder run `npm ci`, then `npm run build` to bundle the shared menu, photos and health logic. Run `gradlew.bat assembleDebug` on Windows or `./gradlew assembleDebug` on Linux. Rebuild the bundle after changes. The debug APK is in `app/build/outputs/apk/debug/`.

## Health and Plus

Open Profile → Manage plan → Open Health Buddy Plus. The system browser handles sign-in and Razorpay checkout. After payment return to /plus, refresh payment status, create a code and paste it into Sprout. The code expires after ten minutes. Repeat after renewal. Only the paid-through time is stored on the device and it applies to all local users. Local controls can be modified on a user-controlled device. Server-side features independently check verified payments.

Release builds open the signed-in dashboard in the browser. The debug app and local website also support a shared fictional demo with SQLite storage in the repository's ignored .wrangler directory. Run `npm start` here and use http://127.0.0.1:4174. For Android debug run `adb reverse tcp:4174 tcp:4174`. The demo has no account isolation, never processes payments and must stay on loopback. Demo data persists across logout. Use fictional data only.

Run `node test-billing.cjs` for in-memory payment tests. With Chrome installed and a screenshots directory present, run `node test.cjs` for the UI and `node test-health.cjs` with the demo server running.

## Website

Run `npm start` and open http://127.0.0.1:4174. Static hosting alone excludes Health Buddy. Camera access requires localhost or HTTPS. The offline menu is bundled with the Android app. Barcode lookup and external menus need internet access.

After changing JavaScript in src/, run `npm ci` once for dependencies and `npm run build` to regenerate web/app.js. Rebuild the APK after changing any web asset. `node test.cjs` exercises the bundled files in installed Chrome using simulated camera streams and a mocked Open Food Facts response. Create screenshots/ first if missing.

## Location and nutrition

Choose a region manually or use approximate location over HTTPS or localhost. Sprout matches coordinates on the device to the nearest listed city within 150 km. This is an approximate regional match, not a boundary or stock check. The selection lasts for the session. Each of six Indian regions adds two meal ideas from src/places.js to the general collection.

Daily goals and dated entries use localStorage under sprout.diary.v1, shared by anyone using this browser profile or app installation. They remain after logout. Food diary → Clear diary and goals removes them. Dates follow local device time. Past days show current targets. Optional missing nutrient values count as zero. Targets are user-entered. Under 18 profiles hide daily targets and skip their ranking bonus.

## Personalization and limitations

- With `sessionOnly=true` in src/account.js, launch clears the Sprout account and legacy profile and saved keys. Registration skips passwords. Reloading or returning to a stopped Android activity starts over. Set the flag to false and rebuild to enable persistent profiles again. Cleared data cannot be recovered.
- Routine answers adjust order only. Strength training favours protein, endurance activities favour carbs, and frequent workouts give these preferences more weight. Daily activity adjusts the emphasis on fibre, protein or energy. Meal timing favours regular meals or quick options.
- Adults choose a goal or no specific goal. Age, height and weight bands shift a rough serving-size preference within each meal category. Gain and loss favour higher and lower energy servings respectively, maintenance favours the middle, and muscle building prioritises protein. These are menu sorting heuristics, not calculated energy requirements. Under 18s skip goal scoring.
- src/menu.js contains 12 illustrative servings, estimates and listed allergens. Photos illustrate the dishes. Have recipes, portion sizes, nutrition and allergen data verified before public use.
- Eating style and listed allergies filter cards, including saved cards. Other exclusions use literal substring matching. Goals, cuisines, flavours and saved cuisines influence order.
- Barcode scans send the number to [Open Food Facts](https://world.openfoodfacts.org/data) under ODbL. Product ingredients, traces and tags can be missing, outdated or in another language. Matches are advisory. This app cannot establish allergy safety.
- Restaurant QR codes preview HTTPS destinations. External menus open separately and are not parsed or filtered. Manual entry supports the same links and product numbers.
- The mobile tab gesture adapts heldTabPosition, tabPullDistance and stripHeightLoss from [bottompanel](https://github.com/kersten-ak/bottompanel/blob/5b01740ce02bf170f9b3fea5c111d488c2d8b351/app/src/main/java/com/klabs/bottompanel/MainActivity.kt).
- ZXing, Lucide, DM Sans and Bricolage Grotesque license files are in web/vendor/.

## Unsplash photo sources

0.jpg https://images.unsplash.com/photo-1546069901-ba9599a7e63c
1.jpg https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2
2.jpg https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea
3.jpg https://images.unsplash.com/photo-1525351484163-7529414344d8
4.jpg https://images.unsplash.com/photo-1505253758473-96b7015fcd40
5.jpg https://images.unsplash.com/photo-1512621776951-a57141f2eefd
6.jpg https://images.unsplash.com/photo-1512058564366-18510be2db19
7.jpg https://images.unsplash.com/photo-1484723091739-30a097e8f929
8.jpg https://images.unsplash.com/photo-1532550907401-a500c9a57435
9.jpg https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38
10.jpg https://images.unsplash.com/photo-1547592180-85f173990554
11.jpg https://images.unsplash.com/photo-1494390248081-4e521a5940db



## Protein swaps

In session-only mode, Discover opens directly. The meal field ranks a small local list of additions by keyword pairings and protein within the chosen extra budget and diet. It does not analyze the original meal. The form filters the additions only. Profile exclusions also apply. Verify serving estimates, local prices and allergens with a qualified professional before a public pilot.

Free includes suggestions, saving, tried markers and scanning. Health Buddy Plus adds serving counts, a combined shopping list, cost estimates and nutrient sorting. Swap data is kept in memory.

The window emits sprout:event with detail.event and detail.source (utm_source). Events include meal_submitted, first_recommendation (once per page load), swap_saved and swap_tried. No analytics endpoint is configured. These events cannot count unique people or measure next-day returns by themselves.
