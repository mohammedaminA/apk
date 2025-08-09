# P2P Binance PnL (Capacitor + React)

## Quick Start
```bash
npm install
npm run build
npx cap add android
npx cap copy android
npx cap open android
```
Then build the APK from Android Studio (Build > Build Bundle(s)/APK(s) > Build APK(s)).

## Daily Workflow
- Enter end-of-day USDT balance, ETB balance, ETB/USDT rate, and optional net cashflow (USDT).
- The app computes portfolio value in USDT, daily PnL, and aggregates (7D, 30D, MTD, YTD, All).
- Data is stored locally on device (localStorage).

## Tests
```bash
npm test
```

## One-click CI build (GitHub Actions)
1. Create a new GitHub repo and push this project.
2. Go to the **Actions** tab, enable workflows if prompted.
3. Run the **Android APK (Capacitor)** workflow (or push to `main`).
4. Download `app-debug.apk` from the workflow artifacts.

To produce a signed release APK:
- In Android Studio: Build > Generate Signed Bundle/APK, create/upload a keystore.
- Or add signing configs to `android/app/build.gradle` and modify the workflow.
