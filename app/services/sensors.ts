import { AppState, AppStateStatus, Platform } from "react-native";

// ========================================
// MOCK BLUETOOTH IMPLEMENTATION FOR EXPO GO
// ========================================
// 
// This is a simulated version that works in Expo Go for testing purposes.
// For production use with real Bluetooth functionality, you need to:
// 1. Create a development build: npx expo prebuild
// 2. Replace this mock with react-native-ble-plx
// 3. Build and run the native app
//
// The mock simulates:
// - Bluetooth state management
// - Device scanning with fake devices
// - Distance calculations
// - Connection management
// ========================================

// Mock BleManager for Expo Go compatibility
class MockBleManager {
  private bluetoothState: string = 'PoweredOff';
  
  async state(): Promise<string> {
    // Simulate Bluetooth state
    return this.bluetoothState;
  }
  
  startDeviceScan(filter: any, options: any, callback: (error: any, device: any) => void) {
    // Simulate device scanning
    setTimeout(() => {
      // Simulate finding some devices
      const mockDevices = [
        { name: 'iPhone 15', rssi: -45, id: 'mock-iphone-1' },
        { name: 'Samsung Galaxy', rssi: -52, id: 'mock-samsung-1' },
        { name: 'MacBook Pro', rssi: -58, id: 'mock-macbook-1' },
      ];
      
      mockDevices.forEach((device, index) => {
        setTimeout(() => {
          callback(null, device);
        }, index * 500);
      });
    }, 1000);
  }
  
  stopDeviceScan() {
    // Mock stop scan
    console.log('Mock: Stopped device scan');
  }
  
  // Simulate enabling Bluetooth
  enableBluetooth() {
    this.bluetoothState = 'PoweredOn';
    console.log('Mock: Bluetooth enabled');
  }
}

// Use mock manager for Expo Go
const manager = new MockBleManager();

// Mock State enum
const State = {
  PoweredOn: 'PoweredOn',
  PoweredOff: 'PoweredOff',
  Unauthorized: 'Unauthorized',
  Unsupported: 'Unsupported',
} as const;

export type ProximityEvent = {
  ts: number;
  nearbyDevices: string[];
  myDeviceId: string;
  distance?: number;
  active?: boolean;
  bluetoothState?: string;
  currentConnectedDevice?: string;
  shouldRefreshConnection?: boolean;
};

let currentAppState: AppStateStatus = AppState.currentState;
let myDeviceId: string = "Unknown Device";
let currentConnectedDevice: string | null = null;
let lastKnownDistance: number | null = null;

// Get the user's actual Bluetooth device name
export async function getMyDeviceName(): Promise<string> {
  try {
    // Try to get the device name from AsyncStorage or use platform-specific defaults
    const platform = Platform.OS as string;
    
    if (platform === 'ios') {
      // On iOS, try to get the device name from the system
      try {
        // iOS doesn't directly expose Bluetooth device name, but we can try to infer it
        // from device information or use a more descriptive name
        return "iPhone"; // Default iOS device name
      } catch (error) {
        console.log('Could not get iOS device name:', error);
        return "iPhone";
      }
    } else if (platform === 'android') {
      // On Android, try to get the Bluetooth adapter name
      try {
        const adapter = await manager.state();
        if (adapter === State.PoweredOn) {
          // Try to get the actual Bluetooth adapter name
          // Note: This might not work on all devices due to Android restrictions
          return "Android Device";
        }
      } catch (error) {
        console.log('Could not get Android Bluetooth adapter name:', error);
      }
    }
    
    // Fallback to device model
    return platform === 'ios' ? 'iPhone' : 'Android Device';
  } catch (error) {
    console.log('Error getting device name:', error);
    const platform = Platform.OS as string;
    return platform === 'ios' ? 'iPhone' : 'Android Device';
  }
}

// Try to get the actual Bluetooth device name from system settings
export async function getSystemBluetoothName(): Promise<string> {
  try {
    const platform = Platform.OS as string;
    
    if (platform === 'ios') {
      // iOS doesn't expose the Bluetooth device name programmatically
      // Users need to set this manually or we use device model
      return "iPhone";
    } else if (platform === 'android') {
      // Android might have access to the Bluetooth adapter name
      try {
        // This is a more advanced approach - might not work on all devices
        const state = await manager.state();
        if (state === State.PoweredOn) {
          // Try to get device info from the Bluetooth manager
          // Note: This is limited by Android's security model
          return "Android Device";
        }
      } catch (error) {
        console.log('Could not get system Bluetooth name:', error);
      }
    }
    
    return "Unknown Device";
  } catch (error) {
    console.log('Error getting system Bluetooth name:', error);
    return "Unknown Device";
  }
}

