import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';
import {
  NoteMeta,
  createNote,
  deleteNote,
  exportNote,
  importNote,
  listNotes,
  renameNote,
} from '../storage';
import { PromptModal } from '../components/PromptModal';

type Props = {
  onOpen: (note: NoteMeta) => void;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function HomeScreen({ onOpen }: Props) {
  const [notes, setNotes] = useState<NoteMeta[]>(() => listNotes());
  const [showCreate, setShowCreate] = useState(false);
  const [renameTarget, setRenameTarget] = useState<NoteMeta | null>(null);
  const [menuTarget, setMenuTarget] = useState<NoteMeta | null>(null);

  const refresh = useCallback(() => setNotes(listNotes()), []);

  const handleCreate = (title: string) => {
    setShowCreate(false);
    const clean = title.trim();
    if (!clean) return;
    try {
      const note = createNote(clean, `# ${clean}\n\n`);
      refresh();
      onOpen(note);
    } catch (e) {
      Alert.alert('Could not create note', (e as Error).message);
    }
  };

  const handleRename = async (title: string) => {
    const target = renameTarget;
    setRenameTarget(null);
    if (!target) return;
    try {
      await renameNote(target.name, title);
      refresh();
    } catch (e) {
      Alert.alert('Could not rename', (e as Error).message);
    }
  };

  const handleImport = async () => {
    try {
      const note = await importNote();
      if (note) {
        refresh();
        onOpen(note);
      }
    } catch (e) {
      Alert.alert('Import failed', (e as Error).message);
    }
  };

  const handleExport = async (note: NoteMeta) => {
    setMenuTarget(null);
    try {
      await exportNote(note.name);
    } catch (e) {
      Alert.alert('Export failed', (e as Error).message);
    }
  };

  const confirmDelete = (note: NoteMeta) => {
    setMenuTarget(null);
    Alert.alert('Delete note', `Delete "${note.title}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteNote(note.name);
          refresh();
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: NoteMeta }) => (
    <TouchableOpacity style={styles.row} onPress={() => onOpen(item)} activeOpacity={0.7}>
      <View style={styles.rowIcon}>
        <MaterialCommunityIcons name="language-markdown" size={24} color={colors.primary} />
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.rowSub}>{formatSize(item.size)} · Markdown</Text>
      </View>
      <TouchableOpacity
        style={styles.kebab}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        onPress={() => setMenuTarget(item)}
      >
        <MaterialCommunityIcons name="dots-vertical" size={22} color={colors.textDim} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>Markdown Studio</Text>
          <Text style={styles.appSub}>
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.iconBtn} onPress={handleImport} accessibilityLabel="Import">
            <MaterialCommunityIcons name="tray-arrow-down" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn, styles.newBtn]}
            onPress={() => setShowCreate(true)}
            accessibilityLabel="New note"
          >
            <MaterialCommunityIcons name="plus" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={notes}
        keyExtractor={(item) => item.name}
        renderItem={renderItem}
        contentContainerStyle={notes.length === 0 ? styles.emptyWrap : styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialCommunityIcons name="note-text-outline" size={56} color={colors.textFaint} />
            <Text style={styles.emptyTitle}>No notes yet</Text>
            <Text style={styles.emptyText}>Tap + to write your first markdown note.</Text>
          </View>
        }
      />

      <PromptModal
        visible={showCreate}
        title="New note"
        placeholder="Note title"
        confirmLabel="Create"
        onCancel={() => setShowCreate(false)}
        onSubmit={handleCreate}
      />

      <PromptModal
        visible={renameTarget !== null}
        title="Rename note"
        placeholder="Note title"
        initialValue={renameTarget?.title ?? ''}
        confirmLabel="Rename"
        onCancel={() => setRenameTarget(null)}
        onSubmit={handleRename}
      />

      <Modal
        visible={menuTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuTarget(null)}
      >
        <TouchableOpacity
          style={styles.sheetBackdrop}
          activeOpacity={1}
          onPress={() => setMenuTarget(null)}
        >
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle} numberOfLines={1}>
              {menuTarget?.title}
            </Text>
            <SheetItem
              icon="pencil"
              label="Rename"
              onPress={() => {
                const t = menuTarget;
                setMenuTarget(null);
                setRenameTarget(t);
              }}
            />
            <SheetItem
              icon="export-variant"
              label="Export / Share"
              onPress={() => menuTarget && handleExport(menuTarget)}
            />
            <SheetItem
              icon="trash-can-outline"
              label="Delete"
              danger
              onPress={() => menuTarget && confirmDelete(menuTarget)}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

function SheetItem({
  icon,
  label,
  onPress,
  danger,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.sheetItem} onPress={onPress} activeOpacity={0.7}>
      <MaterialCommunityIcons
        name={icon}
        size={22}
        color={danger ? colors.danger : colors.text}
      />
      <Text style={[styles.sheetItemText, danger && { color: colors.danger }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  appName: { color: colors.text, fontSize: 24, fontWeight: '800' },
  appSub: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: spacing.sm },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  newBtn: { backgroundColor: colors.primary, borderColor: colors.primary },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  rowBody: { flex: 1 },
  rowTitle: { color: colors.text, fontSize: 16, fontWeight: '600' },
  rowSub: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  kebab: { padding: 4 },
  emptyWrap: { flexGrow: 1, justifyContent: 'center' },
  empty: { alignItems: 'center', paddingHorizontal: spacing.xl },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: spacing.md },
  emptyText: { color: colors.textDim, fontSize: 14, marginTop: 6, textAlign: 'center' },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  sheetTitle: {
    color: colors.textDim,
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
  },
  sheetItemText: { color: colors.text, fontSize: 16, fontWeight: '500' },
});
