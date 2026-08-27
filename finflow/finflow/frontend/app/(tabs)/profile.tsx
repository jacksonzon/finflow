import React from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow, type } from "@/src/theme";
import { useAuth } from "@/src/auth/AuthProvider";

export default function Profile() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const initials = (user?.name || "U").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  const doLogout = () => {
    Alert.alert("Log out?", "You'll need to sign in again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: async () => { await logout(); } },
    ]);
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Profile</Text>

        <View style={s.profileCard} testID="profile-card">
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
          <Text style={s.name}>{user?.name}</Text>
          <Text style={s.email}>{user?.email}</Text>
          <View style={s.planBadge}>
            <Ionicons name="star" size={12} color={colors.brand} />
            <Text style={s.planText}>{(user?.plan || "free").toUpperCase()} PLAN</Text>
          </View>
        </View>

        <Pressable style={s.premiumRow} onPress={() => router.push("/premium")} testID="upgrade-row">
          <View style={{ flex: 1 }}>
            <Text style={s.premiumTitle}>Upgrade to Premium</Text>
            <Text style={s.premiumSub}>Unlock deeper insights, unlimited budgets, and more.</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.onSurfaceInverse} />
        </Pressable>

        <Text style={s.section}>Account</Text>
        <View style={s.groupCard}>
          <Row icon="person-outline" label="Edit profile" onPress={() => router.push("/settings")} testID="row-edit-profile" />
          <Row icon="notifications-outline" label="Notifications" onPress={() => router.push("/settings")} testID="row-notifications" />
          <Row icon="lock-closed-outline" label="Security" onPress={() => router.push("/settings")} testID="row-security" last />
        </View>

        <Text style={s.section}>Preferences</Text>
        <View style={s.groupCard}>
          <Row icon="color-palette-outline" label="Appearance" onPress={() => router.push("/settings")} testID="row-appearance" />
          <Row icon="globe-outline" label="Language" onPress={() => router.push("/settings")} testID="row-language" />
          <Row icon="shield-checkmark-outline" label="Privacy" onPress={() => router.push("/settings")} testID="row-privacy" last />
        </View>

        <Text style={s.section}>Support</Text>
        <View style={s.groupCard}>
          <Row icon="help-circle-outline" label="Help center" onPress={() => router.push("/settings")} testID="row-help" />
          <Row icon="document-text-outline" label="Terms & Privacy" onPress={() => router.push("/settings")} testID="row-terms" />
          <Row icon="information-circle-outline" label="About FinFlow" onPress={() => router.push("/settings")} testID="row-about" last />
        </View>

        <Pressable style={s.logoutBtn} onPress={doLogout} testID="logout-button">
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={s.logoutText}>Log out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, label, onPress, last, testID }: any) {
  return (
    <Pressable onPress={onPress} style={[s.row, !last && s.rowDivider]} testID={testID}>
      <View style={s.rowIcon}>
        <Ionicons name={icon} size={18} color={colors.brand} />
      </View>
      <Text style={s.rowLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  title: { fontSize: type["3xl"], fontWeight: "800", color: colors.onSurface, letterSpacing: -0.5, marginBottom: spacing.lg },
  profileCard: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl, alignItems: "center", ...shadow.card },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  avatarText: { color: colors.brand, fontSize: 28, fontWeight: "800" },
  name: { fontSize: type.xl, fontWeight: "800", color: colors.onSurface, letterSpacing: -0.3 },
  email: { color: colors.muted, marginTop: 2 },
  planBadge: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: spacing.md, backgroundColor: colors.brandTertiary, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: 999 },
  planText: { color: colors.brand, fontSize: type.sm, fontWeight: "800", letterSpacing: 0.5 },
  premiumRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surfaceInverse, padding: spacing.lg, borderRadius: radius.md, marginTop: spacing.lg, ...shadow.hero },
  premiumTitle: { color: colors.onSurfaceInverse, fontSize: type.lg, fontWeight: "800" },
  premiumSub: { color: colors.brandSecondary, fontSize: type.sm, marginTop: 2 },
  section: { fontSize: type.sm, color: colors.muted, fontWeight: "700", letterSpacing: 0.5, marginTop: spacing.xl, marginBottom: spacing.sm, textTransform: "uppercase" },
  groupCard: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, ...shadow.card },
  row: { flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.md },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  rowIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, color: colors.onSurface, fontSize: type.base, fontWeight: "600" },
  logoutBtn: { flexDirection: "row", alignItems: "center", gap: spacing.sm, justifyContent: "center", marginTop: spacing.xl, padding: spacing.lg, backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, ...shadow.card },
  logoutText: { color: colors.error, fontWeight: "700", fontSize: type.base },
});
