import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Switch, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow, type } from "@/src/theme";
import { api } from "@/src/lib/api";
import { useAuth } from "@/src/auth/AuthProvider";

export default function Settings() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [notifications, setNotifications] = useState(true);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await api("/users/me", { method: "PATCH", body: JSON.stringify({ name: name.trim() }) });
      await refresh();
      Alert.alert("Saved", "Your profile was updated.");
    } catch (e: any) {
      Alert.alert("Could not save", e.message || "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="close-settings">
          <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
        </Pressable>
        <Text style={s.headerTitle}>Settings</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing["3xl"] }} showsVerticalScrollIndicator={false}>
        <Text style={s.section}>Profile</Text>
        <View style={s.card}>
          <Text style={s.label}>Name</Text>
          <TextInput testID="settings-name-input" value={name} onChangeText={setName} style={s.input} placeholderTextColor={colors.muted} />
          <Text style={[s.label, { marginTop: spacing.md }]}>Email</Text>
          <View style={[s.input, s.inputDisabled]}>
            <Text style={{ color: colors.muted }}>{user?.email}</Text>
          </View>
        </View>

        <Pressable style={[s.saveBtn, busy && { opacity: 0.7 }]} onPress={save} disabled={busy} testID="save-settings-button">
          {busy ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={s.saveBtnText}>Save changes</Text>}
        </Pressable>

        <Text style={s.section}>Preferences</Text>
        <View style={s.card}>
          <View style={s.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={s.rowTitle}>Push notifications</Text>
              <Text style={s.rowSub}>Budget alerts and weekly summaries</Text>
            </View>
            <Switch
              testID="notifications-switch"
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: colors.surfaceTertiary, true: colors.brand }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <Text style={s.section}>About</Text>
        <View style={s.card}>
          <View style={s.rowBetween}>
            <Text style={s.rowTitle}>App version</Text>
            <Text style={s.rowSub}>1.0.0</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  headerTitle: { fontSize: type.lg, fontWeight: "800", color: colors.onSurface },
  section: { fontSize: type.sm, color: colors.muted, fontWeight: "700", letterSpacing: 0.5, marginTop: spacing.xl, marginBottom: spacing.sm, textTransform: "uppercase" },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.lg, ...shadow.card },
  label: { fontSize: type.sm, color: colors.muted, fontWeight: "600", marginBottom: spacing.xs },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: type.base, color: colors.onSurface },
  inputDisabled: { justifyContent: "center" },
  saveBtn: { backgroundColor: colors.surfaceInverse, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: "center", marginTop: spacing.md },
  saveBtnText: { color: colors.onSurfaceInverse, fontWeight: "700" },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rowTitle: { color: colors.onSurface, fontWeight: "600", fontSize: type.base },
  rowSub: { color: colors.muted, fontSize: type.sm, marginTop: 2 },
});
