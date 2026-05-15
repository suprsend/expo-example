import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export function LoginScreen({
  onSubmit,
}: {
  onSubmit: (distinctId: string) => void;
}) {
  const [distinctId, setDistinctId] = useState('');

  const canSubmit = distinctId.trim().length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit(distinctId.trim());
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.title}>Sign in</Text>
        <Text style={styles.subtitle}>
          Enter a distinct id to identify this user with SuprSend.
        </Text>

        <Text style={styles.label}>Distinct ID</Text>
        <TextInput
          value={distinctId}
          onChangeText={setDistinctId}
          placeholder="e.g. user@example.com"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />

        <Pressable
          onPress={handleSubmit}
          disabled={!canSubmit}
          style={({ pressed }) => [
            styles.submit,
            !canSubmit && styles.submitDisabled,
            pressed && canSubmit && styles.submitPressed,
          ]}
        >
          <Text style={styles.submitLabel}>Continue</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#fafafa',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    padding: 20,
    gap: 6,
  },
  title: { fontSize: 22, fontWeight: '700', color: '#111' },
  subtitle: { fontSize: 13, color: '#666', marginBottom: 12 },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginTop: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#fff',
  },
  submit: {
    marginTop: 20,
    backgroundColor: '#111',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitDisabled: { backgroundColor: '#bbb' },
  submitPressed: { opacity: 0.7 },
  submitLabel: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
