import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import {
  EditResult,
  Selection,
  insertCodeBlock,
  insertLink,
  numberedList,
  toggleLinePrefix,
  wrapInline,
} from '../formatting';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

type Action = {
  key: string;
  icon: IconName;
  label: string;
  run: (text: string, sel: Selection) => EditResult;
};

const ACTIONS: Action[] = [
  { key: 'h1', icon: 'format-header-1', label: 'H1', run: (t, s) => toggleLinePrefix(t, s, '# ') },
  { key: 'h2', icon: 'format-header-2', label: 'H2', run: (t, s) => toggleLinePrefix(t, s, '## ') },
  { key: 'h3', icon: 'format-header-3', label: 'H3', run: (t, s) => toggleLinePrefix(t, s, '### ') },
  { key: 'bold', icon: 'format-bold', label: 'Bold', run: (t, s) => wrapInline(t, s, '**', 'bold') },
  { key: 'italic', icon: 'format-italic', label: 'Italic', run: (t, s) => wrapInline(t, s, '*', 'italic') },
  { key: 'strike', icon: 'format-strikethrough', label: 'Strike', run: (t, s) => wrapInline(t, s, '~~', 'text') },
  { key: 'code', icon: 'code-tags', label: 'Code', run: (t, s) => wrapInline(t, s, '`', 'code') },
  { key: 'codeblock', icon: 'code-braces', label: 'Block', run: insertCodeBlock },
  { key: 'quote', icon: 'format-quote-close', label: 'Quote', run: (t, s) => toggleLinePrefix(t, s, '> ') },
  { key: 'bullet', icon: 'format-list-bulleted', label: 'List', run: (t, s) => toggleLinePrefix(t, s, '- ') },
  { key: 'numbered', icon: 'format-list-numbered', label: 'Numbered', run: numberedList },
  { key: 'checkbox', icon: 'checkbox-marked-outline', label: 'Task', run: (t, s) => toggleLinePrefix(t, s, '- [ ] ') },
  { key: 'link', icon: 'link-variant', label: 'Link', run: insertLink },
];

type Props = {
  text: string;
  selection: Selection;
  onApply: (result: EditResult) => void;
};

export function Toolbar({ text, selection, onApply }: Props) {
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={styles.row}
      >
        {ACTIONS.map((action) => (
          <TouchableOpacity
            key={action.key}
            style={styles.btn}
            accessibilityLabel={action.label}
            onPress={() => onApply(action.run(text, selection))}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name={action.icon} size={20} color={colors.text} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  row: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
  },
  btn: {
    width: 42,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
