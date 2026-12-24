# CartSphere Mobile (React Native + Expo)

Native Android & iOS client connected to the exact same **CartSphere Spring Boot API Gateway** (`:8080`).

## Features
- Deep obsidian / slate-blue / electric-gold theme matching the CartSphere design reference.
- Secure JWT storage via **Expo SecureStore** (Android Keystore / iOS Keychain).
- Live catalog search, category chips, pull-to-refresh, and product details.
- Persistent shopping cart (**AsyncStorage**) and badge counter.
- Full checkout, simulated payment (`UPI`, `CARD`, `NET_BANKING`, `COD` + success/decline toggle), live order history, and cancel/restock.

## Run on Your Phone (Fastest — Expo Go)
1. Install **Expo Go** on your Android or iOS phone.
2. Create `mobile/.env` from `.env.example` and set your PC's Wi-Fi IP (same Wi-Fi network as your phone):
   ```env
   EXPO_PUBLIC_API_BASE_URL=http://<YOUR-PC-LAN-IP>:8080
   ```
   *(Use `http://10.0.2.2:8080` for the Android Emulator.)*
3. Start Metro:
   ```powershell
   cd C:\Users\godik\.gemini\antigravity\scratch\online-shopping-application\mobile
   npx expo start
   ```
4. Scan the QR code with Expo Go.

## Build a Real Android APK (Cloud — No Android Studio Needed)
```powershell
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```
`eas.json` is preconfigured so `--profile preview` produces a direct installable **`.apk`** file.
