import React from 'react';
import { View, StyleSheet } from 'react-native';

/**
 * Dot Component
 * 
 * WHAT: A colored circular dot that represents a connection point
 * 
 * WHY Functional Component: 
 * - Simpler syntax than class components
 * - Better performance (React optimizes them)
 * - Modern React best practice
 * 
 * WHY Props:
 * - Makes component reusable (can render different colored dots)
 * - Follows React's "data flows down" principle
 * 
 * React Native Concepts:
 * - View: Basic container component (like <div> in web)
 * - StyleSheet: Performance-optimized styling (better than inline styles)
 * - borderRadius: Creates circular shape (50% = perfect circle)
 */
export default function Dot({ color, size = 40 }) {
  return (
    <View 
      style={[
        styles.dot, 
        { 
          backgroundColor: color, 
          width: size, 
          height: size,
          borderRadius: size / 2, // Makes it circular
        }
      ]} 
    />
  );
}

/**
 * WHY StyleSheet.create():
 * - Creates styles once, reuses them (better performance)
 * - Validates style properties at creation time
 * - Separates styles from logic (cleaner code)
 */
const styles = StyleSheet.create({
  dot: {
    // Base styles applied to all dots
    // Dynamic styles (color, size) are added via inline style prop
  },
});

