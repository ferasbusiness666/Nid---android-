import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Markdown from 'react-native-markdown-display';
import { colors, radius, spacing } from '../theme';
import { markdownStyles } from '../markdownStyles';
import { Toolbar } from '../components/Toolbar';
import { PromptModal } from '../components/PromptModal';
import { Selection } from '../formatting';
import { NoteMeta, exportNote, readNote, renameNote, writeNote } from '../storage';

type Props = {
  note: NoteMeta;
  onBack: () => void;
  onRenamed: (newName: string, newTitle: string) => void;
};

type SaveState = 'saved' | 'saving' | 'dirty';

export function EditorScreen({ note, onBack, onRenamed }: Props) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [selection, setSelection] = useState<Selection>({ start: 0, end: 0 });
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [showRename, setShowRename] = useState(false);

  const inputRef = useRef<TextInput>(null);
  const fileNameRef = useRef(note.name);
  const contentRef = useRef('');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadedRef = useRef(false);

  // Load file contents once.
  useEffect(() => {
    let active = true;
    readNote(note.name).then((text) => {
      if (!active) return;
      setContent(text);
      contentRef.current = text;
      setLoading(false);
      loadedRef.current = true;
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flushSave = useCallback(() => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    writeNote(fileNameRef.current, contentRef.current);
    setSaveState('saved');
  }, []);

  // Debounced autosave whenever content changes.
  useEffect(() => {
    if (!loadedRef.current) return;
    contentRef.current = content;
    setSaveState('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      writeNote(fileNameRef.current, contentRef.current);
      setSaveState('saved');
    }, 600);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [content]);

  const handleBack = () => {
    flushSave();
    onBack();
  };

  const handleApply = (result: { text: string; selection: Selection }) => {
    setContent(result.text);
    setSelection(result.selection);
    // Re-focus so the new selection is visible.
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleRename = async (title: string) => {
    setShowRename(false);
    const clean = title.trim();
    if (!clean) return;
    try {
      flushSave();
      const newName = await renameNote(fileNameRef.current, clean);
      fileNameRef.current = newName;
      onRenamed(newName, newName.replace(/\.md$/i, ''));
    } catch (e) {
      Alert.alert('Could not rename', (e as Error).message);
    }
  };

  const handleExport = async () => {
    flushSave();
    try {
      await exportNote(fileNameRef.current);
    } catch (e) {
      Alert.alert('Export failed', (e as Error).message);
    }
  };

  const title = fileNameRef.current.replace(/\.md$/i, '');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={handleBack} accessibilityLabel="Back">
          <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.titleWrap}
          onPress={() => setShowRename(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <SaveBadge state={saveState} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => setMode(mode === 'edit' ? 'preview' : 'edit')}
          accessibilityLabel={mode === 'edit' ? 'Preview' : 'Edit'}
        >
          <MaterialCommunityIcons
            name={mode === 'edit' ? 'eye-outline' : 'pencil-outline'}
            size={22}
            color={colors.text}
          />
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerBtn} onPress={handleExport} accessibilityLabel="Export">
          <MaterialCommunityIcons name="export-variant" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
          {mode === 'edit' ? (
            <>
              <TextInput
                ref={inputRef}
                style={styles.editor}
                value={content}
                onChangeText={setContent}
                selection={selection}
                onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
                multiline
                autoCapitalize="sentences"
                autoCorrect
                textAlignVertical="top"
                placeholder="Start writing markdown…"
                placeholderTextColor={colors.textFaint}
                selectionColor={colors.primary}
                scrollEnabled
              />
              <Toolbar text={content} selection={selection} onApply={handleApply} />
            </>
          ) : (
            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.previewContent}
              keyboardShouldPersistTaps="handled"
            >
              {content.trim().length === 0 ? (
                <Text style={styles.previewEmpty}>Nothing to preview yet.</Text>
              ) : (
                <Markdown style={markdownStyles}>{content}</Markdown>
              )}
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      )}

      <PromptModal
        visible={showRename}
        title="Rename note"
        placeholder="Note title"
        initialValue={title}
        confirmLabel="Rename"
        onCancel={() => setShowRename(false)}
        onSubmit={handleRename}
      />
    </View>
  );
}

function SaveBadge({ state }: { state: SaveState }) {
  const label = state === 'saved' ? 'Saved' : state === 'saving' ? 'Saving…' : 'Unsaved';
  const color = state === 'saved' ? colors.success : colors.textDim;
  return (
    <View style={styles.saveBadge}>
      <View style={[styles.saveDot, { backgroundColor: color }]} />
      <Text style={[styles.saveText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: { flex: 1, paddingHorizontal: spacing.xs },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  saveBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  saveDot: { width: 7, height: 7, borderRadius: 4 },
  saveText: { fontSize: 11, fontWeight: '600' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  editor: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    lineHeight: 24,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  previewContent: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  previewEmpty: { color: colors.textFaint, fontSize: 15, fontStyle: 'italic' },
});
