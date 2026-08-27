import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { colors, spacing, radius, shadow, type } from "@/src/theme";
import { api, Category, Transaction } from "@/src/lib/api";

function fmt(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

type Filter = "all" | "income" | "expense";

export default function Transactions() {
  const router = useRouter();
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filter !== "all") params.set("type", filter);
      if (categoryId) params.set("category_id", categoryId);
      const [t, c] = await Promise.all([
        api<Transaction[]>(`/transactions?${params.toString()}`),
        api<Category[]>("/categories"),
      ]);
      setTxs(t);
      setCategories(c);
    } catch {}
  }, [filter, categoryId]);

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

  const remove = (id: string) => {
    Alert.alert("Delete transaction?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await api(`/transactions/${id}`, { method: "DELETE" });
            setTxs((prev) => prev.filter((t) => t.id !== id));
          } catch {}
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.title}>Transactions</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.pillsRow} contentContainerStyle={{ paddingHorizontal: spacing.xl, gap: spacing.sm }}>
        <FilterPill label="All" active={filter === "all"} onPress={() => setFilter("all")} testID="filter-all" />
        <FilterPill label="Income" active={filter === "income"} onPress={() => setFilter("income")} testID="filter-income" />
        <FilterPill label="Expense" active={filter === "expense"} onPress={() => setFilter("expense")} testID="filter-expense" />
        {categories.map((c) => (
          <FilterPill key={c.id} label={c.name} active={categoryId === c.id} onPress={() => setCategoryId(categoryId === c.id ? null : c.id)} testID={`filter-cat-${c.id}`} />
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator color={colors.brand} style={{ marginTop: spacing["2xl"] }} />
        ) : txs.length === 0 ? (
          <View style={s.empty}>
            <Ionicons name="wallet-outline" size={40} color={colors.muted} />
            <Text style={s.emptyText}>No transactions found</Text>
          </View>
        ) : (
          <View style={s.card}>
            {txs.map((t, i) => (
              <Pressable key={t.id} onLongPress={() => remove(t.id)} style={[s.txRow, i > 0 && s.divider]} testID={`tx-row-${t.id}`}>
                <View style={[s.txIcon, { backgroundColor: (t.category_color || colors.brand) + "22" }]}>
                  <Ionicons name={(t.category_icon as any) || "pricetag-outline"} size={20} color={t.category_color || colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.txName}>{t.category_name || "Uncategorized"}</Text>
                  {!!t.note && <Text style={s.txNote}>{t.note}</Text>}
                  <Text style={s.txDate}>{new Date(t.date).toLocaleDateString()}</Text>
                </View>
                <Text style={[s.txAmount, { color: t.type === "income" ? colors.success : colors.onSurface }]}>
                  {t.type === "income" ? "+" : "-"}
                  {fmt(t.amount)}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={s.fabWrap} pointerEvents="box-none">
        <Pressable style={s.fab} onPress={() => router.push("/add-transaction")} testID="fab-add-transaction">
          <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
          <Ionicons name="add" size={28} color={colors.onSurfaceInverse} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function FilterPill({ label, active, onPress, testID }: any) {
  return (
    <Pressable onPress={onPress} style={[s.pill, active && s.pillActive]} testID={testID}>
      <Text style={[s.pillText, active && s.pillTextActive]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.md },
  title: { fontSize: type["3xl"], fontWeight: "800", color: colors.onSurface, letterSpacing: -0.5 },
  pillsRow: { flexGrow: 0, marginBottom: spacing.sm },
  pill: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border },
  pillActive: { backgroundColor: colors.surfaceInverse, borderColor: colors.surfaceInverse },
  pillText: { color: colors.onSurface, fontWeight: "600", fontSize: type.sm },
  pillTextActive: { color: colors.onSurfaceInverse },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, ...shadow.card },
  txRow: { flexDirection: "row", alignItems: "center", padding: spacing.sm, gap: spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  txIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  txName: { fontSize: type.lg, color: colors.onSurface, fontWeight: "600" },
  txNote: { fontSize: type.sm, color: colors.muted, marginTop: 1 },
  txDate: { fontSize: type.sm, color: colors.muted, marginTop: 2 },
  txAmount: { fontSize: type.lg, fontWeight: "700" },
  empty: { alignItems: "center", padding: spacing["2xl"], gap: spacing.sm },
  emptyText: { color: colors.muted, fontSize: type.base },
  fabWrap: { position: "absolute", right: spacing.xl, bottom: 110 },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.surfaceInverse,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...shadow.hero,
  },
});
