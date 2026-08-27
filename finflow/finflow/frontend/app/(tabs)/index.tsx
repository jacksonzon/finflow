import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow, type } from "@/src/theme";
import { api, Summary, Transaction } from "@/src/lib/api";
import { useAuth } from "@/src/auth/AuthProvider";

function fmt(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, t] = await Promise.all([api<Summary>("/summary"), api<Transaction[]>("/transactions?limit=5")]);
      setSummary(s);
      setTxs(t);
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load().finally(() => setLoading(false));
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const initials = (user?.name || "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.header} testID="home-header">
          <View>
            <Text style={s.hi}>Hello,</Text>
            <Text style={s.name}>{user?.name || "there"}</Text>
          </View>
          <Pressable testID="header-avatar" onPress={() => router.push("/(tabs)/profile")} style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </Pressable>
        </View>

        <View style={s.hero} testID="balance-card">
          <Text style={s.heroLabel}>Total balance</Text>
          {loading ? (
            <ActivityIndicator color={colors.brandSecondary} style={{ marginTop: spacing.md }} />
          ) : (
            <Text style={s.heroAmount}>{fmt(summary?.balance ?? 0)}</Text>
          )}
          <View style={s.heroRow}>
            <View style={s.heroChip}>
              <Ionicons name="arrow-down" size={14} color={colors.success} />
              <View>
                <Text style={s.heroChipLabel}>Income</Text>
                <Text style={s.heroChipVal}>{fmt(summary?.income ?? 0)}</Text>
              </View>
            </View>
            <View style={s.heroChip}>
              <Ionicons name="arrow-up" size={14} color={colors.error} />
              <View>
                <Text style={s.heroChipLabel}>Expense</Text>
                <Text style={s.heroChipVal}>{fmt(summary?.expense ?? 0)}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={s.actionsRow} testID="quick-actions">
          <QuickAction icon="add" label="Add" onPress={() => router.push("/add-transaction")} testID="qa-add" />
          <QuickAction icon="pie-chart-outline" label="Insights" onPress={() => router.push("/(tabs)/insights")} testID="qa-insights" />
          <QuickAction icon="list-outline" label="History" onPress={() => router.push("/(tabs)/transactions")} testID="qa-history" />
          <QuickAction icon="star-outline" label="Premium" onPress={() => router.push("/premium")} testID="qa-premium" />
        </View>

        <View style={s.sectionHead}>
          <Text style={s.sectionTitle}>Recent transactions</Text>
          <Pressable onPress={() => router.push("/(tabs)/transactions")} hitSlop={8}>
            <Text style={s.linkText}>See all</Text>
          </Pressable>
        </View>

        <View style={s.card} testID="recent-transactions">
          {txs.length === 0 && !loading ? (
            <View style={s.empty}>
              <Ionicons name="wallet-outline" size={36} color={colors.muted} />
              <Text style={s.emptyText}>No transactions yet</Text>
              <Pressable onPress={() => router.push("/add-transaction")} style={s.emptyCta} testID="empty-add-tx">
                <Text style={s.emptyCtaText}>Add your first transaction</Text>
              </Pressable>
            </View>
          ) : (
            txs.map((t, i) => (
              <View key={t.id} style={[s.txRow, i > 0 && s.divider]} testID={`tx-row-${t.id}`}>
                <View style={[s.txIcon, { backgroundColor: (t.category_color || colors.brand) + "22" }]}>
                  <Ionicons name={(t.category_icon as any) || "pricetag-outline"} size={20} color={t.category_color || colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.txName}>{t.category_name || "Uncategorized"}</Text>
                  <Text style={s.txDate}>{new Date(t.date).toLocaleDateString()}</Text>
                </View>
                <Text style={[s.txAmount, { color: t.type === "income" ? colors.success : colors.onSurface }]}>
                  {t.type === "income" ? "+" : "-"}
                  {fmt(t.amount)}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function QuickAction({ icon, label, onPress, testID }: any) {
  return (
    <Pressable style={s.qa} onPress={onPress} testID={testID}>
      <View style={s.qaCircle}>
        <Ionicons name={icon} size={22} color={colors.brand} />
      </View>
      <Text style={s.qaLabel}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.md },
  hi: { color: colors.muted, fontSize: type.base },
  name: { color: colors.onSurface, fontSize: type.xl, fontWeight: "800", letterSpacing: -0.3 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.brand, fontWeight: "800" },
  hero: { marginHorizontal: spacing.xl, marginTop: spacing.md, padding: spacing.xl, backgroundColor: colors.surfaceInverse, borderRadius: radius.lg, ...shadow.hero },
  heroLabel: { color: colors.brandSecondary, fontSize: type.base, opacity: 0.9 },
  heroAmount: { color: colors.onSurfaceInverse, fontSize: type["4xl"], fontWeight: "800", marginTop: spacing.xs, letterSpacing: -0.8 },
  heroRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg },
  heroChip: { flex: 1, backgroundColor: "rgba(255,255,255,0.08)", padding: spacing.md, borderRadius: radius.md, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  heroChipLabel: { color: colors.brandSecondary, fontSize: type.sm, opacity: 0.9 },
  heroChipVal: { color: colors.onSurfaceInverse, fontSize: type.lg, fontWeight: "700" },
  actionsRow: { flexDirection: "row", marginTop: spacing.xl, marginHorizontal: spacing.xl, justifyContent: "space-between" },
  qa: { alignItems: "center", gap: 6, flex: 1 },
  qaCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center", ...shadow.card },
  qaLabel: { fontSize: type.sm, color: colors.onSurface, fontWeight: "600" },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.xl, marginTop: spacing["2xl"], marginBottom: spacing.md },
  sectionTitle: { fontSize: type.xl, fontWeight: "800", color: colors.onSurface, letterSpacing: -0.3 },
  linkText: { color: colors.brand, fontWeight: "700" },
  card: { backgroundColor: colors.surfaceSecondary, marginHorizontal: spacing.xl, borderRadius: radius.md, padding: spacing.md, ...shadow.card },
  txRow: { flexDirection: "row", alignItems: "center", padding: spacing.sm, gap: spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  txIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  txName: { fontSize: type.lg, color: colors.onSurface, fontWeight: "600" },
  txDate: { fontSize: type.sm, color: colors.muted, marginTop: 2 },
  txAmount: { fontSize: type.lg, fontWeight: "700" },
  empty: { alignItems: "center", padding: spacing.xl, gap: spacing.sm },
  emptyText: { color: colors.muted, fontSize: type.base },
  emptyCta: { backgroundColor: colors.brand, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md, marginTop: spacing.sm },
  emptyCtaText: { color: colors.onBrandPrimary, fontWeight: "700" },
});
