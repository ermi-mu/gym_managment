# SciTech Valley Mobile: Complete Developer Setup Guide

This guide outlines the exact setup and workflow for engineering the mobile app. The mobile stack is built on **React Native (Expo SDK 57)** with **NativeWind v4 (Tailwind CSS)** and **@expo/vector-icons**.

---

## 🛠 Prerequisites (All Developers)

1. **Node.js**: Installed LTS version (`v18` or `v20+`).
2. **Git**: Clone down the repo and checkout the development branch:
   ```bash
   git pull origin main
   cd mygym/mobile
   npm install
   ```
   *(Note: Running `npm install` will automatically execute `npm run postinstall` to patch the NativeWind Metro transformer).*

---

## 📱 Option A: Physical Device Setup (Expo Go)

Best for quick development without installing heavy desktop emulators.

### 1. Requirements
* **iOS**: Download **Expo Go** from the Apple App Store.
* **Android**: Download **Expo Go** from the Google Play Store.
* **Network Constraint**: Your computer and your phone **must be connected to the exact same Wi-Fi network**.

### 2. Environment Setup (`.env`)
Create a file named `.env` inside `mygym/mobile/`:
* **Windows**: Run `ipconfig` in Command Prompt to find your IPv4 address (e.g. `192.168.1.50`).
* **macOS / Linux**: Run `ipconfig getifaddr en0` or `ifconfig` to find your IP.

Add your IP to `.env`:
```env
EXPO_PUBLIC_API_URL=http://YOUR_LOCAL_IP:5000/api
```

### 3. Launching
```bash
cd mygym/mobile
npx expo start -c
```
1. A QR code will display in your terminal.
2. Open Expo Go on your phone and scan the QR code.
3. The app will bundle and stream directly to your device with fast hot-reloading!

---

## 🤖 Option B: Android Studio & Emulator Setup

Recommended for developers who prefer testing on an Android Virtual Device (AVD).

### 1. Android Studio Setup
1. Download and install **[Android Studio](https://developer.android.com/studio)**.
2. Open Android Studio → **SDK Manager** (Settings / Preferences → Languages & Frameworks → Android SDK):
   * Install **Android SDK Platform-Tools** and an SDK version (e.g. **Android 14 / API 34** or **Android 13 / API 33**).
3. Set Environment Variables:
   * **Windows**:
     - `ANDROID_HOME` = `C:\Users\<YourUsername>\AppData\Local\Android\Sdk`
     - Add `C:\Users\<YourUsername>\AppData\Local\Android\Sdk\platform-tools` to system `PATH`.
   * **macOS / Linux** (in `~/.zshrc` or `~/.bashrc`):
     ```bash
     export ANDROID_HOME=$HOME/Library/Android/sdk
     export PATH=$PATH:$ANDROID_HOME/emulator
     export PATH=$PATH:$ANDROID_HOME/platform-tools
     ```

### 2. Create an Android Virtual Device (AVD)
1. Open Android Studio → **Virtual Device Manager** (AVD Manager).
2. Click **Create Device** (e.g., select **Pixel 7** or **Pixel 8** with **Google Play System Image**).
3. Finish creation and click the **Play ▶️** button to boot your emulator.

### 3. Environment Setup (`.env`)
When using the Android Studio Emulator, Android routes `localhost` to `10.0.2.2`:
```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api
```

### 4. Launching on Android Emulator
Make sure your emulator is open, then run:
```bash
cd mygym/mobile
npx expo start -c
```
Press **`a`** in the Expo terminal (or run `npm run android`) to launch the app on the emulator.

---

## 🍏 Option C: macOS iOS Simulator Setup (Mac Users)

1. Install **Xcode** from the Mac App Store.
2. Open Xcode → Settings → Locations → Ensure **Command Line Tools** are selected.
3. Open simulator: `open -a Simulator`.
4. Launch app:
   ```bash
   cd mygym/mobile
   npx expo start -c
   ```
   Press **`i`** in the terminal (or run `npm run ios`).

---

## 🎨 Daily Development Workflow & Commands

| Command | Action |
| :--- | :--- |
| `npx expo start -c` | Start Expo bundler with **cleared Metro cache** (recommended after pulling new styles) |
| `npm run android` | Launch on connected Android device / emulator |
| `npm run ios` | Launch on iOS Simulator |
| `npx tsc --noEmit` | Run TypeScript typechecking |

---

## ❓ Troubleshooting & FAQs

### 1. Metro Transformer / Unstyled Screen Error
If screen looks plain white or shows transformer error:
* Stop server (`Ctrl + C`) and restart with cleared cache: `npx expo start -c`.
* Ensure `npm run postinstall` ran to apply the `react-native-css-interop` transformer patch.

### 2. Backend Cannot Connect (`Network Error`)
* Make sure your Node/Express backend server is running on port `5000`.
* Double-check your IP address in `mygym/mobile/.env`.
* If using a physical phone, verify both PC and phone are on the **same Wi-Fi network**.