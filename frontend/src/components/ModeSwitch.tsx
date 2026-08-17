import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import type { DisplayMode } from '../types/api';

interface ModeSwitchProps {
  value: DisplayMode;
  onChange: (mode: DisplayMode) => void;
}

const options: { value: DisplayMode; label: string; caption: string }[] = [
  { value: 'bilingual', label: '中英對照', caption: 'Bilingual' },
  { value: 'immersion', label: '全英沉浸', caption: 'Immersion' },
];

export function ModeSwitch({ value, onChange }: ModeSwitchProps) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.option, selected && styles.optionSelected]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{option.label}</Text>
            <Text style={[styles.caption, selected && styles.captionSelected]}>
              {option.caption}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#E7E4DB',
    borderRadius: 16,
    flexDirection: 'row',
    padding: 4,
  },
  option: {
    alignItems: 'center',
    borderRadius: 12,
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  optionSelected: {
    backgroundColor: colors.card,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  label: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
  },
  labelSelected: {
    color: colors.green,
  },
  caption: {
    color: '#8E958F',
    fontSize: 10,
    marginTop: 1,
    textTransform: 'uppercase',
  },
  captionSelected: {
    color: colors.green,
  },
});

