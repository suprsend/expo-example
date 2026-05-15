import {
  useSuprSendClient,
  useSuprSendPushNotifications,
} from "@suprsend/expo-sdk";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
} from "react-native";

const showToast = (msg: string) => {
  if (Platform.OS === "android") {
    ToastAndroid.show(msg, ToastAndroid.SHORT);
  } else {
    Alert.alert(msg);
  }
};

export function HomeScreen({
  distinctId,
  onOpenPreferences,
  onOpenInbox,
  onLogout,
}: {
  distinctId: string;
  onOpenPreferences: () => void;
  onOpenInbox: () => void;
  onLogout: () => void;
}) {
  const client = useSuprSendClient();
  const { unregisterPushNotification } = useSuprSendPushNotifications();
  const [loggingOut, setLoggingOut] = useState(false);

  const sampleEmail = "user@example.com";

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await unregisterPushNotification();
    } catch (err) {
      console.warn("[logout] failed", err);
    } finally {
      setLoggingOut(false);
      onLogout();
    }
  };
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Welcome</Text>
        <Text style={styles.distinctId} numberOfLines={1}>
          {distinctId}
        </Text>
      </View>

      <View style={styles.buttons}>
        <Pressable
          onPress={onOpenPreferences}
          style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
        >
          <Text style={styles.btnLabel}>Preferences</Text>
        </Pressable>

        <Pressable
          onPress={onOpenInbox}
          style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
        >
          <Text style={styles.btnLabel}>Inbox</Text>
        </Pressable>

        <Pressable
          onPress={async () => {
            const r = await client.user.addEmail(sampleEmail).catch(() => null);
            showToast(
              !r || r.status === "error" ? "Add email failed" : "Add email ok",
            );
          }}
          style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
        >
          <Text style={styles.btnLabel}>Add email</Text>
        </Pressable>

        <Pressable
          onPress={async () => {
            const r = await client.user
              .removeEmail(sampleEmail)
              .catch(() => null);
            showToast(
              !r || r.status === "error"
                ? "Remove email failed"
                : "Remove email ok",
            );
          }}
          style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
        >
          <Text style={styles.btnLabel}>Remove email</Text>
        </Pressable>

        <Pressable
          onPress={async () => {
            const r = await client
              .track("home_button_clicked", { source: "home_screen" })
              .catch(() => null);
            showToast(
              !r || r.status === "error"
                ? "Track event failed"
                : "Track event ok",
            );
          }}
          style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
        >
          <Text style={styles.btnLabel}>Track event</Text>
        </Pressable>
      </View>

      <Pressable
        onPress={handleLogout}
        disabled={loggingOut}
        style={({ pressed }) => [
          styles.logout,
          pressed && !loggingOut && styles.btnPressed,
          loggingOut && styles.logoutDisabled,
        ]}
      >
        {loggingOut ? (
          <ActivityIndicator size="small" color="#111" />
        ) : (
          <Text style={styles.logoutLabel}>Logout</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#fafafa",
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  header: { marginBottom: 28 },
  greeting: { fontSize: 14, color: "#666" },
  distinctId: { fontSize: 22, fontWeight: "700", color: "#111", marginTop: 4 },

  buttons: { gap: 12 },
  btn: {
    backgroundColor: "#111",
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: "center",
  },
  btnPressed: { opacity: 0.7 },
  btnLabel: { color: "#fff", fontWeight: "600", fontSize: 16 },

  logout: {
    marginTop: "auto",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  logoutLabel: { color: "#111", fontWeight: "600", fontSize: 14 },
  logoutDisabled: { opacity: 0.6 },
});
