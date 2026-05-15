import {
  SuprSendExpoProvider,
  SuprSendFeedProvider,
  SuprSendPushProvider,
  useSuprSendPushNotifications,
} from "@suprsend/expo-sdk";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { HomeScreen } from "./screens/HomeScreen";
import { InboxScreen } from "./screens/InboxScreen";
import { LoginScreen } from "./screens/LoginScreen";
import { PreferenceScreen } from "./screens/PreferenceScreen";

type Screen = "home" | "preferences" | "inbox";

const DEEPLINK_TO_SCREEN: Record<string, Screen> = {
  home: "home",
  preferences: "preferences",
  inbox: "inbox",
};

// Custom-scheme deeplink:
//   suprsendexpoexample://<screen>   (host is the screen key)
function parseDeeplink(raw: string): Screen | null {
  const trimmed = raw.toLowerCase().trim().split(/[?#]/)[0];
  const m = trimmed.match(/^suprsendexpoexample:\/\/([^/]+)/);
  if (m) return DEEPLINK_TO_SCREEN[m[1]] ?? null;
  return null;
}

const API_KEY = process.env.EXPO_PUBLIC_SUPRSEND_PUBLIC_API_KEY ?? "";
const DISTINCT_ID_KEY = "suprsend_example_distinct_id";

async function setupTransactionalChannel() {
  if (Platform.OS !== "android") return;
  // Example: register an Android notification channel for transactional alerts.
  await Notifications.setNotificationChannelAsync("transactional", {
    name: "Order updates",
    description: "Shipping, delivery and order status alerts",
    importance: Notifications.AndroidImportance.MAX,
    sound: "simplenotification.wav",
    vibrationPattern: [0, 500, 250, 500],
    lightColor: "#00FF00",
  });
}

export default function App() {
  const [distinctId, setDistinctId] = useState<string | undefined>(undefined);
  const [screen, setScreen] = useState<Screen>("home");
  const [authRestored, setAuthRestored] = useState(false);

  useEffect(() => {
    let cancelled = false;
    SecureStore.getItemAsync(DISTINCT_ID_KEY)
      .then((stored: string | null) => {
        if (cancelled || !stored) return;
        setDistinctId(stored);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setAuthRestored(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!API_KEY) {
    return (
      <SafeAreaView style={styles.errorRoot}>
        <StatusBar style="auto" />
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>Missing SuprSend public API key</Text>
          <Text style={styles.errorBody}>
            Copy <Text style={styles.mono}>.env.example</Text> to{" "}
            <Text style={styles.mono}>.env.local</Text> and set{"\n"}
            <Text style={styles.mono}>EXPO_PUBLIC_SUPRSEND_PUBLIC_API_KEY</Text>
            .
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleLogin = (id: string) => {
    setDistinctId(id);
    setScreen("home");
    SecureStore.setItemAsync(DISTINCT_ID_KEY, id).catch(() => {});
  };

  const handleLogout = () => {
    setDistinctId(undefined);
    setScreen("home");
    SecureStore.deleteItemAsync(DISTINCT_ID_KEY).catch(() => {});
  };

  if (!authRestored) {
    return (
      <SafeAreaView style={styles.splashRoot}>
        <StatusBar style="auto" />
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  return (
    <SuprSendExpoProvider
      publicApiKey={API_KEY}
      distinctId={distinctId}
      appInfo={{ name: "SuprSend Expo Example", version: "1.0.0" }}
    >
      <SuprSendPushProvider
        autoRegister={true}
        setupAndroidNotificationChannel={setupTransactionalChannel}
      >
        <DeeplinkHandler onNavigate={setScreen} />
        <SuprSendFeedProvider>
          <SafeAreaView style={styles.root}>
            <StatusBar style="auto" />
            {!distinctId ? (
              <LoginScreen onSubmit={handleLogin} />
            ) : screen === "home" ? (
              <HomeScreen
                distinctId={distinctId}
                onOpenPreferences={() => setScreen("preferences")}
                onOpenInbox={() => setScreen("inbox")}
                onLogout={handleLogout}
              />
            ) : (
              <View style={styles.subScreen}>
                <SubScreenHeader
                  title={screen === "preferences" ? "Preferences" : "Inbox"}
                  onBack={() => setScreen("home")}
                />
                <View style={styles.subScreenContent}>
                  {screen === "preferences" ? (
                    <PreferenceScreen />
                  ) : (
                    <InboxScreen />
                  )}
                </View>
              </View>
            )}
          </SafeAreaView>
        </SuprSendFeedProvider>
      </SuprSendPushProvider>
    </SuprSendExpoProvider>
  );
}

function DeeplinkHandler({ onNavigate }: { onNavigate: (s: Screen) => void }) {
  const { onPushNotificationTapped } = useSuprSendPushNotifications();

  useEffect(() => {
    return onPushNotificationTapped(
      (response: Notifications.NotificationResponse) => {
        const { trigger, content } = response.notification.request;
        const url =
          Platform.OS === "ios"
            ? // @ts-ignore — trigger payload shape is not in the SDK types
              trigger?.payload?.global_action_url
            : content.data?.url;
        if (typeof url !== "string") return;
        const target = parseDeeplink(url);
        if (target) onNavigate(target);
      },
    );
  }, [onPushNotificationTapped, onNavigate]);

  return null;
}

function SubScreenHeader({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}) {
  return (
    <View style={styles.header}>
      <Pressable
        onPress={onBack}
        style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
      >
        <Text style={styles.backLabel}>‹ Back</Text>
      </Pressable>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={styles.headerSpacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#fafafa" },
  splashRoot: {
    flex: 1,
    backgroundColor: "#fafafa",
    alignItems: "center",
    justifyContent: "center",
  },

  subScreen: { flex: 1 },
  subScreenContent: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    backgroundColor: "#fff",
  },
  backBtn: { paddingHorizontal: 6, paddingVertical: 4, minWidth: 70 },
  backLabel: { fontSize: 15, color: "#111", fontWeight: "600" },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: "#111",
    textAlign: "center",
  },
  headerSpacer: { minWidth: 70 },
  pressed: { opacity: 0.6 },

  errorRoot: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  errorBox: {
    borderWidth: 1,
    borderColor: "#f5c6cb",
    backgroundColor: "#fff3f4",
    padding: 16,
    borderRadius: 8,
  },
  errorTitle: { fontWeight: "700", marginBottom: 8, color: "#721c24" },
  errorBody: { color: "#721c24", lineHeight: 20 },
  mono: { fontFamily: "Courier", fontSize: 13 },
});
