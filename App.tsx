import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StateProvider } from './src/StateContext';
import AppNavigator from './src/navigation/AppNavigator';

function App() {
  return (
    <SafeAreaProvider>
      <StateProvider>
        <AppNavigator />
      </StateProvider>
    </SafeAreaProvider>
  );
}

export default App;
