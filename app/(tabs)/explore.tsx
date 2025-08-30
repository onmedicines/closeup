import React, { useState } from "react";
import { View, Text, Button } from "react-native";
import {
  scanForNearbyDevices,
  getMyDeviceId,
  ProximityEvent,
} from "../services/sensors";

export default function ExploreScreen() {
  const [lastScan, setLastScan] = useState<ProximityEvent | null>(null);

  async function performSingleScan() {
    const result = await scanForNearbyDevices();
    setLastScan(result);
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "600" }}>Explore</Text>
      <Text style={{ color: "gray" }}>My Device ID: {getMyDeviceId()}</Text>

      <Button title="Scan Once" onPress={performSingleScan} />

      {lastScan && (
        <View
          style={{
            marginTop: 16,
            padding: 12,
            backgroundColor: "#f5f5f5",
            borderRadius: 8,
          }}
        >
          <Text style={{ fontWeight: "600" }}>Last Scan Result:</Text>
          <Text>Time: {new Date(lastScan.ts).toLocaleTimeString()}</Text>
          <Text>Devices Found: {lastScan.nearbyDevices.length}</Text>
          <Text>Distance: {lastScan.distance?.toFixed(1) || "Unknown"}</Text>
          {lastScan.nearbyDevices.map((device, index) => (
            <Text key={index} style={{ marginLeft: 16 }}>
              • {device}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}