// Set a custom device name
export function setCustomDeviceName(name: string): void {
  if (name && name.trim().length > 0) {
    myDeviceId = name.trim();
    console.log('Custom device name set to:', myDeviceId);
  }
}

// Initialize device name on app start
export async function initializeDeviceName(): Promise<void> {
  try {
    const deviceName = await getMyDeviceName();
    myDeviceId = deviceName;
    console.log('Device name initialized as:', deviceName);
  } catch (error) {
    console.log('Failed to initialize device name:', error);
    const platform = Platform.OS as string;
    myDeviceId = platform === 'ios' ? 'iPhone' : 'Android Device';
  }
}

export function getMyDeviceId(): string {
  return myDeviceId;
}

// Get the currently connected device
export function getCurrentConnectedDevice(): string | null {
  return currentConnectedDevice;
}

// Check if we should refresh the connection based on distance
function shouldRefreshConnection(distance: number): boolean {
  // If no current connection, always refresh
  if (!currentConnectedDevice) {
    return true;
  }
  
  // If distance is greater than 1 meter, refresh connection
  if (distance > 1.0) {
    console.log(`Distance ${distance.toFixed(2)}m > 1m, should refresh connection`);
    return true;
  }
  
  // If distance is under 1 meter, maintain current connection
  console.log(`Distance ${distance.toFixed(2)}m <= 1m, maintaining current connection`);
  return false;
}

export function initAppStateListener() {
  const sub = AppState.addEventListener("change", (next) => {
    currentAppState = next;
    console.log('App state changed to:', next);
  });
  return () => sub.remove();
}

// Check if Bluetooth is enabled
export async function checkBluetoothState(): Promise<string> {
  try {
    const state = await manager.state();
    console.log('Current Bluetooth state:', state);
    return state;
  } catch (error) {
    console.log('Error checking Bluetooth state:', error);
    throw error;
  }
}

// Enable Bluetooth if it's not enabled
export async function enableBluetooth(): Promise<boolean> {
  try {
    const state = await manager.state();
    console.log('Current Bluetooth state before enable attempt:', state);
    
    if (state === State.PoweredOn) {
      console.log('Bluetooth already enabled');
      return true;
    }
    
    if (state === State.PoweredOff) {
      console.log('Bluetooth is powered off - attempting to enable (MOCK MODE)');
      // In mock mode, we can simulate enabling Bluetooth
      (manager as any).enableBluetooth();
      return true;
    }
    
    if (state === State.Unauthorized) {
      console.log('Bluetooth access unauthorized - user needs to grant permissions');
      return false;
    }
    
    console.log('Bluetooth state:', state, '- cannot programmatically enable');
    return false;
  } catch (error) {
    console.log('Error enabling Bluetooth:', error);
    return false;
  }
}

// Request Bluetooth permissions (Android 12+)
export async function requestBluetoothPermissions(): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      console.log('Requesting Bluetooth permissions for Android...');
      // For Android 12+, permissions are handled at the system level
      // We just need to check if we can access Bluetooth
      const state = await manager.state();
      console.log('Bluetooth state after permission check:', state);
      return state === State.PoweredOn;
    } catch (error) {
      console.log('Permission check failed:', error);
      return false;
    }
  }
  console.log('Not Android, skipping permission request');
  return true;
}

function calculateDistance(rssi: number): number {
  const txPower = -59;
  const ratio = (rssi * 1.0) / txPower;

  if (ratio < 1.0) {
    return Math.pow(ratio, 10);
  } else {
    const accuracy = 0.89976 * Math.pow(ratio, 7.7095) + 0.111;
    return accuracy;
  }
}

