# Platform lens

The device matrix a reviewer has to hold in their head. Every claim was checked against the
repo; numbers move, so read the named file rather than trusting the value quoted here.

## Derivable — confirm in the file before relying on it

- `android/build.gradle`: `minSdkVersion` and `targetSdkVersion` (24 and 36 at the verified
  commit). API 24 rules out anything that needs a newer platform API without a guard.
- `android/gradle.properties`: `hermesEnabled` and `newArchEnabled` (both `true`). iOS matches
  via `RCTNewArchEnabled` in `ios/iNaturalistReactNative/Info.plist`. Fabric is live, so
  anything assuming the old renderer — `UIManager` calls, a recycled list whose data can
  shrink — is a real risk.
- `ios/Podfile`: the deployment floor is `min_ios_version_supported` — React Native's default
  for the pinned version, not a number the repo states. Resolve it from the RN version.
- `ios/*.xcodeproj/project.pbxproj`: the app target is `TARGETED_DEVICE_FAMILY = 1` — iPhone
  only. Only the share extension builds for iPad.

## What the files cannot tell you

- **Low-RAM Android is the modal device**, often out of signal in the field. Memory and
  battery cost are user-facing, not theoretical.
- **Offline-first is a requirement, not a nicety.** A feature that only works online is
  broken. Writes land in Realm first and upload later; `useNetInfo` and
  `src/navigation/OfflineNavigationGuard.tsx` are how the app already reasons about this.
- **Camera hardware varies and the iOS simulator has none.** `useCameraDevice` can return
  undefined and `hasFlash`/`isMultiCam` are optional; `src/components/Camera/` guards all
  three. Anything camera-shaped needs a physical device or an Android emulator.
- **Android maps need Google Play Services.** The manifest declares
  `com.google.android.geo.API_KEY`; a Play-less emulator image renders no map.
- **RTL locales ship.** `android:supportsRtl="true"`, components branch on `I18nManager.isRTL`,
  and the Developer screen has a `forceRTL` toggle. Hardcoded left/right, not start/end, is a bug.
- **Large font scales are common.** `useFontScale` flags scale > 1.3 and components cap with
  `maxFontSizeMultiplier`; fixed-height text containers break at that setting.
- **Photo-picker permissions differ by OS version.** Android 13+ granular media is handled
  (`READ_MEDIA_IMAGES`); `READ_MEDIA_VISUAL_USER_SELECTED` is not, so Android 14 partial
  selection is unhandled. `PermissionGateContainer` treats iOS `RESULTS.LIMITED` as usable.
- **Tablet layouts exist but are not a target.** `DeviceInfo.isTablet` branches live in
  `ObsDetails`, `CameraWithDevice`, `useGridLayout` and `Camera/TabletButtons.tsx`. Do not add
  new tablet-only layouts, and do not delete the existing branches as dead code.

---

*Verified against 909ec2089.*
