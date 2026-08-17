import { Pressable, StyleSheet, Text, View } from 'react-native';

import { API_BASE_URL } from '../api/client';
import { colors } from '../theme/colors';
import type { HealthResponse } from '../types/api';

interface SystemStatusProps {
  health: HealthResponse | null;
  loading: boolean;
  onRefresh: () => void;
}

export function SystemStatus({ health, loading, onRefresh }: SystemStatusProps) {
  const components = health
    ? [
        { label: 'API', value: health.api },
        { label: 'DB', value: health.database },
        { label: 'LLM', value: health.ollama },
      ]
    : [];

  return (
    <View style={styles.card}>
      <View style={styles.headingRow}>
        <View>
          <Text style={styles.eyebrow}>LOCAL STACK</Text>
          <Text style={styles.heading}>系統連線狀態</Text>
        </View>
        <Pressable onPress={onRefresh} disabled={loading} style={styles.refreshButton}>
          <Text style={styles.refreshText}>{loading ? '檢查中…' : '重新檢查'}</Text>
        </Pressable>
      </View>

      {health ? (
        <>
          <View style={styles.componentRow}>
            {components.map(({ label, value }) => (
              <View key={label} style={styles.component}>
                <View
                  style={[styles.dot, value.status === 'up' ? styles.dotUp : styles.dotDown]}
                />
                <Text style={styles.componentLabel}>{label}</Text>
              </View>
            ))}
          </View>
          <Text numberOfLines={1} style={styles.modelText}>
            {health.model} · {health.status === 'ready' ? 'Ready' : 'Needs attention'}
          </Text>
        </>
      ) : (
        <Text style={styles.unavailable}>尚未連上後端 · Backend unavailable</Text>
      )}
      <Text numberOfLines={1} style={styles.url}>
        {API_BASE_URL}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.green,
    borderRadius: 22,
    padding: 18,
  },
  headingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  eyebrow: {
    color: colors.lime,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  heading: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  refreshButton: {
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  refreshText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  componentRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  component: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: 10,
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  componentLabel: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  dot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  dotUp: {
    backgroundColor: colors.lime,
  },
  dotDown: {
    backgroundColor: '#FF9178',
  },
  modelText: {
    color: '#C8D8D0',
    fontSize: 11,
    marginTop: 12,
  },
  unavailable: {
    color: colors.coralSoft,
    fontSize: 12,
    marginTop: 18,
  },
  url: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 9,
    marginTop: 5,
  },
});

