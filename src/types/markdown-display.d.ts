declare module 'react-native-markdown-display' {
  import * as React from 'react';
  import { StyleProp, TextStyle, ViewStyle } from 'react-native';

  export interface MarkdownProps {
    children?: React.ReactNode;
    style?: { [key: string]: StyleProp<TextStyle> | StyleProp<ViewStyle> };
    mergeStyle?: boolean;
    rules?: Record<string, unknown>;
    onLinkPress?: (url: string) => boolean;
    debugPrintTree?: boolean;
  }

  const Markdown: React.FC<MarkdownProps>;
  export default Markdown;
}
