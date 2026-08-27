import { useFonts } from "expo-font";
import { Ionicons } from "@expo/vector-icons";

// Loads Ionicons ahead of first render so <Icon> never mounts before the
// font family is registered (avoids a broken vendor-path fallback fetch
// that throws on Android Expo Go).
export function useIconFonts() {
  return useFonts({
    ...Ionicons.font,
  });
}
