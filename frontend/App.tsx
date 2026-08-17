import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar as NativeStatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { generateLesson, getHealth, getLessons } from './src/api/client';
import { LessonCard } from './src/components/LessonCard';
import { ModeSwitch } from './src/components/ModeSwitch';
import { SystemStatus } from './src/components/SystemStatus';
import { colors } from './src/theme/colors';
import type { CefrLevel, DisplayMode, HealthResponse, Lesson } from './src/types/api';

const levels: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export default function App() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;
  const [mode, setMode] = useState<DisplayMode>('bilingual');
  const [topic, setTopic] = useState('present perfect for life experiences');
  const [level, setLevel] = useState<CefrLevel>('B1');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [checking, setChecking] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generationComplete, setGenerationComplete] = useState(false);
  const [generationSeconds, setGenerationSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const generationProgress = generationComplete
    ? 100
    : Math.min(94, Math.round(8 + 86 * (1 - Math.exp(-generationSeconds / 45))));
  const generationStatus = generationComplete
    ? '課程生成完成'
    : generationSeconds < 10
      ? '正在連接本地模型…'
      : generationSeconds < 60
        ? '本地模型正在生成雙語課程…'
        : '正在生成完整內容，請再稍候…';

  const refreshHealth = useCallback(async () => {
    setChecking(true);
    try {
      setHealth(await getHealth());
    } catch {
      setHealth(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    void getLessons()
      .then((response) => setLesson(response.items[0] ?? null))
      .catch(() => undefined);
  }, [refreshHealth]);

  useEffect(() => {
    if (!generating) {
      setGenerationSeconds(0);
      return undefined;
    }

    const startedAt = Date.now();
    setGenerationSeconds(0);
    const timer = setInterval(() => {
      setGenerationSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [generating]);

  async function handleGenerate() {
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 2) {
      setError('請輸入至少兩個字元的學習主題。');
      return;
    }

    setGenerationComplete(false);
    setGenerating(true);
    setError(null);
    try {
      const generated = await generateLesson({
        topic: cleanTopic,
        cefr_level: level,
        display_mode: mode,
      });
      setLesson(generated);
      await refreshHealth();
      setGenerationComplete(true);
      await new Promise((resolve) => setTimeout(resolve, 450));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '無法生成課程，請稍後再試。');
    } finally {
      setGenerating(false);
      setGenerationComplete(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.header, isDesktop && styles.headerDesktop]}>
            <View>
              <Text style={[styles.brand, isDesktop && styles.brandDesktop]}>LINGUA LOCAL</Text>
              <Text style={[styles.tagline, isDesktop && styles.taglineDesktop]}>
                {isDesktop
                  ? '你的本地雙語 AI 英文教練 · Your private English learning workspace'
                  : '你的本地雙語 AI 英文教練'}
              </Text>
            </View>
            <View style={styles.phaseBadge}>
              <Text style={styles.phaseText}>{isDesktop ? 'DESKTOP · PHASE 01' : 'PHASE 01'}</Text>
            </View>
          </View>

          <View style={[styles.workspace, isDesktop && styles.workspaceDesktop]}>
            <View style={[styles.sidebar, isDesktop && styles.sidebarDesktop]}>
              <ModeSwitch onChange={setMode} value={mode} />
              <SystemStatus health={health} loading={checking} onRefresh={refreshHealth} />
              {isDesktop && (
                <View style={styles.desktopHint}>
                  <Text style={styles.desktopHintEyebrow}>LOCAL-FIRST WORKSPACE</Text>
                  <Text style={styles.desktopHintTitle}>Your learning data stays on this Mac.</Text>
                  <Text style={styles.desktopHintBody}>
                    課程由本機 Ollama 生成，內容保存於桌面 App 的私人資料目錄。
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.mainColumn}>
              <View style={[styles.builder, isDesktop && styles.builderDesktop]}>
                <Text style={styles.builderEyebrow}>LESSON LAB</Text>
                <Text style={[styles.builderTitle, isDesktop && styles.builderTitleDesktop]}>
                  生成一堂五分鐘課程
                </Text>
                <Text style={styles.builderSubtitle}>
                  Generate a structured bilingual lesson with your local model.
                </Text>

                <Text style={styles.label}>想學什麼？ · Topic</Text>
                <TextInput
                  accessibilityLabel="Lesson topic"
                  autoCapitalize="none"
                  onChangeText={setTopic}
                  placeholder="e.g. ordering coffee politely"
                  placeholderTextColor="#9CA29D"
                  style={styles.input}
                  value={topic}
                />

                <Text style={styles.label}>難度 · CEFR level</Text>
                <View style={styles.levels}>
                  {levels.map((item) => {
                    const selected = item === level;
                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        key={item}
                        onPress={() => setLevel(item)}
                        style={[styles.levelButton, selected && styles.levelButtonSelected]}
                      >
                        <Text style={[styles.levelLabel, selected && styles.levelLabelSelected]}>
                          {item}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {error && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorTitle}>Generation stopped</Text>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                {generating && (
                  <View
                    accessibilityLabel={generationStatus}
                    accessibilityRole="progressbar"
                    accessibilityValue={{ max: 100, min: 0, now: generationProgress }}
                    style={styles.progressCard}
                  >
                    <View style={styles.progressHeader}>
                      <Text style={styles.progressTitle}>{generationStatus}</Text>
                      <Text style={styles.progressPercent}>{generationProgress}%</Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View
                        style={[styles.progressFill, { width: `${generationProgress}%` }]}
                      />
                    </View>
                    <Text style={styles.progressMeta}>
                      已等待 {generationSeconds} 秒 · 進度為時間預估，完成後會自動顯示課程
                    </Text>
                  </View>
                )}

                <Pressable
                  accessibilityRole="button"
                  disabled={generating}
                  onPress={handleGenerate}
                  style={({ pressed }) => [
                    styles.generateButton,
                    pressed && styles.generateButtonPressed,
                    generating && styles.generateButtonDisabled,
                  ]}
                >
                  {generating ? (
                    <>
                      <ActivityIndicator color={colors.green} size="small" />
                      <Text style={styles.generateText}>本地模型思考中…</Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.generateSpark}>✦</Text>
                      <Text style={styles.generateText}>生成雙語課程 · Generate</Text>
                    </>
                  )}
                </Pressable>
              </View>

              {lesson ? (
                <LessonCard lesson={lesson} mode={mode} />
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyIcon}>Aa</Text>
                  <Text style={styles.emptyTitle}>Your lesson will appear here.</Text>
                  <Text style={styles.emptyText}>選擇主題與程度，讓本地 AI 建立第一堂課。</Text>
                </View>
              )}
            </View>
          </View>

          <Text style={styles.footer}>LOCAL-FIRST · PRIVATE · BILINGUAL</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    backgroundColor: colors.paper,
    flex: 1,
    paddingTop: Platform.OS === 'android' ? NativeStatusBar.currentHeight : 0,
  },
  content: {
    gap: 18,
    marginHorizontal: 'auto',
    maxWidth: 1240,
    paddingBottom: 48,
    paddingHorizontal: 24,
    paddingTop: 18,
    width: '100%',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  headerDesktop: {
    paddingBottom: 10,
    paddingTop: 14,
  },
  brand: {
    color: colors.green,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  brandDesktop: {
    fontSize: 28,
    letterSpacing: 1,
  },
  tagline: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 3,
  },
  taglineDesktop: {
    fontSize: 13,
    marginTop: 5,
  },
  phaseBadge: {
    borderColor: colors.green,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  phaseText: {
    color: colors.green,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  workspace: {
    gap: 18,
  },
  workspaceDesktop: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 24,
  },
  sidebar: {
    gap: 18,
  },
  sidebarDesktop: {
    width: 350,
  },
  mainColumn: {
    flex: 1,
    gap: 18,
    minWidth: 0,
  },
  desktopHint: {
    backgroundColor: colors.coralSoft,
    borderRadius: 20,
    padding: 20,
  },
  desktopHintEyebrow: {
    color: colors.coral,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  desktopHintTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '900',
    lineHeight: 23,
    marginTop: 8,
  },
  desktopHintBody: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },
  builder: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
  },
  builderDesktop: {
    padding: 28,
  },
  builderEyebrow: {
    color: colors.coral,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  builderTitle: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginTop: 5,
  },
  builderTitleDesktop: {
    fontSize: 30,
    lineHeight: 38,
  },
  builderSubtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  label: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 7,
    marginTop: 20,
  },
  input: {
    backgroundColor: '#F1EEE5',
    borderColor: colors.border,
    borderRadius: 13,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  levels: {
    flexDirection: 'row',
    gap: 7,
  },
  levelButton: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 11,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 10,
  },
  levelButtonSelected: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  levelLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  levelLabelSelected: {
    color: colors.white,
  },
  errorBox: {
    backgroundColor: colors.coralSoft,
    borderRadius: 12,
    marginTop: 15,
    padding: 12,
  },
  errorTitle: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '900',
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  progressCard: {
    backgroundColor: colors.greenSoft,
    borderRadius: 14,
    marginTop: 16,
    padding: 14,
  },
  progressHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressTitle: {
    color: colors.green,
    flex: 1,
    fontSize: 12,
    fontWeight: '900',
  },
  progressPercent: {
    color: colors.green,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    fontWeight: '900',
    marginLeft: 12,
  },
  progressTrack: {
    backgroundColor: '#B7CEBF',
    borderRadius: 999,
    height: 9,
    marginTop: 11,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: colors.green,
    borderRadius: 999,
    height: '100%',
  },
  progressMeta: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 8,
  },
  generateButton: {
    alignItems: 'center',
    backgroundColor: colors.lime,
    borderRadius: 14,
    flexDirection: 'row',
    gap: 9,
    justifyContent: 'center',
    marginTop: 20,
    paddingVertical: 14,
  },
  generateButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.99 }],
  },
  generateButtonDisabled: {
    opacity: 0.65,
  },
  generateSpark: {
    color: colors.green,
    fontSize: 17,
  },
  generateText: {
    color: colors.green,
    fontSize: 14,
    fontWeight: '900',
  },
  emptyState: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 22,
    borderStyle: 'dashed',
    borderWidth: 1,
    padding: 32,
  },
  emptyIcon: {
    color: colors.green,
    fontSize: 28,
    fontWeight: '900',
  },
  emptyTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 10,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 5,
    textAlign: 'center',
  },
  footer: {
    color: '#969B96',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
});
