import { useMemo } from 'react';

import { useAppServices } from '@/app-services';
import { createFlashcardService, systemClock, type FlashcardService } from '@/domain';

/** FlashcardService over the app repositories (not part of app-services yet). */
export function useFlashcardService(): FlashcardService {
  const { repos } = useAppServices();
  return useMemo(() => createFlashcardService(repos, { clock: systemClock }), [repos]);
}
