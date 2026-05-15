import {
  ApiResponseStatus,
  useFeed,
  useFeedClient,
  useFeedData,
  type IRemoteNotification,
} from "@suprsend/expo-sdk";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

const MENU_WIDTH = 180;

type MenuState = {
  notification: IRemoteNotification;
  top: number;
  right: number;
};

export function InboxScreen() {
  const feedClient = useFeedClient();
  const feedData = useFeedData();
  const { refresh } = useFeed();

  const [menu, setMenu] = useState<MenuState | null>(null);

  const apiStatus = feedData?.apiStatus ?? ApiResponseStatus.INITIAL;
  const notifications = feedData?.notifications ?? [];
  const hasMore = feedData?.pageInfo?.hasMore ?? false;
  const badge = feedData?.meta?.badge ?? 0;

  const onRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  const fetchingMore = apiStatus === ApiResponseStatus.FETCHING_MORE;

  const loadMore = useCallback(() => {
    if (hasMore && !fetchingMore) {
      feedClient?.fetchNextPage();
    }
  }, [feedClient, hasMore, fetchingMore]);

  const onItemPress = useCallback(
    (item: IRemoteNotification) => {
      if (!feedClient) return;
      if (!item.read_on) {
        feedClient.markAsRead(item.n_id);
      }
      feedClient.markAsInteracted(item.n_id);
    },
    [feedClient],
  );

  const onMarkAllAsRead = useCallback(() => {
    feedClient?.markAllAsRead();
  }, [feedClient]);

  const closeMenu = useCallback(() => setMenu(null), []);

  const onMenuAction = useCallback(
    (action: "read" | "unread" | "archive") => {
      if (!feedClient || !menu) return;
      const id = menu.notification.n_id;
      if (action === "read") feedClient.markAsRead(id);
      else if (action === "unread") feedClient.markAsUnread(id);
      else if (action === "archive") feedClient.markAsArchived(id);
      setMenu(null);
    },
    [feedClient, menu],
  );

  const isInitialLoading =
    apiStatus === ApiResponseStatus.LOADING && notifications.length === 0;

  return (
    <View style={styles.root}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.h1}>Inbox</Text>
          {badge > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
        <Pressable
          onPress={onMarkAllAsRead}
          disabled={notifications.length === 0}
          style={({ pressed }) => [
            styles.markAllBtn,
            (pressed || notifications.length === 0) && styles.dim,
          ]}
        >
          <Text style={styles.markAllLabel}>Mark all as read</Text>
        </Pressable>
      </View>

      {isInitialLoading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.n_id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={apiStatus === ApiResponseStatus.LOADING}
              onRefresh={onRefresh}
            />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptyBody}>
                New messages will appear here.
              </Text>
            </View>
          }
          ListFooterComponent={
            fetchingMore ? (
              <View style={styles.footer}>
                <ActivityIndicator />
              </View>
            ) : hasMore ? (
              <Pressable
                onPress={loadMore}
                style={({ pressed }) => [
                  styles.loadMoreBtn,
                  pressed && styles.dim,
                ]}
              >
                <Text style={styles.loadMoreLabel}>
                  Load older notifications
                </Text>
              </Pressable>
            ) : notifications.length > 0 ? (
              <View style={styles.footer}>
                <Text style={styles.endText}>You're all caught up</Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <NotificationItem
              item={item}
              onPress={() => onItemPress(item)}
              onOpenMenu={(top, right) =>
                setMenu({ notification: item, top, right })
              }
            />
          )}
        />
      )}

      <Modal
        visible={menu !== null}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <Pressable style={styles.menuBackdrop} onPress={closeMenu}>
          {menu ? (
            <View
              style={[
                styles.menu,
                { top: menu.top, right: menu.right, width: MENU_WIDTH },
              ]}
            >
              {menu.notification.read_on ? (
                <MenuItem
                  label="Mark as unread"
                  onPress={() => onMenuAction("unread")}
                />
              ) : (
                <MenuItem
                  label="Mark as read"
                  onPress={() => onMenuAction("read")}
                />
              )}
              <View style={styles.menuDivider} />
              <MenuItem
                label="Archive"
                onPress={() => onMenuAction("archive")}
                destructive
              />
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </View>
  );
}

