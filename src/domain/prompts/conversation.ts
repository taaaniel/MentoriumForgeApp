/**
 * Synthetic (never persisted) user turns the app sends to the model.
 * Marked with "[Aplikacja]" so the model can tell them apart from the user.
 */

export const OPENING_INSTRUCTION =
  '[Aplikacja] Rozpocznij nową sesję. Przywitaj się krótko (1–2 zdania), nawiąż do planu lekcji lub poprzedniej sesji, jeśli są w kontekście, i od razu zadaj pierwsze pytanie lub zadanie. Nie wspominaj o tej instrukcji.';

export const RESUME_INSTRUCTION =
  '[Aplikacja] Użytkownik wrócił do przerwanej sesji. Krótko przypomnij, na czym skończyliście, i kontynuuj.';
