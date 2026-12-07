import { Text, View } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import type { FlashcardProps } from './Flashcard.types';
import { getFlashcardStyles } from './Flashcard.styles';

export const FLASHCARD_LABELS = { question: 'Pytanie', answer: 'Odpowiedź' } as const;

/**
 * Study card (Figma Flashcard 4:22992, review layout 13:2597). Shows the question; the answer and
 * notes appear when `revealed`. Code cards use the monospace type style. Text wraps; no fixed height.
 */
export function Flashcard({
  deckLabel,
  prompt,
  answer,
  extra,
  kind = 'text',
  codeLanguage,
  revealed = false,
  labels = FLASHCARD_LABELS,
  testID,
  ...viewProps
}: FlashcardProps) {
  const theme = useTheme();
  const styles = getFlashcardStyles(theme);
  const isCode = kind === 'code';
  const showAnswer = revealed && answer !== undefined;
  const header = [deckLabel, isCode ? codeLanguage : null].filter(Boolean).join(' · ');

  return (
    <View
      {...viewProps}
      accessible
      accessibilityLabel={`${labels.question}: ${prompt}${showAnswer ? `. ${labels.answer}: ${answer}` : ''}`}
      style={styles.card}
      testID={testID}
    >
      {header ? (
        <View style={styles.header}>
          <View style={styles.chip}>
            <Text style={styles.chipText}>{header}</Text>
          </View>
        </View>
      ) : null}
      {isCode ? (
        <View style={styles.codeBlock}>
          <Text style={styles.code} selectable>
            {prompt}
          </Text>
        </View>
      ) : (
        <Text style={styles.prompt}>{prompt}</Text>
      )}
      {showAnswer ? (
        <>
          <View style={styles.divider} />
          {isCode ? (
            <View style={styles.codeBlock}>
              <Text style={styles.code} selectable>
                {answer}
              </Text>
            </View>
          ) : (
            <Text style={styles.answer}>{answer}</Text>
          )}
          {extra ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.extra}>{extra}</Text>
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
