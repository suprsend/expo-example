import {
  ChannelLevelPreferenceOptions,
  PreferenceOptions,
  useSuprSendClient,
} from '@suprsend/expo-sdk';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

const TENANT = '';

// -------------- Category Level Preferences -------------- //

function Circle({
  selected,
  disabled,
}: {
  selected: boolean;
  disabled: boolean;
}) {
  const bgColor = selected
    ? disabled
      ? '#BDCFF8'
      : '#2463EB'
    : disabled
    ? '#D0CFCF'
    : '#FFF';

  return <View style={[styles.circle, { backgroundColor: bgColor }]} />;
}

function Checkbox({
  title,
  value,
  onPress,
  disabled,
}: {
  title: string;
  value: PreferenceOptions;
  onPress: () => void;
  disabled: boolean;
}) {
  const selected = value === PreferenceOptions.OPT_IN;

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={[styles.checkbox, disabled && { opacity: 0.6 }]}
    >
      <Circle selected={selected} disabled={disabled} />
      <Text style={styles.checkboxLabel}>{title}</Text>
    </Pressable>
  );
}

function NotificationCategoryPreferences({
  preferenceData,
  setPreferenceData,
  tenant,
  client,
}: {
  preferenceData: any;
  setPreferenceData: (data: any) => void;
  tenant: string;
  client: any;
}) {
  if (!preferenceData.sections) {
    return null;
  }

  const handleCategoryPreferenceChange = async (
    data: boolean,
    subcategory: any
  ) => {
    const resp = await client.user.preferences.updateCategoryPreference(
      subcategory.category,
      data ? PreferenceOptions.OPT_IN : PreferenceOptions.OPT_OUT,
      { tenantId: tenant }
    );
    if (resp.error) {
      console.log(resp.message);
    } else {
      setPreferenceData({ ...resp.body });
    }
  };

  const handleChannelPreferenceInCategoryChange = async (
    channel: any,
    subcategory: any
  ) => {
    if (!channel.is_editable) return;

    const resp =
      await client.user.preferences.updateChannelPreferenceInCategory(
        channel.channel,
        channel.preference === PreferenceOptions.OPT_IN
          ? PreferenceOptions.OPT_OUT
          : PreferenceOptions.OPT_IN,
        subcategory.category,
        { tenantId: tenant }
      );
    if (resp.error) {
      console.log(resp.message);
    } else {
      setPreferenceData({ ...resp.body });
    }
  };

  return (
    <>
      {preferenceData.sections.map((section: any, index: number) => (
        <View style={styles.sectionBlock} key={index}>
          {section?.name ? (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionName}>{section.name}</Text>
              {section.description ? (
                <Text style={styles.muted}>{section.description}</Text>
              ) : null}
            </View>
          ) : null}

          {section?.subcategories?.map((subcategory: any, idx: number) => (
            <View key={idx} style={styles.subcategoryRow}>
              <View style={styles.subcategoryHeader}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={styles.subcategoryName}>{subcategory.name}</Text>
                  {subcategory.description ? (
                    <Text style={styles.subcategoryDesc}>
                      {subcategory.description}
                    </Text>
                  ) : null}
                </View>
                <Switch
                  disabled={!subcategory.is_editable}
                  onValueChange={(val) =>
                    handleCategoryPreferenceChange(val, subcategory)
                  }
                  trackColor={{ false: '#D9D9D9', true: '#2563EB' }}
                  value={subcategory.preference === PreferenceOptions.OPT_IN}
                />
              </View>

              <View style={styles.channelRow}>
                {subcategory?.channels?.map((channel: any, ci: number) => (
                  <Checkbox
                    key={ci}
                    value={channel.preference}
                    title={channel.channel}
                    disabled={!channel.is_editable}
                    onPress={() =>
                      handleChannelPreferenceInCategoryChange(
                        channel,
                        subcategory
                      )
                    }
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

// -------------- Channel Level Preferences -------------- //

function ChannelLevelPreferenceItem({
  channel,
  setPreferenceData,
  client,
}: {
  channel: any;
  setPreferenceData: (data: any) => void;
  client: any;
}) {
  const [isActive, setIsActive] = useState(false);

  const handleOverallChannelPreferenceChange = async (
    status: ChannelLevelPreferenceOptions
  ) => {
    const resp = await client.user.preferences.updateOverallChannelPreference(
      channel.channel,
      status
    );
    if (resp.error) {
      console.log(resp.message);
    } else {
      setPreferenceData({ ...resp.body });
    }
  };

  return (
    <View style={styles.channelCard}>
      <Pressable onPress={() => setIsActive(!isActive)}>
        <Text style={styles.channelTitle}>{channel.channel}</Text>
        <Text style={styles.subcategoryDesc}>
          {channel.is_restricted
            ? 'Allow required notifications only'
            : 'Allow all notifications'}
        </Text>
      </Pressable>

      {isActive ? (
        <View style={{ marginTop: 12, marginLeft: 8 }}>
          <Text style={styles.channelInnerTitle}>
            {channel.channel} Preferences
          </Text>

          <Pressable
            style={styles.radioRow}
            onPress={() =>
              handleOverallChannelPreferenceChange(
                ChannelLevelPreferenceOptions.ALL
              )
            }
          >
            <Radio selected={!channel.is_restricted} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.radioLabel}>All</Text>
              <Text style={styles.radioHelp}>
                Allow All Notifications, except the ones that I have turned off
              </Text>
            </View>
          </Pressable>

          <Pressable
            style={styles.radioRow}
            onPress={() =>
              handleOverallChannelPreferenceChange(
                ChannelLevelPreferenceOptions.REQUIRED
              )
            }
          >
            <Radio selected={channel.is_restricted} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.radioLabel}>Required</Text>
              <Text style={styles.radioHelp}>
                Allow only important notifications related to account and
                security settings
              </Text>
            </View>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function Radio({ selected }: { selected: boolean }) {
  return (
    <View style={styles.radioOuter}>
      {selected ? <View style={styles.radioInner} /> : null}
    </View>
  );
}

function ChannelLevelPreferences({
  preferenceData,
  setPreferenceData,
  client,
}: {
  preferenceData: any;
  setPreferenceData: (data: any) => void;
  client: any;
}) {
  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionName}>
          What notifications to allow for channel?
        </Text>
      </View>
      {preferenceData.channel_preferences ? (
        preferenceData.channel_preferences.map((channel: any, idx: number) => (
          <ChannelLevelPreferenceItem
            key={idx}
            channel={channel}
            setPreferenceData={setPreferenceData}
            client={client}
          />
        ))
      ) : (
        <Text>No Data</Text>
      )}
    </View>
  );
}

// -------------- Main component -------------- //

export function PreferenceScreen() {
  const client = useSuprSendClient();
  const [preferenceData, setPreferenceData] = useState<any>();
  const tenant = TENANT;

  useEffect(() => {
    client.user.preferences
      .getPreferences({ tenantId: tenant })
      .then((resp: any) => {
        if (resp.error) {
          console.log(resp.message);
        } else {
          setPreferenceData(resp.body);
        }
      });

    const onUpdated = (data: any) => {
      setPreferenceData({ ...data.body });
    };
    const onError = (error: any) => {
      console.log('ERROR:', error);
    };

    client.emitter.on('preferences_updated', onUpdated);
    client.emitter.on('preferences_error', onError);

    return () => {
      client.emitter.off('preferences_updated', onUpdated);
      client.emitter.off('preferences_error', onError);
    };
  }, [client, tenant]);

  if (!preferenceData) {
    return (
      <View style={styles.loading}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={styles.h1}>Notification Preferences</Text>

      <NotificationCategoryPreferences
        preferenceData={preferenceData}
        setPreferenceData={setPreferenceData}
        tenant={tenant}
        client={client}
      />

      <ChannelLevelPreferences
        preferenceData={preferenceData}
        setPreferenceData={setPreferenceData}
        client={client}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { padding: 16, gap: 8 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  h1: { fontSize: 20, fontWeight: '700', marginBottom: 16 },

  sectionBlock: { marginBottom: 24 },
  sectionHeader: {
    backgroundColor: '#FAFBFB',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
    borderRadius: 6,
  },
  sectionName: { fontSize: 16, fontWeight: '500', color: '#3D3D3D' },
  muted: { color: '#6C727F', fontSize: 13, marginTop: 2 },

  subcategoryRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#D9D9D9',
    paddingBottom: 12,
    marginTop: 18,
  },
  subcategoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subcategoryName: { fontSize: 15, fontWeight: '600', color: '#3D3D3D' },
  subcategoryDesc: { color: '#6C727F', fontSize: 13, marginTop: 2 },

  channelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },

  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#B5B5B5',
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 16,
    borderRadius: 30,
  },
  checkboxLabel: {
    marginLeft: 8,
    color: '#6C727F',
    fontWeight: '500',
    fontSize: 13,
  },
  circle: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#A09F9F',
  },

  channelCard: {
    borderWidth: 1,
    borderColor: '#D9D9D9',
    borderRadius: 5,
    padding: 16,
    marginBottom: 16,
  },
  channelTitle: { fontSize: 16, fontWeight: '500', color: '#3D3D3D' },
  channelInnerTitle: {
    color: '#3D3D3D',
    fontSize: 15,
    fontWeight: '500',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
    marginBottom: 12,
  },

  radioRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#A09F9F',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2563EB',
  },
  radioLabel: { fontSize: 14, color: '#3D3D3D' },
  radioHelp: { color: '#6C727F', fontSize: 13, marginTop: 2 },
});
