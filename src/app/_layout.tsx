/**
 * Root layout for MobiPOS.
 * Wraps the app in SQLiteProvider, boots the database, and provides the
 * StatusBar. Route-level guards live in the route group layouts.
 */

import { useEffect, useState } from "react";
import { StatusBar, StyleSheet, View } from "react-native";

import { SQLiteProvider } from "expo-sqlite";
import { Slot } from "expo-router";

import { getDatabase } from "@/db/connection";
import { migrate, seedDefaultData, SCHEMA_VERSION } from "@/db/migrations";
import { Spinner } from "@/components/ui/spinner";
import { useTheme } from "@/hooks/use-theme";

StatusBar.setBarStyle("light-content");

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
  splash: { flex: 1, alignItems: "center", justifyContent: "center" },
});

/** Development-only diagnostics: verifies FK integrity, schema version, and DB health
 * without logging any PINs, keys, or confidential data. */
async function logDbDiagnostics(): Promise<void> {
  if (typeof __DEV__ === "undefined" || !__DEV__) return;

  try {
    const db = await getDatabase();
    const fkViolations = await db.getAllAsync<{ table: string; rowid: number; parent: number; child: number }>("PRAGMA foreign_key_check");
    const userVersion = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
    const integrity = await db.getFirstAsync<{ integrity_check: string }>("PRAGMA integrity_check");

    console.log("[mobipos:db] diagnostics", {
      user_version: userVersion?.user_version,
      expected_schema_version: SCHEMA_VERSION,
      foreign_key_violations: fkViolations.length,
      integrity_check: integrity?.integrity_check,
    });
  } catch (err) {
    console.log("[mobipos:db] diagnostics failed:", err);
  }
}

export default function RootLayout() {
  const theme = useTheme();
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const db = await getDatabase();
        await migrate(db);
        await seedDefaultData(db);
        if (!cancelled) {
          await logDbDiagnostics();
        }
      } catch (error) {
        console.error("Database bootstrap failed:", error);
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // While bootstrapping, show a splash screen.
  if (initializing) {
    return (
      <View style={[styles.splash, { backgroundColor: theme.colors.background }]}>
        <Spinner size="lg" />
      </View>
    );
  }

  return (
    <SQLiteProvider databaseName="mobipos.db">
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.content}>
          <Slot />
        </View>
      </View>
    </SQLiteProvider>
  );
}