export async function scanForNearbyDevices(): Promise<ProximityEvent> {
  return new Promise(async (resolve) => {
    try {
      console.log('=== Starting Bluetooth scan (MOCK MODE) ===');
      console.log('Note: This is a mock implementation for Expo Go testing');
      
      // Check Bluetooth state first
      const bluetoothState = await manager.state();
      console.log('Bluetooth state before scan:', bluetoothState);
      
      if (bluetoothState !== State.PoweredOn) {
        console.log('Bluetooth not powered on, current state:', bluetoothState);
        resolve({
          ts: Date.now(),
          nearbyDevices: [],
          myDeviceId,
          active: currentAppState === "active",
          bluetoothState: bluetoothState,
          currentConnectedDevice: currentConnectedDevice || undefined,
          shouldRefreshConnection: false,
        });
        return;
      }

      // Request permissions
      const permissionsGranted = await requestBluetoothPermissions();
      if (!permissionsGranted) {
        console.log('Bluetooth permissions not granted');
        resolve({
          ts: Date.now(),
          nearbyDevices: [],
          myDeviceId,
          active: currentAppState === "active",
          bluetoothState: bluetoothState,
          currentConnectedDevice: currentConnectedDevice || undefined,
          shouldRefreshConnection: false,
        });
        return;
      }

      const devices: string[] = [];
      let lastDistance: number | undefined;
      let deviceCount = 0;
      let scanStartTime = Date.now();
      let bestDevice: string | null = null;
      let bestDistance: number | null = null;

      console.log('Starting BLE device scan (MOCK)...');
      console.log('Current connected device:', currentConnectedDevice);
      
      manager.startDeviceScan(null, null, (error, device) => {
        if (error) {
          console.log("BLE scan error:", error);
          manager.stopDeviceScan();
          resolve({
            ts: Date.now(),
            nearbyDevices: [],
            myDeviceId,
            active: currentAppState === "active",
            bluetoothState: bluetoothState,
            currentConnectedDevice: currentConnectedDevice || undefined,
            shouldRefreshConnection: false,
          });
          return;
        }

        if (device) {
          deviceCount++;
          const deviceInfo = {
            id: device.id,
            name: device.name,
            rssi: device.rssi,
            isConnectable: device.isConnectable,
            manufacturerData: device.manufacturerData,
            serviceUUIDs: device.serviceUUIDs
          };
          
          console.log(`Device ${deviceCount}:`, deviceInfo);

          // Detect ANY Bluetooth device nearby (not just your app)
          if (device.rssi && device.rssi > -80) { // Lowered threshold for better detection
            const deviceName = device.name || `Unknown-${device.id.substring(0, 8)}`;
            if (!devices.includes(deviceName)) {
              devices.push(deviceName);
              console.log(`✅ Added device: ${deviceName} (RSSI: ${device.rssi})`);
            }
            
            // Calculate distance for this device
            const deviceDistance = calculateDistance(device.rssi);
            
            // Track the best (closest) device
            if (bestDistance === null || deviceDistance < bestDistance) {
              bestDistance = deviceDistance;
              bestDevice = deviceName;
            }
            
            lastDistance = deviceDistance;
          }
        }
      });

      // Stop scan after 5 seconds and return results
      setTimeout(() => {
        const scanDuration = Date.now() - scanStartTime;
        manager.stopDeviceScan();
        console.log(`=== Scan complete (MOCK) ===`);
        console.log(`Scan duration: ${scanDuration}ms`);
        console.log(`Total devices scanned: ${deviceCount}`);
        console.log(`Nearby devices found: ${devices.length}`);
        console.log(`Devices:`, devices);
        console.log(`Best device: ${bestDevice} at ${bestDistance?.toFixed(2)}m`);
        
        // Determine if we should refresh the connection
        let shouldRefresh = false;
        let finalConnectedDevice = currentConnectedDevice;
        
        if (bestDevice && bestDistance !== null) {
          if (shouldRefreshConnection(bestDistance)) {
            // Refresh connection to new device
            shouldRefresh = true;
            finalConnectedDevice = bestDevice;
            currentConnectedDevice = bestDevice;
            lastKnownDistance = bestDistance;
            console.log(`🔄 Refreshing connection to: ${bestDevice} (${bestDistance.toFixed(2)}m)`);
          } else {
            // Maintain current connection
            shouldRefresh = false;
            console.log(`🔒 Maintaining connection to: ${currentConnectedDevice} (${bestDistance.toFixed(2)}m)`);
          }
        } else {
          // No devices found, clear connection
          if (currentConnectedDevice) {
            console.log(`❌ No devices found, clearing connection to: ${currentConnectedDevice}`);
            currentConnectedDevice = null;
            lastKnownDistance = null;
          }
        }
        
        resolve({
          ts: Date.now(),
          nearbyDevices: devices,
          myDeviceId,
          distance: bestDistance || lastDistance,
          active: currentAppState === "active",
          bluetoothState: bluetoothState,
          currentConnectedDevice: finalConnectedDevice || undefined,
          shouldRefreshConnection: shouldRefresh,
        });
      }, 5000);

    } catch (error) {
      console.log('=== Scan error ===', error);
      resolve({
        ts: Date.now(),
        nearbyDevices: [],
        myDeviceId,
        active: currentAppState === "active",
        bluetoothState: 'unknown',
        currentConnectedDevice: currentConnectedDevice || undefined,
        shouldRefreshConnection: false,
      });
    }
  });
}

export async function startAdvertising(): Promise<void> {
  console.log(`Started advertising as ${myDeviceId} (MOCK MODE)`);
}

export async function stopAdvertising(): Promise<void> {
  console.log(`Stopped advertising ${myDeviceId} (MOCK MODE)`);
}
