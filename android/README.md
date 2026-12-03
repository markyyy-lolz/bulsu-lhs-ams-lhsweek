# LSC Attendance for Android — v1.0.0

This is the Android companion to the existing independent LSC attendance prototype. It hosts the current HTTPS website in Android WebView; attendance, role authorization, OTP, selfie checks, camera issue limits, and time windows remain controlled by the existing Supabase backend. It is not a separate database or a native rewrite.

## Build

- Android Studio with JDK 17 and Android SDK 35, or Gradle 8.9 with those dependencies.
- Open the `android/` directory as an Android Studio project and sync Gradle.
- Run `gradle :app:assembleDebug` from this directory.
- Debug APK: `app/build/outputs/apk/debug/app-debug.apk`.
- GitHub Actions builds the debug APK and uploads it as an artifact named `lsc-attendance-debug`.

The debug APK is for supervised testing only. Use a privately managed signing key and generate a release build for actual distribution; never commit signing credentials. Android 8.0 or later is supported by the manifest; keep Android System WebView updated.

## Use

1. Open the app and sign in using the existing six-digit email OTP or backup password.
2. Complete the Class Mayor check-in and allow camera access.
3. Choose camera scanning or manual student ID entry. Use the website's normal Time OUT action before leaving.
4. The native Menu provides terminal, dashboard, reload, camera permissions and an external-browser fallback.

The camera request is restricted to the project's HTTPS origin; the app never requests microphone permission. It contains no service-role key or roster. The web UI uses existing backend permissions. Website updates appear without rebuilding the APK when connectivity is available. Offline behavior depends on the website's previously cached assets and current WebView.

Email verification links opened in a separate browser do not transfer authentication into the app automatically; use the six-digit OTP or backup password. Some PDF/CSV downloads and file uploads may require the browser. Browser sessions are separate. App closing is not a Time OUT.

## Test before distribution

- Login with an authorized test account and confirm role access.
- Test camera permission allow/deny, selfie and three-attempt fallback, rear camera scan, camera restart, manual entry, USB scanner, rotation, and background/foreground on real Android devices.
- Verify duplicate protection, Time IN, permitted Time OUT and maintenance behavior against a controlled test account/roster.
- Confirm cached offline scanning and sync after reconnecting; do not assume full offline functionality.
- Verify that reports, password reset, and email verification behave as intended.
- Obtain school approval before deploying to students. Protect attendance data and restrict APK distribution.

No database changes are required for this wrapper.
