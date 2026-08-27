import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { colors, spacing, type } from "@/src/theme";

// The auth gate in _layout.tsx redirects away from here once the auth
// state resolves; this screen is only the brief initial splash.
export default function Index() {
  return (
    <View style={styles.container} testID="splash-screen">
      <View style={styles.logoWrap}>
        <View style={styles.logoMark} />
        <Text style={styles.wordmark}>FinFlow</Text>
        <Text style={styles.tagline}>Money, in flow.</Text>
      </View>
      <ActivityIndicator color={colors.brandSecondary} style={{ marginTop: spacing.xl }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceInverse,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  logoWrap: { alignItems: "center" },
  logoMark: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.brand,
    marginBottom: spacing.lg,
    borderWidth: 3,
    borderColor: colors.brandSecondary,
  },
  wordmark: { color: colors.onSurfaceInverse, fontSize: type["3xl"], fontWeight: "800", letterSpacing: -0.5 },
  tagline: { color: colors.brandSecondary, fontSize: type.base, marginTop: spacing.xs, opacity: 0.8 },
});
