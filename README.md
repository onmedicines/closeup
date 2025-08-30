# CloseUp - Bluetooth Proximity Detection App

A React Native/Expo app that uses Bluetooth Low Energy (BLE) to detect nearby devices and calculate proximity.

## Features

- 🔍 Automatic Bluetooth scanning every 5 seconds
- 📱 Detection of nearby Bluetooth devices
- 📏 Distance calculation based on signal strength (RSSI)
- 🔄 Manual scan button for testing
- 📊 Real-time Bluetooth state monitoring
- 🚨 Permission handling for Android and iOS

## Setup

### Prerequisites

- Node.js 18+ 
- Expo CLI
- iOS Simulator or Android Emulator (or physical device)
- Bluetooth enabled device

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npx expo start
   ```

4. Run on your device/simulator:
   - Press `i` for iOS
   - Press `a` for Android
   - Scan QR code with Expo Go app

## Bluetooth Requirements

### iOS
- Bluetooth must be enabled in device settings
- Location permissions may be required
- App will request Bluetooth permissions on first use

### Android
- Bluetooth must be enabled in device settings
- Location permissions are required for Bluetooth scanning
- Android 12+ requires explicit Bluetooth permissions

## Troubleshooting

### App not detecting devices?

1. **Check Bluetooth State**: Ensure Bluetooth is enabled on your device
2. **Grant Permissions**: Allow Bluetooth and location permissions when prompted
3. **Check Console**: Look for detailed logs in the Metro console
4. **Manual Scan**: Use the "Manual Scan" button to test scanning
5. **Device Proximity**: Make sure other Bluetooth devices are nearby and discoverable

### Common Issues

- **"Bluetooth Unauthorized"**: Grant Bluetooth permissions in device settings
- **"No devices found"**: 
  - Ensure other devices have Bluetooth enabled
  - Check if devices are in discoverable mode
  - Try moving closer to other devices
- **Scan errors**: Check console logs for specific error messages

### Debug Information

The app provides real-time debugging information:
- Bluetooth state (On/Off/Unauthorized)
- Permission status
- Scan count and timing
- Detailed console logs for each scan

## How It Works

1. **Initialization**: App checks Bluetooth state and permissions
2. **Scanning**: Uses `react-native-ble-plx` to scan for nearby BLE devices
3. **Detection**: Identifies devices with strong signal strength (RSSI > -80)
4. **Distance Calculation**: Estimates proximity using RSSI-based algorithms
5. **Continuous Monitoring**: Automatically rescans every 5 seconds

## Technical Details

- **BLE Manager**: `react-native-ble-plx` for cross-platform Bluetooth support
- **Scan Parameters**: 5-second scan duration, no filters
- **Signal Threshold**: -80 dBm RSSI for device detection
- **Distance Algorithm**: RSSI-based proximity estimation

## Development

### Key Files

- `app/services/sensors.ts` - Bluetooth scanning logic
- `app/(tabs)/index.tsx` - Main UI and scanning controls
- `app.json` - App configuration and permissions

### Adding Features

- Modify `scanForNearbyDevices()` in sensors.ts for different scanning behavior
- Update UI components in index.tsx for new features
- Add new permissions in app.json if needed

## License

MIT License
