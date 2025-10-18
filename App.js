import React, { useEffect, useState } from "react";
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import NewsScreen from "./screens/NewsScreen";
import ChatScreen from "./screens/ChatScreen";
import ContactScreen from "./screens/ContactScreen";

const BACKGROUND_COLORS = ["#000000", "#000428", "#004e92", "#00b09b"];
const LUXURY_ACCENT_COLOR = "#FFD700";
const ALERT_COLOR = "#EF4444";

const TABS = [
  { name: "news", label: "ข่าวสาร", icon: "newspaper-outline", iconActive: "newspaper" },
  { name: "chat", label: "แชทบอท", icon: "chatbubbles-outline", iconActive: "chatbubbles" },
  { name: "contact", label: "หน่วยงาน", icon: "call-outline", iconActive: "call" },
];

const TabButton = ({ data, active, onPress }) => {
  const iconColor = active ? "#0b3d91" : "#6b7280";
  const iconName = active ? data.iconActive : data.icon;
  return (
    <TouchableOpacity style={[styles.tabbtn, active && styles.tabbtnActive]} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name={iconName} size={22} color={iconColor} />
      <Text style={[styles.tabtxt, active && styles.tabtxtActive]}>{data.label}</Text>
    </TouchableOpacity>
  );
};

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [tab, setTab] = useState("news");

  // Splash timer
  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 2200);
    return () => clearTimeout(t);
  }, []);

  if (isLoading) {
    return (
      <LinearGradient colors={BACKGROUND_COLORS} style={styles.splashContainer}>
        <SafeAreaView style={styles.splashSafe}>
          <View style={styles.logoWrapper}>
            <Ionicons name="finger-print" size={120} color={LUXURY_ACCENT_COLOR} />
            <View style={styles.overlayIcon}>
              <Ionicons name="warning" size={32} color={ALERT_COLOR} />
            </View>
          </View>
          <Text style={styles.splashTitle}>CYBER ASSURANCE</Text>
          <ActivityIndicator size="large" color={LUXURY_ACCENT_COLOR} style={{ marginTop: 28 }} />
          <StatusBar style="light" />
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <SafeAreaView style={styles.app}>
      <View style={styles.content}>
        {tab === "news" && <NewsScreen />}
        {tab === "chat" && <ChatScreen />}
        {tab === "contact" && <ContactScreen />}
      </View>

      <View style={styles.tabbar}>
        {TABS.map((t) => (
          <TabButton key={t.name} data={t} active={tab === t.name} onPress={() => setTab(t.name)} />
        ))}
      </View>

      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: "#f6f8ff" },
  content: { flex: 1 },

  // Splash
  splashContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  splashSafe: { flex: 1, justifyContent: "center", alignItems: "center", width: "100%" },
  logoWrapper: {
    marginBottom: 14,
    position: "relative",
    shadowColor: LUXURY_ACCENT_COLOR,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  overlayIcon: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#000000",
    borderRadius: 24,
    padding: 4,
    borderWidth: 1,
    borderColor: ALERT_COLOR,
  },
  splashTitle: {
    color: LUXURY_ACCENT_COLOR,
    fontWeight: "800",
    fontSize: 22,
    letterSpacing: 1.2,
    marginTop: 6,
  },

  // Tabs
  tabbar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    backgroundColor: "#fff",
    paddingVertical: 6,
  },
  tabbtn: { flex: 1, alignItems: "center", paddingVertical: 6, gap: 2 },
  tabbtnActive: { borderBottomWidth: 2, borderBottomColor: "#0b3d91" },
  tabtxt: { fontSize: 11, color: "#6b7280", fontWeight: "600", marginTop: 2 },
  tabtxtActive: { color: "#0b3d91" },
});
