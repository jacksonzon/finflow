import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow, type } from "@/src/theme";
import { api, Summary, Budget } from "@/src/lib/api";

function fmt(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

export default function Insights() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [aiInsight, setAiInsight] = useState<{ insight: string; premium: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, b, a] = await Promise.all([
        api<Summary>("/summary"),
        api<Budget[]>("/budgets"),
        api<{ insight: string; premium: boolean }>("/insights/ai"),
      ]);
      setSummary(s);
      setBudgets(b);
      setAiInsight(a);
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load().finally(() => setLoading(false));
    }, [load])
  );

  const maxTrend = Math.max(1, ...(summary?.trend || []).map((t) => Math.max(t.income, t.expense)));
  const totalExpense = summary?.expense || 0;

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.title}>Insights</Text>
        <Text style={s.subtitle}>Understand where your money flows.</Text>

        {loading ? (
          <ActivityIndicator style={{ marginTop: spacing["2xl"] }} color={colors.brand} />
        ) : (
          <>
            <View style={s.card} testID="trend-card">
              <Text style={s.cardTitle}>Last 6 months</Text>
              <View style={s.chart}>
                {(summary?.trend || []).map((t) => {
                  const ih = (t.income / maxTrend) * 100;
                  const eh = (t.expense / maxTrend) * 100;
                  return (
                    <View key={t.month} style={s.chartCol}>
                      <View style={s.barsWrap}>
                        <View style={[s.bar, { height: `${ih}%`, backgroundColor: colors.brand }]} />
                        <View style={[s.bar, { height: `${eh}%`, backgroundColor: colors.error, marginLeft: 3 }]} />
                      </View>
                      <Text style={s.chartLabel}>{t.month.slice(-2)}</Text>
                    </View>
                  );
                })}
              </View>
              <View style={s.legendRow}>
                <View style={s.legendItem}>
                  <View style={[s.legendDot, { backgroundColor: colors.brand }]} />
                  <Text style={s.legendText}>Income</Text>
                </View>
                <View style={s.legendItem}>
                  <View style={[s.legendDot, { backgroundColor: colors.error }]} />
                  <Text style={s.legendText}>Expense</Text>
                </View>
              </View>
            </View>

            <View style={s.aiCard} testID="ai-insight-card">
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.sm }}>
                <Ionicons name="sparkles" size={18} color={colors.brand} />
                <Text style={s.aiTitle}>Financial Insight</Text>
                {!aiInsight?.premium && (
                  <View style={s.badge}>
                    <Text style={s.badgeText}>PREMIUM</Text>
                  </View>
                )}
              </View>
              <Text style={s.aiBody}>{aiInsight?.insight || "Loading insight..."}</Text>
            </View>

            <Text style={s.sectionTitle}>Spending by category</Text>
            <View style={s.card} testID="breakdown-card">
              {(summary?.category_breakdown || []).length === 0 && (
                <Text style={{ color: colors.muted, textAlign: "center", padding: spacing.md }}>No expenses this month</Text>
              )}
              {(summary?.category_breakdown || []).map((c, i) => {
                const pct = totalExpense ? (c.total / totalExpense) * 100 : 0;
                return (
                  <View key={c.category_id} style={{ marginBottom: i < (summary?.category_breakdown.length || 0) - 1 ? spacing.md : 0 }}>
                    <View style={s.rowBetween}>
                      <Text style={s.catName}>{c.name}</Text>
                      <Text style={s.catAmount}>{fmt(c.total)}</Text>
                    </View>
                    <View style={s.progressBg}>
                      <View style={[s.progress, { width: `${pct}%`, backgroundColor: c.color }]} />
                    </View>
                    <Text style={s.catPct}>{pct.toFixed(0)}%</Text>
                  </View>
                );
              })}
            </View>

            <Text style={s.sectionTitle}>Budgets</Text>
            <View style={s.card} testID="budgets-card">
              {budgets.length === 0 ? (
                <Text style={{ color: colors.muted, textAlign: "center", padding: spacing.md }}>
                  No budgets set yet. Add one from Settings to track spending by category.
                </Text>
              ) : (
                budgets.map((b) => {
                  const pct = Math.min(100, (b.spent / b.amount) * 100);
                  const over = b.spent > b.amount;
                  return (
                    <View key={b.id} style={{ marginBottom: spacing.md }}>
                      <View style={s.rowBetween}>
                        <Text style={s.catName}>{b.category_name}</Text>
                        <Text style={[s.catAmount, over && { color: colors.error }]}>
                          {fmt(b.spent)} / {fmt(b.amount)}
                        </Text>
                      </View>
                      <View style={s.progressBg}>
                        <View style={[s.progress, { width: `${pct}%`, backgroundColor: over ? colors.error : colors.brand }]} />
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  title: { fontSize: type["3xl"], fontWeight: "800", color: colors.onSurface, letterSpacing: -0.5 },
  subtitle: { color: colors.muted, marginTop: spacing.xs, marginBottom: spacing.lg },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: spacing.lg, marginBottom: spacing.lg, ...shadow.card },
  cardTitle: { fontSize: type.lg, fontWeight: "700", color: colors.onSurface, marginBottom: spacing.md },
  chart: { flexDirection: "row", height: 140, alignItems: "flex-end", gap: spacing.sm },
  chartCol: { flex: 1, alignItems: "center", height: "100%" },
  barsWrap: { flex: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "center" },
  bar: { width: 10, borderRadius: 4, minHeight: 3 },
  chartLabel: { fontSize: type.sm, color: colors.muted, marginTop: spacing.xs },
  legendRow: { flexDirection: "row", gap: spacing.lg, justifyContent: "center", marginTop: spacing.md },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: colors.muted, fontSize: type.sm },
  aiCard: { backgroundColor: colors.brandTertiary, borderRadius: radius.md, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.brandSecondary },
  aiTitle: { color: colors.onBrandTertiary, fontWeight: "700", fontSize: type.lg },
  aiBody: { color: colors.onSurface, fontSize: type.base, lineHeight: 20 },
  badge: { backgroundColor: colors.surfaceInverse, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, marginLeft: "auto" },
  badgeText: { color: colors.onSurfaceInverse, fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  sectionTitle: { fontSize: type.xl, fontWeight: "800", color: colors.onSurface, marginBottom: spacing.md, letterSpacing: -0.3 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.xs },
  catName: { color: colors.onSurface, fontWeight: "600", fontSize: type.base },
  catAmount: { color: colors.onSurface, fontWeight: "700" },
  catPct: { color: colors.muted, fontSize: type.sm, marginTop: 2 },
  progressBg: { height: 8, backgroundColor: colors.surfaceTertiary, borderRadius: 999, overflow: "hidden" },
  progress: { height: "100%", borderRadius: 999 },
});
