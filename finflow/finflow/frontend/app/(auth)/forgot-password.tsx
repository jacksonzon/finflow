import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, type } from "@/src/theme";
import { api } from "@/src/lib/api";

export default function Forgot() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPw, setNewPw] = useState("");
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const request = async () => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      const r = await api<any>("/auth/password-reset/request", { method: "POST", body: JSON.stringify({ email: email.trim() }) });
      if (r?.dev_token) {
        setToken(r.dev_token);
        setMsg("A recovery token was generated (dev mode — no email provider configured). Set a new password below.");
      } else {
        setMsg("If the account exists, instructions were sent.");
      }
      setStep("confirm");
    } catch (e: any) {
      setErr(e.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setErr(null);
    setBusy(true);
    try {
      await api("/auth/password-reset/confirm", { method: "POST", body: JSON.stringify({ token: token.trim(), password: newPw }) });
      setMsg("Password updated. You can now sign in.");
      setTimeout(() => router.replace("/(auth)/login"), 800);
    } catch (e: any) {
      setErr(e.message || "Reset failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()} hitSlop={12} testID="back-button" style={{ marginBottom: spacing.md }}>
            <Ionicons name="chevron-back" size={26} color={colors.onSurface} />
          </Pressable>
          <Text style={s.h1}>Reset password</Text>
          <Text style={s.sub}>{step === "request" ? "Enter your email and we'll help you back in." : "Set your new password."}</Text>

          {step === "request" && (
            <View style={s.field}>
              <Text style={s.label}>Email</Text>
              <TextInput testID="reset-email-input" value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" style={s.input} />
            </View>
          )}
          {step === "confirm" && (
            <>
              <View style={s.field}>
                <Text style={s.label}>Recovery token</Text>
                <TextInput testID="reset-token-input" value={token} onChangeText={setToken} placeholder="Paste your token" placeholderTextColor={colors.muted} style={s.input} />
              </View>
              <View style={s.field}>
                <Text style={s.label}>New password</Text>
                <TextInput testID="reset-newpw-input" value={newPw} onChangeText={setNewPw} placeholder="At least 6 characters" placeholderTextColor={colors.muted} secureTextEntry style={s.input} />
              </View>
            </>
          )}

          {msg && <Text style={s.info}>{msg}</Text>}
          {err && <Text style={s.err}>{err}</Text>}
        </ScrollView>

        <View style={s.footer}>
          <Pressable testID="reset-submit-button" style={[s.cta, busy && { opacity: 0.7 }]} onPress={step === "request" ? request : confirm} disabled={busy}>
            {busy ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={s.ctaText}>{step === "request" ? "Send instructions" : "Update password"}</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { padding: spacing.xl, paddingBottom: spacing["3xl"] },
  h1: { fontSize: type["3xl"], fontWeight: "800", color: colors.onSurface, letterSpacing: -0.5 },
  sub: { fontSize: type.lg, color: colors.muted, marginTop: spacing.xs, marginBottom: spacing.xl },
  field: { marginBottom: spacing.lg },
  label: { fontSize: type.sm, color: colors.muted, marginBottom: spacing.xs, fontWeight: "600" },
  input: {
    backgroundColor: colors.surfaceSecondary,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: type.lg,
    color: colors.onSurface,
  },
  info: { color: colors.brand, marginBottom: spacing.md },
  err: { color: colors.error, marginBottom: spacing.md },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg, backgroundColor: colors.surface },
  cta: { backgroundColor: colors.surfaceInverse, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: "center" },
  ctaText: { color: colors.onSurfaceInverse, fontWeight: "700", fontSize: type.lg },
});
