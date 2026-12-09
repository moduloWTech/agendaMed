import { useRef, type ComponentRef } from 'react';
import { StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ThemePalette } from '../../theme/tokens';

interface TimeInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  theme: ThemePalette;
  style?: StyleProp<ViewStyle>;
}

export function TimeInput({ label, value, onChange, theme, style }: TimeInputProps) {
  const minuteInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [hour, minute = ''] = value.split(':');

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }, style]}>
      <Text style={[styles.label, { color: theme.textSubtle }]}>{label}</Text>
      <TextInput
        accessibilityLabel={`${label} — hora`}
        style={[styles.segment, { color: theme.text }]}
        placeholder="HH"
        placeholderTextColor={theme.textSubtle}
        keyboardType="number-pad"
        returnKeyType="next"
        submitBehavior="submit"
        selectTextOnFocus
        value={hour}
        onSubmitEditing={() => minuteInput.current?.focus()}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '').slice(0, 4);
          const nextHour = digits.slice(0, 2);
          onChange(`${nextHour}:${digits.length > 2 ? digits.slice(2) : minute}`);
          if (nextHour.length === 2 && Number(nextHour) <= 23) minuteInput.current?.focus();
        }}
      />
      <Text accessible={false} style={{ color: theme.text }}>:</Text>
      <TextInput
        ref={minuteInput}
        accessibilityLabel={`${label} — minutos`}
        style={[styles.segment, { color: theme.text }]}
        placeholder="00"
        placeholderTextColor={theme.textSubtle}
        keyboardType="number-pad"
        selectTextOnFocus
        value={minute}
        onChangeText={(text) => onChange(`${hour}:${text.replace(/\D/g, '').slice(0, 2)}`)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 50, borderRadius: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 4 },
  label: { flex: 1, fontSize: 14 },
  segment: { minWidth: 44, minHeight: 44, paddingHorizontal: 4, textAlign: 'center', fontSize: 16 },
});
