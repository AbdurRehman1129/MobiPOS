/**
 * PIN login screen — premium auth experience.
 * Shop owner / employee enters username + PIN to unlock the app.
 * Business logic (useAuth.login) is unchanged; only the UI is upgraded.
 */

import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";

import { AnimatedButton, Input, PremiumCard, ThemedText, ThemedView } from "@/components/ui";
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
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return null;

  const handlePress = async () => {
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
  };

  return (
    <ThemedView
      bg="background"
      px={20}
      py={16}
      flex={1}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardAvoiding}
      >
        {/* Brand lockup */}
        <View style={styles.brandStack}>
          <ThemedView
            style={[styles.logoBadge, { borderRadius: 20 }]}
            bg="brandSurface"
            px={14}
            py={10}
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

        <View style={styles.spacer} />

        {/* Login card */}
        <PremiumCard elevated padding="lg" style={styles.card}>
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

          <View style={styles.inputStack}>
            <Input
              label="Username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoComplete="username"
              autoFocus
            />
            <Input
              label="PIN"
              value={pin}
              onChangeText={setPin}
              secureTextEntry
              keyboardType="numeric"
              maxLength={6}
            />
          </View>

          <AnimatedButton
            variant="primary"
            size="lg"
            disabled={loading || username.length === 0 || pin.length === 0}
            onPress={handlePress}
            loading={loading}
            haptic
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
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
  },
  keyboardAvoiding: {
    flex: 1,
    justifyContent: "center",
  },
  brandStack: {
    alignItems: "center",
    marginBottom: 32,
  },
  logoBadge: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  logoText: {
    textAlign: "center",
  },
  tagline: {
    textAlign: "center",
    marginBottom: 8,
  },
  dividerHint: {
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 24,
  },
  spacer: {
    flex: 1,
  },
  card: {
    width: "100%",
    maxWidth: 400,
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
    marginBottom: 20,
  },
  hint: {
    textAlign: "center",
    marginTop: 4,
  },
});
