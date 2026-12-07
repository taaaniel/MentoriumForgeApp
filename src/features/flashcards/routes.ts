import type { Href } from 'expo-router';

const href = (path: string): Href => path as Href;

export const flashcardRoutes = {
  home: () => href('/flashcards'),
  review: (deckId?: string) => href(deckId ? `/flashcards/review?deckId=${encodeURIComponent(deckId)}` : '/flashcards/review'),
  edit: (id?: string, deckId?: string) =>
    href(id ? `/flashcards/edit?id=${encodeURIComponent(id)}` : deckId ? `/flashcards/edit?deckId=${encodeURIComponent(deckId)}` : '/flashcards/edit'),
};
