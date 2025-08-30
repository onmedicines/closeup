import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Linking, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { checkBluetoothState, enableBluetooth, getMyDeviceId, getSystemBluetoothName, initializeDeviceName, requestBluetoothPermissions, scanForNearbyDevices, setCustomDeviceName } from "../services/sensors";

export default function HomeScreen() {
  const [nearbyDevice, setNearbyDevice] = useState<string | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanCount, setScanCount] = useState(0);
  const [bluetoothState, setBluetoothState] = useState<string>("Unknown");
  const [permissionsGranted, setPermissionsGranted] = useState<boolean>(false);
  const [lastScanTime, setLastScanTime] = useState<string>("Never");
  const [myDeviceName, setMyDeviceName] = useState<string>("Unknown Device");
  const [customNameInput, setCustomNameInput] = useState<string>("");
  const [showNameInput, setShowNameInput] = useState<boolean>(false);
  const [systemBluetoothName, setSystemBluetoothName] = useState<string>("");
  const [currentConnectedDevice, setCurrentConnectedDevice] = useState<string | null>(null);
  const [shouldRefreshConnection, setShouldRefreshConnection] = useState<boolean>(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Check Bluetooth state and permissions on mount
  useEffect(() => {
    checkBluetoothAndPermissions();
    initializeDeviceName();
    getSystemBluetoothNameInfo();
  }, []);

  const getSystemBluetoothNameInfo = async () => {
    try {
      const systemName = await getSystemBluetoothName();
      setSystemBluetoothName(systemName);
    } catch (error) {
      console.log('Error getting system Bluetooth name:', error);
    }
  };

  // Update device name display when it changes
  useEffect(() => {
    const updateDeviceName = () => {
      const currentName = getMyDeviceId();
      setMyDeviceName(currentName);
    };
    
    // Update immediately
    updateDeviceName();
    
    // Update every few seconds to catch changes
    const interval = setInterval(updateDeviceName, 2000);
    return () => clearInterval(interval);
  }, []);

  const checkBluetoothAndPermissions = async () => {
    try {
      const state = await checkBluetoothState();
      setBluetoothState(state);
      
      if (state === 'PoweredOn') {
        const granted = await requestBluetoothPermissions();
        setPermissionsGranted(granted);
        
        if (!granted && Platform.OS === 'android') {
          Alert.alert(
            'Bluetooth Permissions Required',
            'This app needs Bluetooth permissions to detect nearby devices. Please grant the required permissions in your device settings.',
            [{ text: 'OK' }]
          );
        }
      }
    } catch (error) {
      console.log('Error checking Bluetooth state:', error);
    }
  };

  const handleEnableBluetooth = async () => {
    try {
      const enabled = await enableBluetooth();
      if (enabled) {
        await checkBluetoothAndPermissions();
      } else {
        Alert.alert(
          'Enable Bluetooth',
          'Please enable Bluetooth in your device settings to use this app.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => {
              if (Platform.OS === 'ios') {
                Linking.openURL('App-Prefs:Bluetooth');
              } else {
                Linking.openSettings();
              }
            }}
          ]
        );
      }
    } catch (error) {
      console.log('Error enabling Bluetooth:', error);
    }
  };

  const handleSetCustomName = () => {
    if (customNameInput.trim().length > 0) {
      setCustomDeviceName(customNameInput.trim());
      setMyDeviceName(customNameInput.trim());
      setCustomNameInput("");
      setShowNameInput(false);
      Alert.alert('Success', 'Device name updated! This name will be used when other devices scan for you.');
    }
  };

  const showNameHelp = () => {
    Alert.alert(
      'Device Name Help',
      'This is the name that will appear when other devices scan for Bluetooth devices nearby. You can customize it to make it easier for others to identify your device.',
      [
        { text: 'Got it!' }
      ]
    );
  };

  const performScan = useCallback(async () => {
    try {
      console.log("Performing scan...");
      setIsScanning(true);
      const result = await scanForNearbyDevices();
      setIsScanning(false);

      // Update scan count and time for debugging
      setScanCount((prev) => prev + 1);
      setLastScanTime(new Date().toLocaleTimeString());

      if (result.bluetoothState) {
        setBluetoothState(result.bluetoothState);
      }

      // Update connection status
      if (result.currentConnectedDevice) {
        setCurrentConnectedDevice(result.currentConnectedDevice);
      }
      if (result.shouldRefreshConnection !== undefined) {
        setShouldRefreshConnection(result.shouldRefreshConnection);
      }

      if (result.nearbyDevices.length > 0) {
        console.log("Found devices:", result.nearbyDevices);
        setNearbyDevice(result.nearbyDevices[0]);
        setDistance(result.distance || null);
      } else {
        console.log("No devices found");
        setNearbyDevice(null);
        setDistance(null);
      }
    } catch (error) {
      console.log("Scan error:", error);
      setIsScanning(false);
    }
  }, []);

  const startScanning = useCallback(() => {
    if (timer.current) return;

    console.log("Starting scan timer");
    setIsScanning(true);

    // Perform first scan immediately
    performScan();

    // Then repeat every 5 seconds
    timer.current = setInterval(performScan, 5000);
  }, [performScan]);

  const stopScanning = useCallback(() => {
    console.log("Stopping scan timer");
    if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
    setIsScanning(false);
  }, []);

  const handleManualScan = () => {
    if (bluetoothState === 'PoweredOn' && permissionsGranted) {
      performScan();
    } else {
      Alert.alert(
        'Cannot Scan',
        'Please enable Bluetooth and grant permissions first.',
        [{ text: 'OK' }]
      );
    }
  };

  useEffect(() => {
    if (bluetoothState === 'PoweredOn' && permissionsGranted) {
      startScanning();
    }
    return stopScanning;
  }, [startScanning, stopScanning, bluetoothState, permissionsGranted]);

  const getStatusText = () => {
    if (bluetoothState !== 'PoweredOn') {
      return `Bluetooth is ${bluetoothState}\n\nPlease enable Bluetooth in your device settings`;
    }
    
    if (!permissionsGranted) {
      return `Bluetooth permissions not granted\n\nPlease grant permissions in device settings`;
    }

    if (currentConnectedDevice && distance) {
      const connectionStatus = shouldRefreshConnection ? "🔄 Refreshing connection" : "🔒 Connected";
      return `${connectionStatus}\n\n📱 ${currentConnectedDevice}\n\n📏 Distance: ${distance.toFixed(1)}m\n\nScans: ${scanCount}`;
    } else if (currentConnectedDevice) {
      const connectionStatus = shouldRefreshConnection ? "🔄 Refreshing connection" : "🔒 Connected";
      return `${connectionStatus}\n\n📱 ${currentConnectedDevice}\n\n📏 Distance: Unknown\n\nScans: ${scanCount}`;
    } else if (nearbyDevice && distance) {
      return `Someone nearby!\n\n📱 ${nearbyDevice}\n\n📏 Distance: ${distance.toFixed(1)}m\n\nScans: ${scanCount}`;
    } else if (nearbyDevice) {
      return `Someone nearby!\n\n📱 ${nearbyDevice}\n\n📏 Distance: Unknown\n\nScans: ${scanCount}`;
    } else {
      return `No one nearby\n\n🔍 ${isScanning ? "Scanning..." : "Stopped"}\n\nScans: ${scanCount}`;
    }
  };

  const getStatusColor = () => {
    if (bluetoothState !== 'PoweredOn') return "#FF9800";
    if (!permissionsGranted) return "#FF5722";
    if (currentConnectedDevice) return "#4CAF50";
    return nearbyDevice ? "#4CAF50" : "#FF6B6B";
  };

  const getBluetoothStatusText = () => {
    switch (bluetoothState) {
      case 'PoweredOn':
        return '✅ Bluetooth On';
      case 'PoweredOff':
        return '❌ Bluetooth Off';
      case 'Unauthorized':
        return '🚫 Bluetooth Unauthorized';
      case 'Unsupported':
        return '❌ Bluetooth Unsupported';
      default:
        return `❓ Bluetooth: ${bluetoothState}`;
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.deviceName, { color: '#2196F3' }]}>
        📱 My Device: {myDeviceName}
      </Text>
      
      {systemBluetoothName && systemBluetoothName !== myDeviceName && (
        <Text style={styles.systemNameInfo}>
          System name: {systemBluetoothName}
        </Text>
      )}

      {currentConnectedDevice && (
        <View style={styles.connectionStatus}>
          <Text style={[styles.connectionText, { color: shouldRefreshConnection ? '#FF9800' : '#4CAF50' }]}>
            {shouldRefreshConnection ? '🔄 Refreshing Connection' : '🔒 Connected to'}
          </Text>
          <Text style={[styles.connectedDeviceName, { color: shouldRefreshConnection ? '#FF9800' : '#4CAF50' }]}>
            {currentConnectedDevice}
          </Text>
          {distance && (
            <Text style={styles.distanceInfo}>
              Distance: {distance.toFixed(1)}m {distance <= 1.0 ? '(Stable)' : '(Refreshing)'}
            </Text>
          )}
        </View>
      )}
      
      <View style={styles.nameControls}>
        <TouchableOpacity 
          style={styles.nameEditButton} 
          onPress={() => setShowNameInput(!showNameInput)}
        >
          <Text style={styles.nameEditButtonText}>
            {showNameInput ? 'Cancel' : 'Edit Name'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.helpButton} 
          onPress={showNameHelp}
        >
          <Text style={styles.helpButtonText}>?</Text>
        </TouchableOpacity>
      </View>

      {showNameInput && (
        <View style={styles.nameInputContainer}>
          <TextInput
            style={styles.nameInput}
            placeholder="Enter your device name"
            value={customNameInput}
            onChangeText={setCustomNameInput}
            autoFocus
          />
          <TouchableOpacity 
            style={styles.saveNameButton} 
            onPress={handleSetCustomName}
          >
            <Text style={styles.saveNameButtonText}>Save</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={[styles.bluetoothStatus, { color: bluetoothState === 'PoweredOn' ? '#4CAF50' : '#FF9800' }]}>
        {getBluetoothStatusText()}
      </Text>
      
      <Text style={[styles.permissionStatus, { color: permissionsGranted ? '#4CAF50' : '#FF5722' }]}>
        {permissionsGranted ? '✅ Permissions Granted' : '❌ Permissions Required'}
      </Text>

      <Text style={[styles.statusText, { color: getStatusColor() }]}>
        {getStatusText()}
      </Text>

      <View style={styles.debugInfo}>
        <Text style={styles.debugText}>Last scan: {lastScanTime}</Text>
        <Text style={styles.debugText}>Total scans: {scanCount}</Text>
      </View>

      {bluetoothState !== 'PoweredOn' && (
        <TouchableOpacity 
          style={[styles.actionButton, { backgroundColor: '#FF9800' }]} 
          onPress={handleEnableBluetooth}
        >
          <Text style={styles.actionButtonText}>Enable Bluetooth</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity 
        style={[
          styles.actionButton, 
          { 
            backgroundColor: (bluetoothState === 'PoweredOn' && permissionsGranted) ? '#2196F3' : '#ccc',
            opacity: (bluetoothState === 'PoweredOn' && permissionsGranted) ? 1 : 0.5
          }
        ]} 
        onPress={handleManualScan}
        disabled={bluetoothState !== 'PoweredOn' || !permissionsGranted}
      >
        <Text style={styles.actionButtonText}>
          {isScanning ? 'Scanning...' : 'Manual Scan'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  deviceName: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  systemNameInfo: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
    textAlign: "center",
    fontStyle: 'italic',
  },
  connectionStatus: {
    backgroundColor: '#e0f2f7',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    alignItems: 'center',
    width: '100%',
    borderWidth: 2,
    borderColor: '#2196F3',
  },
  connectionText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    textAlign: 'center',
  },
  connectedDeviceName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
    textAlign: 'center',
  },
  distanceInfo: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  nameControls: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  nameEditButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: '#9C27B0',
    borderRadius: 6,
    marginRight: 10,
  },
  nameEditButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  helpButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#666',
    justifyContent: 'center',
    alignItems: 'center',
  },
  helpButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  nameInputContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    alignItems: 'center',
  },
  nameInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    minWidth: 200,
    marginRight: 10,
    backgroundColor: 'white',
  },
  saveNameButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: '#4CAF50',
    borderRadius: 6,
  },
  saveNameButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  bluetoothStatus: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  permissionStatus: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 20,
    textAlign: "center",
  },
  statusText: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    lineHeight: 36,
    marginBottom: 20,
  },
  debugInfo: {
    marginBottom: 20,
    alignItems: 'center',
  },
  debugText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  actionButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 120,
    alignItems: 'center',
    marginBottom: 10,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
