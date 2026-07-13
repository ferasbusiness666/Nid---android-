import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

const NOTES_DIRNAME = 'notes';

export type NoteMeta = {
  /** File name including the .md extension, e.g. "My note.md" */
  name: string;
  /** Display title without extension */
  title: string;
  /** Size in bytes */
  size: number;
  /** file:// uri */
  uri: string;
};

/** Returns the notes directory, creating it if needed. */
export function notesDir(): Directory {
  const dir = new Directory(Paths.document, NOTES_DIRNAME);
  if (!dir.exists) {
    dir.create({ intermediates: true });
  }
  return dir;
}

/** Turns a user-entered title into a safe .md file name. */
export function safeFileName(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[/\\:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .slice(0, 120);
  const base = cleaned.length > 0 ? cleaned : 'Untitled';
  return base.toLowerCase().endsWith('.md') ? base : `${base}.md`;
}

function titleFromName(name: string): string {
  return name.replace(/\.md$/i, '');
}

/** Lists all markdown notes in app-private storage. */
export function listNotes(): NoteMeta[] {
  const dir = notesDir();
  const items = dir.list();
  const notes = items.filter(
    (item): item is File => item instanceof File && item.name.toLowerCase().endsWith('.md')
  );
  return notes
    .map((f) => ({
      name: f.name,
      title: titleFromName(f.name),
      size: f.size ?? 0,
      uri: f.uri,
    }))
    .sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
}

export function noteExists(title: string): boolean {
  const file = new File(notesDir(), safeFileName(title));
  return file.exists;
}

/** Creates a new note file. Throws if a note with the same name already exists. */
export function createNote(title: string, content = ''): NoteMeta {
  const dir = notesDir();
  const file = new File(dir, safeFileName(title));
  if (file.exists) {
    throw new Error('A note with that name already exists.');
  }
  file.create();
  file.write(content);
  return { name: file.name, title: titleFromName(file.name), size: file.size ?? 0, uri: file.uri };
}

/** Reads the full text of a note by file name. */
export async function readNote(name: string): Promise<string> {
  const file = new File(notesDir(), name);
  if (!file.exists) return '';
  return file.text();
}

/** Overwrites (or creates) a note's content. */
export function writeNote(name: string, content: string): void {
  const file = new File(notesDir(), name);
  if (!file.exists) file.create();
  file.write(content);
}

export function deleteNote(name: string): void {
  const file = new File(notesDir(), name);
  if (file.exists) file.delete();
}

/** Renames a note. Returns the new file name. Throws on name collision. */
export async function renameNote(oldName: string, newTitle: string): Promise<string> {
  const dir = notesDir();
  const oldFile = new File(dir, oldName);
  const newName = safeFileName(newTitle);
  if (newName === oldName) return oldName;
  const target = new File(dir, newName);
  if (target.exists) {
    throw new Error('A note with that name already exists.');
  }
  await oldFile.move(target);
  return newName;
}

/**
 * Exports a note through the system share sheet (save to Files/Drive, send to
 * another app, etc.). Copies to the cache directory first so the OS share
 * provider can read it.
 */
export async function exportNote(name: string): Promise<void> {
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Sharing is not available on this device.');
  }
  const src = new File(notesDir(), name);
  if (!src.exists) throw new Error('Note not found.');
  const tmp = new File(Paths.cache, name);
  if (tmp.exists) tmp.delete();
  await src.copy(tmp);
  await Sharing.shareAsync(tmp.uri, {
    mimeType: 'text/markdown',
    dialogTitle: 'Export note',
    UTI: 'net.daringfireball.markdown',
  });
}

/** Returns a title that does not collide with an existing note. */
function uniqueTitle(base: string): string {
  let title = base;
  let n = 1;
  while (noteExists(title)) {
    title = `${base} (${n++})`;
  }
  return title;
}

/**
 * Imports a markdown/text file from the device into app-private storage.
 * Returns the created note, or null if the user cancelled.
 */
export async function importNote(): Promise<NoteMeta | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['text/markdown', 'text/plain', 'application/octet-stream', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }
  const asset = result.assets[0];
  const picked = new File(asset.uri);
  const content = await picked.text();
  const rawBase = (asset.name ?? 'Imported').replace(/\.(md|markdown|txt)$/i, '');
  const title = uniqueTitle(rawBase.trim() || 'Imported');
  return createNote(title, content);
}

