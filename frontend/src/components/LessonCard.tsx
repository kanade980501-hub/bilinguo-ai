import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import type { DisplayMode, Lesson, QuizQuestion } from '../types/api';

interface LessonCardProps {
  lesson: Lesson;
  mode: DisplayMode;
}

interface QuizItemProps {
  index: number;
  mode: DisplayMode;
  question: QuizQuestion;
}

function QuizItem({ index, mode, question }: QuizItemProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const bilingual = mode === 'bilingual';

  return (
    <View style={styles.quizItem}>
      <Text style={styles.questionNumber}>QUESTION {String(index + 1).padStart(2, '0')}</Text>
      <Text style={styles.question}>{question.question_en}</Text>
      {bilingual && <Text style={styles.translation}>{question.question_zh}</Text>}

      <View style={styles.options}>
        {question.options.map((option, optionIndex) => {
          const answered = selected !== null;
          const correct = answered && optionIndex === question.answer_index;
          const wrong = answered && selected === optionIndex && !correct;
          return (
            <Pressable
              accessibilityRole="button"
              disabled={answered}
              key={`${option}-${optionIndex}`}
              onPress={() => setSelected(optionIndex)}
              style={[
                styles.option,
                correct && styles.optionCorrect,
                wrong && styles.optionWrong,
              ]}
            >
              <Text style={styles.optionLetter}>{String.fromCharCode(65 + optionIndex)}</Text>
              <Text style={styles.optionText}>{option}</Text>
            </Pressable>
          );
        })}
      </View>

      {selected !== null && (
        <View style={styles.feedback}>
          <Text style={styles.feedbackTitle}>
            {selected === question.answer_index ? 'Nice work!' : 'Take another look'}
          </Text>
          <Text style={styles.feedbackText}>{question.explanation_en}</Text>
          {bilingual && <Text style={styles.feedbackZh}>{question.explanation_zh}</Text>}
        </View>
      )}
    </View>
  );
}

export function LessonCard({ lesson, mode }: LessonCardProps) {
  const bilingual = mode === 'bilingual';
  const { content } = lesson;

  useEffect(() => {
    // Remounting is not required for content, but the parent can switch language instantly.
  }, [lesson.id]);

  return (
    <View style={styles.lesson}>
      <View style={styles.lessonHeader}>
        <View style={styles.levelPill}>
          <Text style={styles.levelText}>{lesson.cefr_level}</Text>
        </View>
        <Text style={styles.generatedBy}>LOCAL AI · {lesson.model_name}</Text>
      </View>

      <Text style={styles.title}>{content.title_en}</Text>
      {bilingual && <Text style={styles.titleZh}>{content.title_zh}</Text>}

      <View style={styles.objectiveBox}>
        <Text style={styles.sectionEyebrow}>YOUR GOAL</Text>
        <Text style={styles.objective}>{content.objective_en}</Text>
        {bilingual && <Text style={styles.objectiveZh}>{content.objective_zh}</Text>}
      </View>

      <Text style={styles.sectionTitle}>Quick guide</Text>
      <Text style={styles.body}>{content.explanation_en}</Text>
      {bilingual && <Text style={styles.bodyZh}>{content.explanation_zh}</Text>}

      <Text style={styles.sectionTitle}>In context</Text>
      <View style={styles.exampleList}>
        {content.examples.map((example, index) => (
          <View key={`${example.english}-${index}`} style={styles.example}>
            <Text style={styles.exampleNumber}>{index + 1}</Text>
            <View style={styles.exampleCopy}>
              <Text style={styles.exampleEnglish}>{example.english}</Text>
              {bilingual && <Text style={styles.translation}>{example.chinese}</Text>}
              <Text style={styles.note}>{example.note_en}</Text>
              {bilingual && <Text style={styles.noteZh}>{example.note_zh}</Text>}
            </View>
          </View>
        ))}
      </View>

      <View style={styles.quizHeader}>
        <Text style={styles.sectionTitle}>Check yourself</Text>
        <Text style={styles.quizCount}>3 QUESTIONS</Text>
      </View>
      {content.quiz.map((question, index) => (
        <QuizItem
          index={index}
          key={`${lesson.id}-${index}`}
          mode={mode}
          question={question}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  lesson: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: 26,
    borderWidth: 1,
    padding: 20,
  },
  lessonHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  levelPill: {
    backgroundColor: colors.lime,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  levelText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '900',
  },
  generatedBy: {
    color: colors.muted,
    flex: 1,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginLeft: 10,
    textAlign: 'right',
  },
  title: {
    color: colors.ink,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -0.7,
    lineHeight: 34,
    marginTop: 18,
  },
  titleZh: {
    color: colors.green,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 5,
  },
  objectiveBox: {
    backgroundColor: colors.greenSoft,
    borderRadius: 16,
    marginTop: 20,
    padding: 16,
  },
  sectionEyebrow: {
    color: colors.green,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  objective: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    marginTop: 6,
  },
  objectiveZh: {
    color: colors.green,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 5,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 26,
  },
  body: {
    color: colors.ink,
    fontSize: 15,
    lineHeight: 24,
    marginTop: 9,
  },
  bodyZh: {
    borderLeftColor: colors.coral,
    borderLeftWidth: 3,
    color: colors.muted,
    fontSize: 14,
    lineHeight: 23,
    marginTop: 10,
    paddingLeft: 12,
  },
  exampleList: {
    gap: 12,
    marginTop: 12,
  },
  example: {
    backgroundColor: '#F2EFE6',
    borderRadius: 15,
    flexDirection: 'row',
    padding: 14,
  },
  exampleNumber: {
    color: colors.coral,
    fontSize: 12,
    fontWeight: '900',
    marginRight: 12,
    marginTop: 2,
  },
  exampleCopy: {
    flex: 1,
  },
  exampleEnglish: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
  },
  translation: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  note: {
    color: colors.green,
    fontSize: 11,
    fontStyle: 'italic',
    lineHeight: 17,
    marginTop: 8,
  },
  noteZh: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 2,
  },
  quizHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quizCount: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  quizItem: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    marginTop: 16,
    paddingTop: 18,
  },
  questionNumber: {
    color: colors.coral,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  question: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 22,
    marginTop: 6,
  },
  options: {
    gap: 7,
    marginTop: 12,
  },
  option: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    padding: 11,
  },
  optionCorrect: {
    backgroundColor: colors.greenSoft,
    borderColor: colors.green,
  },
  optionWrong: {
    backgroundColor: colors.coralSoft,
    borderColor: colors.coral,
  },
  optionLetter: {
    color: colors.green,
    fontSize: 11,
    fontWeight: '900',
    width: 24,
  },
  optionText: {
    color: colors.ink,
    flex: 1,
    fontSize: 13,
  },
  feedback: {
    backgroundColor: '#EBF2EC',
    borderRadius: 12,
    marginTop: 9,
    padding: 12,
  },
  feedbackTitle: {
    color: colors.green,
    fontSize: 12,
    fontWeight: '900',
  },
  feedbackText: {
    color: colors.ink,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  feedbackZh: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
});

