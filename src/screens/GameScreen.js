import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import GameBoard from '../components/GameBoard';
import { getLevel, getTotalLevels } from '../data/levels';
import { COLORS } from '../constants/colors';

const STORAGE_KEYS = {
  CURRENT_LEVEL: '@DotsConnector:currentLevel',
  UNLOCKED_LEVELS: '@DotsConnector:unlockedLevels',
};

/**
 * GameScreen Component
 *
 * Features:
 * - Level progression with lock system
 * - Score tracking (moves and time)
 * - Win modal with next level option
 */
export default function GameScreen() {
  const [currentLevel, setCurrentLevel] = useState(1);
  const [paths, setPaths] = useState({});
  const [isLevelComplete, setIsLevelComplete] = useState(false);
  const [moves, setMoves] = useState(0);
  const [startTime, setStartTime] = useState(Date.now());
  const [isLoading, setIsLoading] = useState(true);

  // Track which levels are unlocked (level 1 is always unlocked)
  const [unlockedLevels, setUnlockedLevels] = useState([1]);

  const level = getLevel(currentLevel);

  // Load saved state on mount
  useEffect(() => {
    (async () => {
      try {
        const [savedLevel, savedUnlocked] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.CURRENT_LEVEL),
          AsyncStorage.getItem(STORAGE_KEYS.UNLOCKED_LEVELS),
        ]);
        if (savedLevel) {
          const level = parseInt(savedLevel, 10);
          if (level >= 1 && level <= getTotalLevels()) setCurrentLevel(level);
        }
        if (savedUnlocked) {
          const unlocked = JSON.parse(savedUnlocked);
          if (Array.isArray(unlocked)) setUnlockedLevels([...new Set([1, ...unlocked])].sort());
        }
      } catch (e) {
        console.error('Error loading state:', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // Save state when it changes
  useEffect(() => {
    if (!isLoading) {
      AsyncStorage.multiSet([
        [STORAGE_KEYS.CURRENT_LEVEL, currentLevel.toString()],
        [STORAGE_KEYS.UNLOCKED_LEVELS, JSON.stringify(unlockedLevels)],
      ]).catch((e) => console.error('Error saving state:', e));
    }
  }, [currentLevel, unlockedLevels, isLoading]);

  // Callback from GameBoard when a path is completed
  const handlePathUpdate = (pairId, pathCells) => {
    setPaths((prev) => ({
      ...prev,
      [pairId]: pathCells,
    }));
    setMoves((prev) => prev + 1);
  };

  // Callback from GameBoard when a path needs to be cleared
  const handlePathClear = (pairId) => {
    setPaths((prev) => {
      const newPaths = { ...prev };
      delete newPaths[pairId];
      return newPaths;
    });
  };

  const resetLevel = () => {
    setPaths({});
    setIsLevelComplete(false);
    setMoves(0);
    setStartTime(Date.now());
  };

  const goToNextLevel = () => {
    const totalLevels = getTotalLevels();
    if (currentLevel < totalLevels) {
      setCurrentLevel(currentLevel + 1);
      setPaths({});
      setIsLevelComplete(false);
      setMoves(0);
      setStartTime(Date.now());
    }
  };

  // Only allow changing to unlocked levels
  const changeLevel = (levelNumber) => {
    const totalLevels = getTotalLevels();
    if (levelNumber >= 1 && levelNumber <= totalLevels && unlockedLevels.includes(levelNumber)) {
      setCurrentLevel(levelNumber);
      setPaths({});
      setIsLevelComplete(false);
      setMoves(0);
      setStartTime(Date.now());
    }
  };

  // Check if a level is unlocked
  const isLevelUnlocked = (levelNumber) => {
    return unlockedLevels.includes(levelNumber);
  };

  useEffect(() => {
    setPaths({});
    setIsLevelComplete(false);
    setMoves(0);
    setStartTime(Date.now());
  }, [currentLevel]);

  // Check win condition and unlock next level
  useEffect(() => {
    if (!level || Object.keys(paths).length === 0) return;

    const uniquePairIds = [...new Set(level.dots.map((d) => d.pairId))];
    const allPairsConnected = uniquePairIds.every(
      (pairId) => paths[pairId] && paths[pairId].length > 0
    );

    if (allPairsConnected) {
      setIsLevelComplete(true);

      // Unlock the next level
      const nextLevel = currentLevel + 1;
      if (nextLevel <= getTotalLevels() && !unlockedLevels.includes(nextLevel)) {
        setUnlockedLevels((prev) => [...prev, nextLevel]);
      }
    }
  }, [paths, level, currentLevel, unlockedLevels]);

  const getTimeElapsed = () => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Show loading state while restoring saved data
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!level) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Level not found!</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Dots Connector</Text>
        <View style={styles.levelInfo}>
          <Text style={styles.levelText}>Level {currentLevel} of {getTotalLevels()}</Text>
        </View>

        {/* Score Display */}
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

        {/* Level Selector with Lock System */}
        <View style={styles.levelSelector}>
          {Array.from({ length: getTotalLevels() }, (_, i) => i + 1).map((levelNum) => {
            const unlocked = isLevelUnlocked(levelNum);
            const isActive = currentLevel === levelNum;

            return (
              <TouchableOpacity
                key={levelNum}
                style={[
                  styles.levelButton,
                  isActive && styles.levelButtonActive,
                  !unlocked && styles.levelButtonLocked,
                ]}
                onPress={() => unlocked && changeLevel(levelNum)}
                activeOpacity={unlocked ? 0.7 : 1}
              >
                {unlocked ? (
                  <Text
                    style={[
                      styles.levelButtonText,
                      isActive && styles.levelButtonTextActive,
                    ]}
                  >
                    {levelNum}
                  </Text>
                ) : (
                  <Text style={styles.lockIcon}>🔒</Text>
                )}
              </TouchableOpacity>
            );
          })}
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
        <TouchableOpacity style={styles.resetButton} onPress={resetLevel}>
          <Text style={styles.resetButtonText}>Reset Level</Text>
        </TouchableOpacity>
      </View>

      {/* Win Modal */}
      <Modal visible={isLevelComplete} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.winTitle}>Level Complete!</Text>
            <Text style={styles.winMessage}>
              You connected all matching colors!
            </Text>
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
                    Congratulations!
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
    paddingTop: 10,
    paddingBottom: 15,
    paddingHorizontal: 20,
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
  levelButtonLocked: {
    backgroundColor: '#F0F0F0',
    borderColor: '#DDD',
  },
  levelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  levelButtonTextActive: {
    color: '#FFFFFF',
  },
  lockIcon: {
    fontSize: 14,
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
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4ECDC4',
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
    color: '#4ECDC4',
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
  },
});
