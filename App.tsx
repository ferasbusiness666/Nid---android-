import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { HomeScreen } from './src/screens/HomeScreen';
import { EditorScreen } from './src/screens/EditorScreen';
import { NoteMeta } from './src/storage';
import { colors } from './src/theme';

export default function App() {
  const [active, setActive] = useState<NoteMeta | null>(null);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.root}>
          {active ? (
            <EditorScreen
              key={active.name}
              note={active}
              onBack={() => setActive(null)}
              onRenamed={(newName, newTitle) =>
                setActive((prev) =>
                  prev ? { ...prev, name: newName, title: newTitle } : prev
                )
              }
            />
          ) : (
            <HomeScreen onOpen={setActive} />
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  root: { flex: 1, backgroundColor: colors.bg },
});
