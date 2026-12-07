import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * Writes the note to the cache directory (expo-file-system SDK 58 File/Paths
 * API) and opens the system share sheet (Obsidian, Files, mail…).
 * Returns the file URI. Never includes API keys (markdown comes from the domain export).
 */
export async function shareMarkdownFile(fileName: string, markdown: string, dialogTitle: string): Promise<string> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(markdown);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'text/markdown', dialogTitle });
  }
  return file.uri;
}
