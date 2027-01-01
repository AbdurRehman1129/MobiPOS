import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, View } from "react-native";
import { Button, Input, PremiumCard, ThemedText } from "@/components/ui";
import { useTheme } from "@/hooks/use-theme";

type Request = { title: string; message: string; resolve: (value: string | null) => void };

// Alert.prompt only renders on iOS.
export function useStockPrompt() {
  const { colors } = useTheme();
  const [request, setRequest] = useState<Request | null>(null);
  const [value, setValue] = useState("");
  function promptStock(title: string, message: string, current: string) {
    setValue(current);
    return new Promise<string | null>((resolve) => setRequest({ title, message, resolve }));
  }
  function finish(result: string | null) {
    setRequest(null);
    request?.resolve(result);
  }
  const stockDialog = request && (
    <Modal transparent animationType="fade" onRequestClose={() => finish(null)}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, backgroundColor: colors.overlay }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 20 }}
        >
          <PremiumCard style={{ width: "100%", maxWidth: 420, alignSelf: "center", gap: 12 }}>
            <ThemedText variant="heading">{request.title}</ThemedText>
            <ThemedText color="textSecondary">{request.message}</ThemedText>
            <Input
              autoFocus
              selectTextOnFocus
              label="New quantity"
              keyboardType="number-pad"
              value={value}
              onChangeText={setValue}
            />
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              <Button variant="outline" onPress={() => finish(null)}>
                Cancel
              </Button>
              <Button
                disabled={!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))}
                onPress={() => finish(value)}
              >
                Save stock
              </Button>
            </View>
          </PremiumCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
  return { stockDialog, promptStock };
}
