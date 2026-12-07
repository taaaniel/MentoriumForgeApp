import { useLocalSearchParams } from 'expo-router';

import { EditFlashcardScreen } from '@/features/flashcards/EditFlashcardScreen';

export default function FlashcardEditRoute() {
  const { id, deckId } = useLocalSearchParams<{ id?: string; deckId?: string }>();
  return <EditFlashcardScreen key={id ?? 'new'} id={id ? String(id) : undefined} deckId={deckId ? String(deckId) : undefined} />;
}
