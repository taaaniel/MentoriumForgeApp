import { router } from 'expo-router';
import { Alert, Text, View } from 'react-native';

import { Button, Chip, ErrorMessage, Input, Skeleton, useTheme } from '@/design-system';
import { deckPath, type FlashcardType } from '@/domain';

import { Screen, TopBar } from '../conversation/ui/ScreenLayout';
import { getFlashcardScreenStyles } from './flashcardScreens.styles';
import { flashcardRoutes } from './routes';
import { flashcardStrings as t } from './strings';
import { useEditFlashcard } from './useEditFlashcard';

const TYPES: readonly FlashcardType[] = ['basic', 'reversed', 'cloze', 'code'];

/** `/flashcards/edit?id=&deckId=` — create or edit a card (pending design: built from Input, Chip, Button). */
export function EditFlashcardScreen({ id, deckId }: { readonly id?: string; readonly deckId?: string }) {
  const theme = useTheme();
  const styles = getFlashcardScreenStyles(theme);
  const ed = useEditFlashcard(id, deckId);
  const { form } = ed;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(flashcardRoutes.home()));
  const header = <TopBar title={ed.isEdit ? t.editTitle : t.newTitle} onBack={goBack} backLabel={t.back} />;

  const submit = async (allowDuplicate: boolean) => {
    if (await ed.save(allowDuplicate)) goBack();
  };
  const confirmDelete = () =>
    Alert.alert(t.deleteConfirmTitle, t.deleteConfirmBody, [
      { text: t.cancel, style: 'cancel' },
      { text: t.deleteCard, style: 'destructive', onPress: async () => ((await ed.remove()) ? goBack() : undefined) },
    ]);

  if (ed.loading) {
    return (
      <Screen header={header}>
        <Skeleton label={t.loading} fullWidth />
      </Screen>
    );
  }

  const cloze = form.type === 'cloze';
  return (
    <Screen header={header}>
      <Text style={styles.muted}>{t.type}</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {TYPES.map((type) => (
          <Chip key={type} label={t.types[type]} selected={form.type === type} onPress={() => ed.update({ type })} />
        ))}
      </View>
      <Input label={cloze ? t.frontCloze : t.front} helperText={cloze ? t.frontClozeHelp : undefined} value={form.front} onChangeText={(front) => ed.update({ front })} multiline testID="card-front" />
      <Input label={cloze ? t.backCloze : t.back_} value={form.back} onChangeText={(back) => ed.update({ back })} multiline testID="card-back" />
      {form.type === 'code' ? <Input label={t.codeLanguage} value={form.codeLanguage} onChangeText={(codeLanguage) => ed.update({ codeLanguage })} autoCapitalize="none" /> : null}
      <Input label={t.tags} value={form.tags} onChangeText={(tags) => ed.update({ tags })} autoCapitalize="none" />
      <Text style={styles.muted}>{t.deck}</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {ed.decks.map((deck) => (
          <Chip key={deck.id} label={deckPath(deck.id, ed.decks)} selected={form.deckId === deck.id} onPress={() => ed.update({ deckId: deck.id })} />
        ))}
      </View>
      {ed.error ? <ErrorMessage title={t.actionErrorTitle} description={ed.error} /> : null}
      {ed.duplicate ? (
        <ErrorMessage
          title={t.duplicateTitle}
          description={t.duplicateBody(ed.duplicate.front)}
          action={{ label: t.saveAnyway, kind: 'outline', onPress: () => void submit(true) }}
        />
      ) : null}
      <Button label={t.save} fullWidth disabled={!form.deckId} loading={ed.saving} onPress={() => void submit(false)} testID="card-save" />
      {ed.isEdit ? <Button label={t.deleteCard} kind="destructive" fullWidth disabled={ed.saving || !form.deckId} onPress={confirmDelete} /> : null}
    </Screen>
  );
}
