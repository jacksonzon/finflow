import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow, type } from "@/src/theme";
import { api } from "@/src/lib/api";
import { useAuth } from "@/src/auth/AuthProvider";

const PLANS = [
  {
    id: "free" as const,
    name: "Free",
    price: "$0",
    period: "forever",
    features: ["Manual transaction tracking", "Basic monthly summary", "Up to 10 categories"],
  },
  {
    id: "premium" as const,
    name: "Premium",
    price: "$4.99",
    period: "/ month",
    features: ["Everything in Free", "Personalized financial insights", "Unlimited budgets", "6-month spending trends"],
    highlighted: true,
  },
  {
    id: "pro" as const,
    name: "Pro",
    price: "$9.99",
    period: "/ month",
    features: ["Everything in Premium", "Priority insight refresh", "Export to CSV", "Priority support"],
  },
];

export default function Premium() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  const choose = async (planId: "free" | "premium" | "pro") => {
    if (planId === user?.plan) return;
    setBusyPlan(planId);
    try {
      await api("/users/me/upgrade", { method: "POST", body: JSON.stringify({ plan: planId }) });
      await refresh();
      Alert.alert("Plan updated", `You're now on the ${planId.toUpperCase()} plan.`, [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert("Something went wrong", e.message || "Please try again.");
    } finally {
      setBusyPlan(null);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="close-premium">
          <Ionicons name="close" size={26} color={colors.onSurface} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing["3xl"] }} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Choose your plan</Text>
        <Text style={s.subtitle}>Unlock deeper insight into where your money goes.</Text>

        {PLANS.map((plan) => {
          const isCurrent = user?.plan === plan.id;
          return (
            <View key={plan.id} style={[s.card, plan.highlighted && s.cardHighlighted]} testID={`plan-${plan.id}`}>
              {plan.highlighted && (
                <View style={s.mostPopular}>
                  <Text style={s.mostPopularText}>MOST POPULAR</Text>
                </View>
              )}
              <Text style={[s.planName, plan.highlighted && s.planNameHighlighted]}>{plan.name}</Text>
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 4, marginVertical: spacing.sm }}>
                <Text style={[s.price, plan.highlighted && s.priceHighlighted]}>{plan.price}</Text>
                <Text style={[s.period, plan.highlighted && s.periodHighlighted]}>{plan.period}</Text>
              </View>
              {plan.features.map((f) => (
                <View key={f} style={s.featureRow}>
                  <Ionicons name="checkmark-circle" size={16} color={plan.highlighted ? colors.brandSecondary : colors.brand} />
                  <Text style={[s.featureText, plan.highlighted && s.featureTextHighlighted]}>{f}</Text>
                </View>
              ))}
              <Pressable
                style={[s.selectBtn, plan.highlighted && s.selectBtnHighlighted, isCurrent && s.selectBtnCurrent]}
                onPress={() => choose(plan.id)}
                disabled={isCurrent || busyPlan !== null}
                testID={`select-plan-${plan.id}`}
              >
                {busyPlan === plan.id ? (
                  <ActivityIndicator color={plan.highlighted ? colors.surfaceInverse : colors.onBrandPrimary} />
                ) : (
                  <Text style={[s.selectBtnText, plan.highlighted && s.selectBtnTextHighlighted]}>
                    {isCurrent ? "Current plan" : `Choose ${plan.name}`}
                  </Text>
                )}
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.sm },
  title: { fontSize: type["3xl"], fontWeight: "800", color: colors.onSurface, letterSpacing: -0.5 },
  subtitle: { color: colors.muted, marginTop: spacing.xs, marginBottom: spacing.xl },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border, ...shadow.card },
  cardHighlighted: { backgroundColor: colors.surfaceInverse, borderColor: colors.surfaceInverse, ...shadow.hero },
  mostPopular: { alignSelf: "flex-start", backgroundColor: colors.brand, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: 999, marginBottom: spacing.sm },
  mostPopularText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  planName: { fontSize: type.xl, fontWeight: "800", color: colors.onSurface },
  planNameHighlighted: { color: colors.onSurfaceInverse },
  price: { fontSize: type["3xl"], fontWeight: "800", color: colors.onSurface },
  priceHighlighted: { color: colors.onSurfaceInverse },
  period: { color: colors.muted, marginBottom: 4 },
  periodHighlighted: { color: colors.brandSecondary },
  featureRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
  featureText: { color: colors.onSurface, fontSize: type.base },
  featureTextHighlighted: { color: colors.onSurfaceInverse },
  selectBtn: { marginTop: spacing.lg, backgroundColor: colors.brand, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: "center" },
  selectBtnHighlighted: { backgroundColor: colors.onSurfaceInverse },
  selectBtnCurrent: { opacity: 0.5 },
  selectBtnText: { color: "#FFFFFF", fontWeight: "700" },
  selectBtnTextHighlighted: { color: colors.surfaceInverse },
});
