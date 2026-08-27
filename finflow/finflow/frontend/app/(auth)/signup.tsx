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
import { useAuth } from "@/src/auth/AuthProvider";

export default function Signup() {
  const router = useRouter();
  const { signup } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    if (!name.trim() || !email.trim() || password.length < 6) {
      setErr("Fill all fields — password needs at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      await signup(name.trim(), email.trim(), password);
    } catch (e: any) {
      setErr(e.message || "Sign up failed");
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
          <Text style={s.h1}>Create account</Text>
          <Text style={s.sub}>Start tracking your money in minutes.</Text>

          <View style={s.field}>
            <Text style={s.label}>Name</Text>
            <TextInput testID="signup-name-input" value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.muted} style={s.input} />
          </View>
          <View style={s.field}>
            <Text style={s.label}>Email</Text>
            <TextInput testID="signup-email-input" value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={colors.muted} autoCapitalize="none" keyboardType="email-address" style={s.input} />
          </View>
          <View style={s.field}>
            <Text style={s.label}>Password</Text>
            <TextInput testID="signup-password-input" value={password} onChangeText={setPassword} placeholder="At least 6 characters" placeholderTextColor={colors.muted} secureTextEntry style={s.input} />
          </View>

          {err && <Text style={s.err}>{err}</Text>}
        </ScrollView>

        <View style={s.footer}>
          <Pressable style={[s.cta, busy && { opacity: 0.7 }]} onPress={submit} disabled={busy} testID="signup-submit-button">
            {busy ? <ActivityIndicator color={colors.onBrandPrimary} /> : <Text style={s.ctaText}>Create account</Text>}
          </Pressable>
          <Pressable onPress={() => router.replace("/(auth)/login")} hitSlop={8} style={{ marginTop: spacing.lg, alignItems: "center" }} testID="go-login-link">
            <Text style={s.footerText}>
              Already have an account? <Text style={s.footerLink}>Sign in</Text>
            </Text>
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
  err: { color: colors.error, marginBottom: spacing.md },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg, backgroundColor: colors.surface },
  cta: { backgroundColor: colors.surfaceInverse, borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: "center" },
  ctaText: { color: colors.onSurfaceInverse, fontWeight: "700", fontSize: type.lg },
  footerText: { color: colors.muted },
  footerLink: { color: colors.brand, fontWeight: "700" },
});
