import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * File IO boundary shared by skills (SKILL.md) and backup (JSON).
 * Kept in one module so tests mock it instead of native modules.
 */

export interface PickedTextFile {
  readonly name: string;
  readonly text: string;
}

/** Opens the system document picker and reads the chosen file as UTF-8 text. Returns null when cancelled. */
export async function pickTextFile(options: { readonly mimeTypes: readonly string[] }): Promise<PickedTextFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [...options.mimeTypes],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  const text = await new File(asset.uri).text();
  return { name: asset.name, text };
}

/** Writes `content` to a cache file and opens the system share sheet. */
export async function shareTextFile(options: {
  readonly fileName: string;
  readonly content: string;
  readonly mimeType: string;
  readonly uti?: string;
  readonly dialogTitle?: string;
}): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Udostępnianie plików nie jest dostępne na tym urządzeniu.');
  }
  const file = new File(Paths.cache, options.fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(options.content);
  await Sharing.shareAsync(file.uri, {
    mimeType: options.mimeType,
    UTI: options.uti,
    dialogTitle: options.dialogTitle,
  });
}

/** Safe file-name fragment (ASCII letters, digits, dashes). */
export function safeFileName(value: string): string {
  const cleaned = value
    .normalize('NFKD')
    .replace(/[^\w-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  return cleaned || 'plik';
}
