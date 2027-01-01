/**
 * PIN login screen — premium auth experience.
 * Shop owner / employee enters username + PIN to unlock the app.
 * Business logic (useAuth.login) is unchanged; only the UI is upgraded.
 */

import { useState, useCallback } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";

import {
  AnimatedButton,
  Input,
  PremiumCard,
  ThemedText,
  ThemedView,
} from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { hapticsLight } from "@/lib/haptics";
import { useToastStore } from "@/lib/toast";

export default function LoginScreen() {
  const theme = useTheme();
  const { login, isAuthenticated } = useAuth();
  const showToast = useToastStore((state) => state.show);

  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [pinVisible, setPinVisible] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePress = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const ok = await login(username, pin);
      if (!ok) {
        const msg = "Invalid username or PIN. Default admin PIN is 1234.";
        setError(msg);
        showToast({ message: msg, type: "error" });
        hapticsLight();
      }
    } catch {
      const msg = "Something went wrong. Try again.";
      setError(msg);
      showToast({ message: msg, type: "error" });
      hapticsLight();
    } finally {
      setLoading(false);
    }
  }, [username, pin, login, showToast]);

  if (isAuthenticated) return null;

  return (
    <ThemedView bg="background" flex={1} style={styles.container}>
      {/* Decorative brand circles for visual depth */}
      <View style={styles.circle1} />
      <View style={styles.circle2} />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoiding}
        keyboardVerticalOffset={Platform.OS === "ios" ? 70 : 0}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand lockup */}
          <View style={styles.brandStack}>
            <ThemedView
              style={styles.logoBadge}
              bg="brandSurface"
            >
              <ThemedText
                variant="heading"
                color="brandText"
                weight="bold"
                style={styles.logoText}
              >
                MobiPOS
              </ThemedText>
            </ThemedView>
            <ThemedText
              variant="bodySmall"
              color="textSecondary"
              style={styles.tagline}
            >
              Manage Smart. Sell Better.
            </ThemedText>
            <ThemedText
              variant="captionSmall"
              color="textMuted"
              style={styles.dividerHint}
            >
              Shop unlock
            </ThemedText>
          </View>

          {/* Login card */}
          <PremiumCard elevated bordered padding="xl" style={styles.card}>
            <ThemedText variant="heading" color="text" style={styles.heading}>
              Welcome back
            </ThemedText>
            <ThemedText
              variant="bodySmall"
              color="textSecondary"
              style={styles.subheading}
            >
              Enter your credentials to continue.
            </ThemedText>

            {error && (
              <ThemedView
                style={[styles.errorBanner, { backgroundColor: theme.colors.errorLight }]}
              >
                <ThemedText
                  variant="caption"
                  color="error"
                  style={styles.errorText}
                >
                  {error}
                </ThemedText>
              </ThemedView>
            )}

            <View style={styles.inputStack}>
              <Input
                label="Username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoComplete="username"
                autoCorrect={false}
                autoFocus
                icon={<ThemedText variant="body" style={styles.inputIcon}>👤</ThemedText>}
              />
              <Input
                label="PIN"
                value={pin}
                onChangeText={setPin}
                secureTextEntry={!pinVisible}
                keyboardType="numeric"
                maxLength={6}
                autoCorrect={false}
                icon={
                  <ThemedText
                    variant="body"
                    style={styles.inputIcon}
                  >
                    {pinVisible ? "👁️" : "🔒"}
                  </ThemedText>
                }
              />
            </View>

            <AnimatedButton
              variant="primary"
              size="lg"
              disabled={loading || username.length === 0 || pin.length === 0}
              onPress={handlePress}
              loading={loading}
              haptic
              style={styles.unlockButton}
            >
              Unlock Shop
            </AnimatedButton>

            <ThemedText
              variant="captionSmall"
              color="textMuted"
              style={styles.hint}
            >
              Default: username `admin`, PIN `1234` (change on first use).
            </ThemedText>
          </PremiumCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  circle1: {
    position: "absolute",
    top: -60,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "#0F766E22",
  },
  circle2: {
    position: "absolute",
    bottom: -40,
    left: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "#10B98111",
  },
  keyboardAvoiding: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  brandStack: {
    alignItems: "center",
    marginBottom: 32,
  },
  logoBadge: {
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 22,
    marginBottom: 12,
  },
  logoText: {
    textAlign: "center",
  },
  tagline: {
    textAlign: "center",
    marginBottom: 6,
  },
  dividerHint: {
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 40,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
  },
  heading: {
    textAlign: "center",
    marginBottom: 6,
  },
  subheading: {
    textAlign: "center",
    marginBottom: 24,
  },
  inputStack: {
    gap: 12,
    marginBottom: 24,
  },
  inputIcon: {
    fontSize: 18,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
  },
  errorText: {
    textAlign: "left",
    flex: 1,
  },
  unlockButton: {
    width: "100%",
  },
  hint: {
    textAlign: "center",
    marginTop: 8,
  },
});
