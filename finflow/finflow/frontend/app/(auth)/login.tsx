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
import { colors, spacing, radius, type } from "@/src/theme";
import { useAuth } from "@/src/auth/AuthProvider";

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    if (!email.trim() || !password) {
      setErr("Enter your email and password.");
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (e: any) {
      setErr(e.message || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.brandMark} />
          <Text style={s.h1}>Welcome back</Text>
          <Text style={s.sub}>Sign in to keep your money in flow.</Text>

          <View style={s.field}>
            <Text style={s.label}>Email</Text>
            <TextInput
              testID="login-email-input"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={s.input}
            />
          </View>
          <View style={s.field}>
            <Text style={s.label}>Password</Text>
            <TextInput
              testID="login-password-input"
              value={password}
              onChangeText={setPassword}
              placeholder="Your password"
              placeholderTextColor={colors.muted}
              secureTextEntry
              style={s.input}
            />
          </View>

          <Pressable onPress={() => router.push("/(auth)/forgot-password")} hitSlop={8} testID="forgot-password-link">
            <Text style={s.link}>Forgot password?</Text>
          </Pressable>

          {err && <Text style={s.err}>{err}</Text>}
        </ScrollView>

        <View style={s.footer}>
          <Pressable style={[s.cta, busy && { opacity: 0.7 }]} onPress={submit} disabled={busy} testID="login-submit-button">
            {busy ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={s.ctaText}>Sign in</Text>}
          </Pressable>
          <Pressable onPress={() => router.push("/(auth)/signup")} hitSlop={8} style={{ marginTop: spacing.lg, alignItems: "center" }} testID="go-signup-link">
            <Text style={s.footerText}>
              Don't have an account? <Text style={s.footerLink}>Sign up</Text>
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { padding: spacing.xl, paddingTop: spacing["2xl"] },
  brandMark: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.brand, marginBottom: spacing.xl },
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
  link: { color: colors.brand, fontWeight: "700", marginTop: spacing.xs },
  err: { color: colors.error, marginTop: spacing.lg },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg, backgroundColor: colors.surface },
  cta: { backgroundColor: colors.surfaceInverse, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: "center" },
  ctaText: { color: colors.onSurfaceInverse, fontWeight: "700", fontSize: type.lg },
  footerText: { color: colors.muted },
  footerLink: { color: colors.brand, fontWeight: "700" },
});
