import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import GameBoard from '../components/GameBoard';
import { getLevel, getTotalLevels } from '../data/levels';
import { COLORS } from '../constants/colors';

/**
 * GameScreen Component
 * 
 * WHAT: Main screen that manages the game state and displays the board
 * 
 * WHY useState Hook:
 * - Stores the current level number
 * - When level changes, React automatically re-renders
 * - Simple state management (no Redux needed for this game)
 * 
 * WHY SafeAreaView:
 * - Prevents content from going under iOS notch/status bar
 * - Works on Android too (no harm)
 * 
 * React Native Concepts:
 * - useState: Hook for managing component state
 * - Component composition: GameScreen contains GameBoard
 * - Conditional rendering: Shows level info
 */
export default function GameScreen() {
  /**
   * LEVEL 4: Level progression
   * 
   * WHY useState: Stores current level (starts at 1)
   * Now we can change levels when player completes one
   * 
   * [currentLevel, setCurrentLevel] = useState(1)
   *   currentLevel: current value
   *   setCurrentLevel: function to update value
   */
  const [currentLevel, setCurrentLevel] = useState(1);

  /**
   * LEVEL 2: paths state
   *
   * paths is an object where each key is a pairId (e.g. "red", "blue")
   * and the value is an array of cells that form the path:
   * {
   *   red:  [{ row, col }, { row, col }, ...],
   *   blue: [{ row, col }, { row, col }, ...],
   * }
   *
   * WHY keep this in GameScreen instead of GameBoard?
   * - GameScreen is the "owner" of game state
   * - GameBoard just displays whatever state it receives
   * - This makes it easier to add win-checking later
   */
  const [paths, setPaths] = useState({});
  
  /**
   * LEVEL 3: Win state
   * 
   * WHY useState: Tracks whether the level is completed
   * When true, shows win message modal
   */
  const [isLevelComplete, setIsLevelComplete] = useState(false);
  
  /**
   * LEVEL 5: Score tracking
   * 
   * WHY useState: Track player performance
   * - moves: Number of paths completed (lower is better)
   * - startTime: When level started (for timing)
   */
  const [moves, setMoves] = useState(0);
  const [startTime, setStartTime] = useState(Date.now());
  
  // Get level data
  const level = getLevel(currentLevel);

  // Callback from GameBoard when a path is completed
  const handlePathUpdate = (pairId, pathCells) => {
    setPaths((prev) => ({
      ...prev,
      [pairId]: pathCells,
    }));

    // LEVEL 5: Increment move counter when path is completed
    setMoves((prev) => prev + 1);
  };

  // Callback from GameBoard when a path needs to be cleared (broken by another path)
  const handlePathClear = (pairId) => {
    setPaths((prev) => {
      const newPaths = { ...prev };
      delete newPaths[pairId];
      return newPaths;
    });
  };

  /**
   * LEVEL 3: Reset level
   * 
   * WHY: Allows player to restart the level
   * Clears all paths and win state
   */
  const resetLevel = () => {
    setPaths({});
    setIsLevelComplete(false);
    // LEVEL 5: Reset score tracking
    setMoves(0);
    setStartTime(Date.now());
  };

  /**
   * LEVEL 4: Move to next level
   * 
   * WHY: Allows progression through levels
   * Resets paths and win state, increments level number
   * 
   * React Native Concept: State updates trigger re-renders
   */
  const goToNextLevel = () => {
    const totalLevels = getTotalLevels();
    if (currentLevel < totalLevels) {
      setCurrentLevel(currentLevel + 1);
      setPaths({});
      setIsLevelComplete(false);
      // LEVEL 5: Reset score for new level
      setMoves(0);
      setStartTime(Date.now());
    }
  };

  /**
   * LEVEL 4: Change level manually
   * 
   * WHY: Allows player to select any unlocked level
   * For now, all levels are unlocked (can add locking later)
   */
  const changeLevel = (levelNumber) => {
    const totalLevels = getTotalLevels();
    if (levelNumber >= 1 && levelNumber <= totalLevels) {
      setCurrentLevel(levelNumber);
      setPaths({});
      setIsLevelComplete(false);
      // LEVEL 5: Reset score for new level
      setMoves(0);
      setStartTime(Date.now());
    }
  };

  /**
   * LEVEL 4: Reset paths when level changes
   *
   * WHY useEffect: Runs side effect when currentLevel changes
   * Automatically clears paths when switching levels
   *
   * React Native Concept: useEffect with dependency array
   */
  useEffect(() => {
    setPaths({});
    setIsLevelComplete(false);
    // LEVEL 5: Reset score when level changes
    setMoves(0);
    setStartTime(Date.now());
  }, [currentLevel]);

  /**
   * LEVEL 3: Auto-check win condition when paths change
   *
   * WIN CONDITION: All matching dot pairs are connected
   * (No need to fill every cell - just connect the dots!)
   */
  useEffect(() => {
    if (!level || Object.keys(paths).length === 0) return;

    // Check that all dot pairs have completed paths
    const uniquePairIds = [...new Set(level.dots.map((d) => d.pairId))];
    const allPairsConnected = uniquePairIds.every(
      (pairId) => paths[pairId] && paths[pairId].length > 0
    );

    // Win condition: All pairs connected
    if (allPairsConnected) {
      setIsLevelComplete(true);
    }
  }, [paths, level]);
  
  /**
   * LEVEL 5: Calculate time elapsed
   * 
   * WHY: Show player how long they've been playing
   * Returns formatted time string
   */
  const getTimeElapsed = () => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // If level doesn't exist, show error
  if (!level) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Level not found!</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Dots Connector</Text>
        <View style={styles.levelInfo}>
          <Text style={styles.levelText}>Level {currentLevel} of {getTotalLevels()}</Text>
        </View>
        
        {/* LEVEL 5: Score Display */}
        <View style={styles.scoreContainer}>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>Moves:</Text>
            <Text style={styles.scoreValue}>{moves}</Text>
          </View>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>Time:</Text>
            <Text style={styles.scoreValue}>{getTimeElapsed()}</Text>
          </View>
        </View>
        
        {/* LEVEL 4: Level Selector */}
        <View style={styles.levelSelector}>
          {Array.from({ length: getTotalLevels() }, (_, i) => i + 1).map((levelNum) => (
            <TouchableOpacity
              key={levelNum}
              style={[
                styles.levelButton,
                currentLevel === levelNum && styles.levelButtonActive,
              ]}
              onPress={() => changeLevel(levelNum)}
            >
              <Text
                style={[
                  styles.levelButtonText,
                  currentLevel === levelNum && styles.levelButtonTextActive,
                ]}
              >
                {levelNum}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Game Board */}
      <GameBoard
        gridSize={level.gridSize}
        dots={level.dots}
        paths={paths}
        onPathUpdate={handlePathUpdate}
        onPathClear={handlePathClear}
      />

      {/* Instructions */}
      <View style={styles.instructions}>
        <Text style={styles.instructionText}>
          Drag from a dot to connect matching colors.
        </Text>
        <Text style={styles.instructionSubtext}>
          Paths cannot overlap.
        </Text>
      </View>

      {/* Reset Button */}
      <View style={styles.resetContainer}>
        <TouchableOpacity 
          style={styles.resetButton}
          onPress={resetLevel}
        >
          <Text style={styles.resetButtonText}>Reset Level</Text>
        </TouchableOpacity>
      </View>

      {/* LEVEL 4: Win Modal with Next Level */}
      <Modal
        visible={isLevelComplete}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.winTitle}>🎉 Level Complete! 🎉</Text>
            <Text style={styles.winMessage}>
              You connected all matching colors!
            </Text>
            {/* LEVEL 5: Show score in win modal */}
            <View style={styles.winStats}>
              <Text style={styles.winStatText}>Moves: {moves}</Text>
              <Text style={styles.winStatText}>Time: {getTimeElapsed()}</Text>
            </View>
            <View style={styles.modalButtons}>
              {currentLevel < getTotalLevels() ? (
                <>
                  <TouchableOpacity 
                    style={[styles.modalButton, styles.nextLevelButton]}
                    onPress={goToNextLevel}
                  >
                    <Text style={styles.modalButtonText}>Next Level</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.modalButton, styles.playAgainButton]}
                    onPress={resetLevel}
                  >
                    <Text style={styles.modalButtonText}>Play Again</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={styles.completedMessage}>
                    🏆 Congratulations! 🏆
                  </Text>
                  <Text style={styles.completedSubMessage}>
                    You completed all {getTotalLevels()} levels!
                  </Text>
                  <TouchableOpacity 
                    style={[styles.modalButton, styles.playAgainButton]}
                    onPress={() => changeLevel(1)}
                  >
                    <Text style={styles.modalButtonText}>Start Over</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.BACKGROUND,
  },
  header: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  levelInfo: {
    marginTop: 4,
  },
  levelText: {
    fontSize: 16,
    color: '#666',
  },
  // LEVEL 5: Score Display Styles
  scoreContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 20,
  },
  scoreItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scoreLabel: {
    fontSize: 14,
    color: '#999',
    fontWeight: '500',
  },
  scoreValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '700',
  },
  // LEVEL 4: Level Selector Styles
  levelSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
    gap: 8,
    flexWrap: 'wrap',
  },
  levelButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  levelButtonActive: {
    backgroundColor: '#4ECDC4',
    borderColor: '#333',
  },
  levelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  levelButtonTextActive: {
    color: '#FFFFFF',
  },
  instructions: {
    padding: 20,
    alignItems: 'center',
  },
  instructionText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 4,
  },
  instructionSubtext: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  errorText: {
    fontSize: 18,
    color: '#FF6B6B',
    textAlign: 'center',
    marginTop: 50,
  },
  resetContainer: {
    padding: 20,
    alignItems: 'center',
  },
  resetButton: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  resetButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // LEVEL 3: Win Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: '80%',
    maxWidth: 300,
  },
  winTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  winMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15,
    lineHeight: 22,
  },
  // LEVEL 5: Win Stats Styles
  winStats: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    marginBottom: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
  },
  winStatText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  modalButtons: {
    width: '100%',
    gap: 10,
  },
  modalButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
    minWidth: 150,
  },
  nextLevelButton: {
    backgroundColor: '#4ECDC4',
  },
  playAgainButton: {
    backgroundColor: '#95E1D3',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  completedMessage: {
    fontSize: 18,
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: 'bold',
  },
  completedSubMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
});

