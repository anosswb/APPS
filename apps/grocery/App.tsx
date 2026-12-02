import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

// Placeholder shell. The real screens come in the next step.
export default function App() {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Snag</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0C1712' },
  title: { color: '#F1EBDD', fontSize: 32 },
});
