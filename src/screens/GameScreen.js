import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GameBoard from '../components/GameBoard';
import { generateLevel, calculatePerformanceScore, getDifficultyLabel } from '../ai/LevelGenerator';
import { COLORS } from '../constants/colors';
import SoundManager from '../utils/SoundManager';

const STORAGE_KEYS = {
  CURRENT_LEVEL: '@DotsConnector:currentLevel',
  HIGHEST_LEVEL: '@DotsConnector:highestLevel',
  PERFORMANCE_SCORE: '@DotsConnector:performanceScore',
  CACHED_LEVELS: '@DotsConnector:cachedLevels',
};

/**
 * GameScreen Component
 *
 * Features:
 * - AI-generated infinite levels
 * - Adaptive difficulty based on performance
 * - Level progression (no fixed total)
 */
export default function GameScreen() {
  const [currentLevel, setCurrentLevel] = useState(1);
  const [highestLevel, setHighestLevel] = useState(1);
  const [paths, setPaths] = useState({});
  const [isLevelComplete, setIsLevelComplete] = useState(false);
  const [moves, setMoves] = useState(0);
  const [startTime, setStartTime] = useState(Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [performanceScore, setPerformanceScore] = useState(50); // 0-100
  const [cachedLevels, setCachedLevels] = useState({}); // Cache generated levels
  const [soundEnabled, setSoundEnabled] = useState(true); // Sound toggle

  // Initialize sound manager
  useEffect(() => {
    SoundManager.init().then(() => {
      setSoundEnabled(SoundManager.getEnabled());
    });
  }, []);

  // Generate or retrieve cached level
  const level = useMemo(() => {
    if (cachedLevels[currentLevel]) {
      return cachedLevels[currentLevel];
    }
    // Generate new level
    const newLevel = generateLevel(currentLevel, performanceScore);
    return newLevel;
  }, [currentLevel, cachedLevels, performanceScore]);

  // Cache newly generated level
  useEffect(() => {
    if (level && !cachedLevels[currentLevel]) {
      setCachedLevels((prev) => ({
        ...prev,
        [currentLevel]: level,
      }));
    }
  }, [level, currentLevel, cachedLevels]);

  // Load saved state on mount
  useEffect(() => {
    (async () => {
      try {
        const [savedLevel, savedHighest, savedPerformance, savedCache] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.CURRENT_LEVEL),
          AsyncStorage.getItem(STORAGE_KEYS.HIGHEST_LEVEL),
          AsyncStorage.getItem(STORAGE_KEYS.PERFORMANCE_SCORE),
          AsyncStorage.getItem(STORAGE_KEYS.CACHED_LEVELS),
        ]);

        if (savedLevel) {
          const lvl = parseInt(savedLevel, 10);
          if (lvl >= 1) setCurrentLevel(lvl);
        }
        if (savedHighest) {
          const highest = parseInt(savedHighest, 10);
          if (highest >= 1) setHighestLevel(highest);
        }
        if (savedPerformance) {
          const perf = parseInt(savedPerformance, 10);
          if (perf >= 0 && perf <= 100) setPerformanceScore(perf);
        }
        if (savedCache) {
          const cache = JSON.parse(savedCache);
          if (typeof cache === 'object') setCachedLevels(cache);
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
      // Only cache first 20 levels to avoid storage bloat
      const cacheToSave = {};
      Object.keys(cachedLevels)
        .map(Number)
        .sort((a, b) => a - b)
        .slice(0, 20)
        .forEach((key) => {
          cacheToSave[key] = cachedLevels[key];
        });

      AsyncStorage.multiSet([
        [STORAGE_KEYS.CURRENT_LEVEL, currentLevel.toString()],
        [STORAGE_KEYS.HIGHEST_LEVEL, highestLevel.toString()],
        [STORAGE_KEYS.PERFORMANCE_SCORE, performanceScore.toString()],
        [STORAGE_KEYS.CACHED_LEVELS, JSON.stringify(cacheToSave)],
      ]).catch((e) => console.error('Error saving state:', e));
    }
  }, [currentLevel, highestLevel, performanceScore, cachedLevels, isLoading]);

  // Callback from GameBoard when a path is completed
  const handlePathUpdate = useCallback((pairId, pathCells) => {
    setPaths((prev) => ({
      ...prev,
      [pairId]: pathCells,
    }));
    setMoves((prev) => prev + 1);
  }, []);

  // Callback from GameBoard when a path needs to be cleared
  const handlePathClear = useCallback((pairId) => {
    setPaths((prev) => {
      const newPaths = { ...prev };
      delete newPaths[pairId];
      return newPaths;
    });
  }, []);

  const resetLevel = useCallback(() => {
    setPaths({});
    setIsLevelComplete(false);
    setMoves(0);
    setStartTime(Date.now());
  }, []);

  const goToNextLevel = useCallback(() => {
    const nextLevel = currentLevel + 1;
    setCurrentLevel(nextLevel);
    if (nextLevel > highestLevel) {
      setHighestLevel(nextLevel);
    }
    setPaths({});
    setIsLevelComplete(false);
    setMoves(0);
    setStartTime(Date.now());
  }, [currentLevel, highestLevel]);

  // Toggle haptics on/off
  const toggleSound = useCallback(async () => {
    const newState = await SoundManager.toggle();
    setSoundEnabled(newState);
  }, []);

  // Change to a previously completed level
  const changeLevel = useCallback((levelNumber) => {
    if (levelNumber >= 1 && levelNumber <= highestLevel) {
      setCurrentLevel(levelNumber);
      setPaths({});
      setIsLevelComplete(false);
      setMoves(0);
      setStartTime(Date.now());
    }
  }, [highestLevel]);

  // Reset when level changes
  useEffect(() => {
    setPaths({});
    setIsLevelComplete(false);
    setMoves(0);
    setStartTime(Date.now());
  }, [currentLevel]);

  // Check win condition and calculate performance
  useEffect(() => {
    if (!level || Object.keys(paths).length === 0) return;

    const uniquePairIds = [...new Set(level.dots.map((d) => d.pairId))];
    const allPairsConnected = uniquePairIds.every(
      (pairId) => paths[pairId] && paths[pairId].length > 0
    );

    if (allPairsConnected && !isLevelComplete) {
      setIsLevelComplete(true);
      SoundManager.playWin(); // Play win sound

      // Calculate performance and update for adaptive difficulty
      const timeTaken = Math.floor((Date.now() - startTime) / 1000);
      const newPerformance = calculatePerformanceScore(
        timeTaken,
        moves,
        uniquePairIds.length,
        level.gridSize
      );

      // Smoothly adjust performance score (weighted average)
      setPerformanceScore((prev) => Math.round(prev * 0.7 + newPerformance * 0.3));

      // Update highest level
      if (currentLevel >= highestLevel) {
        setHighestLevel(currentLevel + 1);
      }
    }
  }, [paths, level, currentLevel, highestLevel, isLevelComplete, startTime, moves]);

  const getTimeElapsed = useCallback(() => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, [startTime]);

  // Show loading state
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
        <Text style={styles.errorText}>Failed to generate level</Text>
      </SafeAreaView>
    );
  }

  // Generate level buttons (only show up to highest level, max 10 visible)
  const visibleLevels = [];
  const startFrom = Math.max(1, highestLevel - 9);
  for (let i = startFrom; i <= highestLevel; i++) {
    visibleLevels.push(i);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Dots Connector</Text>
          <TouchableOpacity style={styles.soundButton} onPress={toggleSound}>
            <MaterialCommunityIcons
              name={soundEnabled ? 'vibrate' : 'vibrate-off'}
              size={24}
              color="#333"
            />
          </TouchableOpacity>
        </View>
        <View style={styles.levelInfo}>
          <Text style={styles.levelText}>Level {currentLevel}</Text>
          <Text style={styles.difficultyText}>
            {getDifficultyLabel(level.difficulty)}
          </Text>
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

        {/* Level Selector - Only shows completed levels */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.levelSelector}
        >
          {visibleLevels.map((levelNum) => {
            const isActive = currentLevel === levelNum;
            const isCompleted = levelNum < highestLevel;

            return (
              <TouchableOpacity
                key={levelNum}
                style={[
                  styles.levelButton,
                  isActive && styles.levelButtonActive,
                  isCompleted && !isActive && styles.levelButtonCompleted,
                ]}
                onPress={() => changeLevel(levelNum)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.levelButtonText,
                    isActive && styles.levelButtonTextActive,
                    isCompleted && !isActive && styles.levelButtonTextCompleted,
                  ]}
                >
                  {levelNum}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    position: 'relative',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  soundButton: {
    position: 'absolute',
    right: 0,
    padding: 8,
  },
  levelInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  levelText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  difficultyText: {
    fontSize: 14,
    color: '#4ECDC4',
    fontWeight: '500',
    backgroundColor: '#E8F8F7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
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
    paddingHorizontal: 10,
  },
  levelButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  levelButtonCompleted: {
    backgroundColor: '#95E1D3',
  },
  levelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  levelButtonTextActive: {
    color: '#FFFFFF',
  },
  levelButtonTextCompleted: {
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
