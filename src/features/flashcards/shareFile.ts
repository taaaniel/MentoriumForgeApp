import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { FlashcardExportFile } from '@/domain';

/**
 * Writes an exported flashcard file to the cache directory (expo-file-system SDK 58 File/Paths API)
 * and opens the system share sheet. One-way export, not a sync. Returns the file URI.
 */
export async function shareExportFile(file: FlashcardExportFile, dialogTitle: string): Promise<string> {
  const target = new File(Paths.cache, file.fileName);
  if (target.exists) target.delete();
  target.create();
  await target.write(file.content);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(target.uri, { mimeType: file.mimeType, dialogTitle });
  }
  return target.uri;
}
