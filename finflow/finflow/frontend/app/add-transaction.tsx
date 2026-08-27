import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, type } from "@/src/theme";
import { api, Category } from "@/src/lib/api";

export default function AddTransaction() {
  const router = useRouter();
  const [type, setType] = useState<"expense" | "income">("expense");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      api<Category[]>("/categories").then((cats) => {
        setCategories(cats);
        const firstOfType = cats.find((c) => c.type === type);
        setCategoryId(firstOfType?.id || null);
      }).catch(() => {});
    }, [])
  );

  const filteredCategories = categories.filter((c) => c.type === type);

  const onSwitchType = (t: "expense" | "income") => {
    setType(t);
    const firstOfType = categories.find((c) => c.type === t);
    setCategoryId(firstOfType?.id || null);
  };

  const submit = async () => {
    setErr(null);
    const amt = parseFloat(amount.replace(",", "."));
    if (!amt || amt <= 0) {
      setErr("Enter a valid amount.");
      return;
    }
    if (!categoryId) {
      setErr("Choose a category.");
      return;
    }
    setBusy(true);
    try {
      await api("/transactions", {
        method: "POST",
        body: JSON.stringify({ amount: amt, type, category_id: categoryId, note: note.trim() || undefined }),
      });
      router.back();
    } catch (e: any) {
      setErr(e.message || "Could not save transaction");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={s.header}>
          <Pressable onPress={() => router.back()} hitSlop={12} testID="close-add-tx">
            <Ionicons name="close" size={26} color={colors.onSurface} />
          </Pressable>
          <Text style={s.headerTitle}>Add transaction</Text>
          <View style={{ width: 26 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: spacing.xl }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.typeSwitch}>
            <Pressable style={[s.typeBtn, type === "expense" && s.typeBtnActiveExpense]} onPress={() => onSwitchType("expense")} testID="type-expense">
              <Text style={[s.typeText, type === "expense" && s.typeTextActive]}>Expense</Text>
            </Pressable>
            <Pressable style={[s.typeBtn, type === "income" && s.typeBtnActiveIncome]} onPress={() => onSwitchType("income")} testID="type-income">
              <Text style={[s.typeText, type === "income" && s.typeTextActive]}>Income</Text>
            </Pressable>
          </View>

          <Text style={s.label}>Amount</Text>
          <View style={s.amountRow}>
            <Text style={s.currency}>$</Text>
            <TextInput
              testID="amount-input"
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              style={s.amountInput}
            />
          </View>

          <Text style={s.label}>Category</Text>
          <View style={s.catGrid}>
            {filteredCategories.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setCategoryId(c.id)}
                style={[s.catChip, categoryId === c.id && { backgroundColor: c.color + "22", borderColor: c.color }]}
                testID={`category-${c.id}`}
              >
                <Ionicons name={c.icon as any} size={16} color={c.color} />
                <Text style={s.catChipText}>{c.name}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={s.label}>Note (optional)</Text>
          <TextInput
            testID="note-input"
            value={note}
            onChangeText={setNote}
            placeholder="Add a note"
            placeholderTextColor={colors.muted}
            style={s.input}
          />

          {err && <Text style={s.err}>{err}</Text>}
        </ScrollView>

        <View style={s.footer}>
          <Pressable style={[s.cta, busy && { opacity: 0.7 }]} onPress={submit} disabled={busy} testID="save-transaction-button">
            {busy ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={s.ctaText}>Save transaction</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  headerTitle: { fontSize: type.lg, fontWeight: "800", color: colors.onSurface },
  typeSwitch: { flexDirection: "row", backgroundColor: colors.surfaceTertiary, borderRadius: radius.md, padding: 4, marginBottom: spacing.xl },
  typeBtn: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.sm, alignItems: "center" },
  typeBtnActiveExpense: { backgroundColor: colors.error },
  typeBtnActiveIncome: { backgroundColor: colors.success },
  typeText: { color: colors.onSurfaceTertiary, fontWeight: "700" },
  typeTextActive: { color: "#FFFFFF" },
  label: { fontSize: type.sm, color: colors.muted, fontWeight: "600", marginBottom: spacing.sm, marginTop: spacing.lg },
  amountRow: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.lg },
  currency: { fontSize: type["2xl"], color: colors.muted, fontWeight: "700" },
  amountInput: { flex: 1, fontSize: type["2xl"], color: colors.onSurface, fontWeight: "800", paddingVertical: spacing.md, paddingLeft: spacing.sm },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  catChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
  catChipText: { color: colors.onSurface, fontWeight: "600", fontSize: type.sm },
  input: { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, fontSize: type.lg, color: colors.onSurface },
  err: { color: colors.error, marginTop: spacing.lg },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg, backgroundColor: colors.surface },
  cta: { backgroundColor: colors.surfaceInverse, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: "center" },
  ctaText: { color: colors.onSurfaceInverse, fontWeight: "700", fontSize: type.lg },
});
