import { useLocalSearchParams } from 'expo-router';

import { ReviewScreen } from '@/features/flashcards/ReviewScreen';

export default function FlashcardReviewRoute() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>();
  return <ReviewScreen key={deckId ?? 'all'} deckId={deckId ? String(deckId) : undefined} />;
}