function MenuItem({
  label,
  onPress,
  destructive,
}: {
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        pressed && styles.menuItemPressed,
      ]}
    >
      <Text
        style={[
          styles.menuItemLabel,
          destructive && styles.menuItemDestructive,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function NotificationItem({
  item,
  onPress,
  onOpenMenu,
}: {
  item: IRemoteNotification;
  onPress: () => void;
  onOpenMenu: (top: number, right: number) => void;
}) {
  const isUnread = !item.read_on;
  const { header, text, subtext } = item.message;
  const kebabRef = useRef<View>(null);

  const handleKebabPress = () => {
    kebabRef.current?.measureInWindow((x, y, w, h) => {
      const screenWidth = Dimensions.get("window").width;
      onOpenMenu(y + h + 4, Math.max(8, screenWidth - (x + w)));
    });
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        isUnread && styles.cardUnread,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.cardHeader}>
        {isUnread ? <View style={styles.unreadDot} /> : null}
        <Text style={styles.cardTitle} numberOfLines={2}>
          {header || text}
        </Text>
        <Text style={styles.cardTime}>{formatRelative(item.created_on)}</Text>
        <Pressable
          ref={kebabRef}
          onPress={handleKebabPress}
          hitSlop={8}
          style={({ pressed }) => [
            styles.kebab,
            pressed && styles.kebabPressed,
          ]}
        >
          <Text style={styles.kebabIcon}>⋯</Text>
        </Pressable>
      </View>
      {header ? (
        <Text style={styles.cardBody} numberOfLines={3}>
          {text}
        </Text>
      ) : null}
      {subtext?.text ? (
        <Text style={styles.cardSubtext} numberOfLines={1}>
          {subtext.text}
        </Text>
      ) : null}
    </Pressable>
  );
}

function formatRelative(timestampMs: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestampMs).toLocaleDateString();
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
  },
  headerLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  h1: { fontSize: 22, fontWeight: "700", color: "#111" },
  badge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  markAllBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
  },
  markAllLabel: { fontSize: 12, color: "#111", fontWeight: "600" },
  dim: { opacity: 0.5 },

  listContent: { padding: 16, gap: 12, flexGrow: 1 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: "#111" },
  emptyBody: { fontSize: 13, color: "#888", marginTop: 4 },
  footer: { paddingVertical: 16, alignItems: "center" },
  loadMoreBtn: {
    marginVertical: 8,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
  },
  loadMoreLabel: { fontSize: 13, color: "#111", fontWeight: "600" },
  endText: { fontSize: 12, color: "#999" },

  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: "#eee",
    gap: 6,
  },
  cardUnread: { borderColor: "#cfdcff", backgroundColor: "#f6f9ff" },
  cardPressed: { opacity: 0.7 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#2563EB",
  },
  cardTitle: { flex: 1, fontSize: 15, fontWeight: "600", color: "#111" },
  cardTime: { fontSize: 12, color: "#888" },
  cardBody: { fontSize: 13, color: "#444", lineHeight: 18 },
  cardSubtext: { fontSize: 12, color: "#666", marginTop: 2 },

  kebab: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  kebabPressed: { backgroundColor: "#eee" },
  kebabIcon: { fontSize: 18, color: "#666", fontWeight: "700", lineHeight: 18 },

  menuBackdrop: { flex: 1 },
  menu: {
    position: "absolute",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#e5e5e5",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  menuItem: { paddingHorizontal: 14, paddingVertical: 10 },
  menuItemPressed: { backgroundColor: "#f3f4f6" },
  menuItemLabel: { fontSize: 14, color: "#111", fontWeight: "500" },
  menuItemDestructive: { color: "#b91c1c" },
  menuDivider: { height: 1, backgroundColor: "#eee", marginHorizontal: 6 },
});
