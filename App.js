import React from 'react';
import { StatusBar } from 'expo-status-bar';
import GameScreen from './src/screens/GameScreen';

/**
 * App Component
 * 
 * WHAT: Root component of the application
 * 
 * WHY: This is the entry point that React Native looks for
 * - index.js imports App.js
 * - App.js renders GameScreen
 * - GameScreen renders GameBoard
 * - This creates the component tree
 * 
 * React Native Concepts:
 * - Component tree: App → GameScreen → GameBoard → Dot
 * - StatusBar: Controls the status bar appearance (iOS/Android)
 */
export default function App() {
  return (
    <>
      <GameScreen />
      <StatusBar style="auto" />
    </>
  );
}
