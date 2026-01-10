import React, { useState, useRef, useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions, PanResponder, Animated } from 'react-native';
import Svg, { Path, G } from 'react-native-svg';
import Dot from './Dot';
import SoundManager from '../utils/SoundManager';

/**
 * GameBoard Component
 *
 * Features:
 * - Visual rounded paths between cells using SVG
 * - Glow effect on active path
 * - Animated path extension
 */
export default function GameBoard({ gridSize, dots, paths, onPathUpdate, onPathClear }) {
  const screenWidth = Dimensions.get('window').width;
  const padding = 20;
  const cellSize = (screenWidth - padding * 2) / gridSize;
  const pathWidth = Math.min(cellSize * 0.4, 24); // Width of the path line

  const [currentPath, setCurrentPath] = useState([]);
  const [activeDot, setActiveDot] = useState(null);

  // Animation value for path glow
  const glowAnim = useRef(new Animated.Value(0)).current;

  // Refs for PanResponder
  const currentPathRef = useRef([]);
  const activeDotRef = useRef(null);
  const dotsRef = useRef(dots);
  const cellSizeRef = useRef(cellSize);
  const gridSizeRef = useRef(gridSize);
  const gridLayoutRef = useRef({ x: 0, y: 0 });

  // Animate glow when actively drawing
  useEffect(() => {
    if (activeDot) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 800,
            useNativeDriver: false,
          }),
        ])
      ).start();
    } else {
      glowAnim.setValue(0);
    }
  }, [activeDot, glowAnim]);

  useEffect(() => {
    currentPathRef.current = currentPath;
  }, [currentPath]);

  useEffect(() => {
    activeDotRef.current = activeDot;
  }, [activeDot]);

  dotsRef.current = dots;
  cellSizeRef.current = cellSize;
  gridSizeRef.current = gridSize;

  const getDotAtPosition = (row, col) => {
    return dots.find((dot) => dot.row === row && dot.col === col);
  };

  const isAdjacent = (cell1, cell2) => {
    if (!cell1 || !cell2) return false;
    const rowDiff = Math.abs(cell1.row - cell2.row);
    const colDiff = Math.abs(cell1.col - cell2.col);
    return (
      (rowDiff === 1 && colDiff === 0) ||
      (rowDiff === 0 && colDiff === 1)
    );
  };

  const getOccupyingPath = (row, col, currentPairId) => {
    for (const [pairId, pathCells] of Object.entries(paths)) {
      if (pairId === currentPairId) continue;
      const isInPath = pathCells.some(
        (cell) => cell.row === row && cell.col === col
      );
      if (isInPath) return pairId;
    }
    return null;
  };

  /**
   * Generate SVG path string for a series of cells
   * Creates smooth rounded paths through cell centers
   */
  const generatePathString = (pathCells) => {
    if (!pathCells || pathCells.length < 2) return '';

    const points = pathCells.map((cell) => ({
      x: cell.col * cellSize + cellSize / 2,
      y: cell.row * cellSize + cellSize / 2,
    }));

    let d = `M ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];

      if (i === 1) {
        // First segment - straight line to midpoint, then curve
        const midX = (prev.x + curr.x) / 2;
        const midY = (prev.y + curr.y) / 2;
        d += ` L ${midX} ${midY}`;
      }

      if (i < points.length - 1) {
        // Middle segments - use quadratic curves for smooth corners
        const next = points[i + 1];
        const midX = (curr.x + next.x) / 2;
        const midY = (curr.y + next.y) / 2;
        d += ` Q ${curr.x} ${curr.y} ${midX} ${midY}`;
      } else {
        // Last segment - straight line to end
        d += ` L ${curr.x} ${curr.y}`;
      }
    }

    return d;
  };

  const panResponder = useMemo(
    () => PanResponder.create({
      onStartShouldSetPanResponder: (evt) => {
        const { pageX, pageY } = evt.nativeEvent;
        const gridLayout = gridLayoutRef.current;
        const locationX = pageX - gridLayout.x;
        const locationY = pageY - gridLayout.y;

        if (
          locationX < 0 ||
          locationX >= cellSize * gridSize ||
          locationY < 0 ||
          locationY >= cellSize * gridSize
        ) {
          return false;
        }

        const col = Math.floor(locationX / cellSize);
        const row = Math.floor(locationY / cellSize);

        if (row < 0 || row >= gridSize || col < 0 || col >= gridSize) {
          return false;
        }

        const dot = dots.find((d) => d.row === row && d.col === col);

        if (dot) {
          setActiveDot(dot);
          setCurrentPath([{ row: dot.row, col: dot.col }]);
          return true;
        }

        return false;
      },

      onMoveShouldSetPanResponder: () => {
        return activeDotRef.current !== null;
      },

      onPanResponderMove: (evt) => {
        const activeDotValue = activeDotRef.current;
        const currentPathValue = currentPathRef.current;

        if (!activeDotValue || currentPathValue.length === 0) return;

        const { pageX, pageY } = evt.nativeEvent;
        const gridLayout = gridLayoutRef.current;
        const locationX = pageX - gridLayout.x;
        const locationY = pageY - gridLayout.y;

        const col = Math.floor(locationX / cellSize);
        const row = Math.floor(locationY / cellSize);

        if (row < 0 || row >= gridSize || col < 0 || col >= gridSize) {
          return;
        }

        const newCell = { row, col };
        const lastCell = currentPathValue[currentPathValue.length - 1];

        if (!isAdjacent(lastCell, newCell)) return;

        if (currentPathValue.length > 1) {
          const prevCell = currentPathValue[currentPathValue.length - 2];
          if (prevCell.row === row && prevCell.col === col) {
            setCurrentPath((prev) => prev.slice(0, -1));
            return;
          }
        }

        const alreadyInPath = currentPathValue.some(
          (cell) => cell.row === row && cell.col === col
        );
        if (alreadyInPath) return;

        const dotAtCell = getDotAtPosition(row, col);
        if (dotAtCell) {
          const isMatchingEndDot = dotAtCell.pairId === activeDotValue.pairId && dotAtCell.id !== activeDotValue.id;
          if (!isMatchingEndDot) {
            return;
          }
        }

        const occupyingPairId = getOccupyingPath(row, col, activeDotValue.pairId);
        if (occupyingPairId && onPathClear) {
          onPathClear(occupyingPairId);
        }

        setCurrentPath((prev) => [...prev, newCell]);
        SoundManager.playPop(); // Play pop sound on path extend

        const endDot = getDotAtPosition(row, col);
        if (
          endDot &&
          endDot.pairId === activeDotValue.pairId &&
          endDot.id !== activeDotValue.id
        ) {
          const completedPath = [...currentPathValue, newCell];
          currentPathRef.current = [];
          activeDotRef.current = null;
          SoundManager.playSuccess(); // Play success sound on path complete
          if (onPathUpdate) {
            onPathUpdate(activeDotValue.pairId, completedPath);
          }
          setCurrentPath([]);
          setActiveDot(null);
        }
      },

      onPanResponderRelease: () => {
        if (activeDotRef.current) {
          setCurrentPath([]);
          setActiveDot(null);
        }
      },
    }),
    [dots, cellSize, gridSize, paths, onPathUpdate, onPathClear]
  );

  // Combine completed paths with current drawing path
  const allPaths = { ...paths };
  if (activeDot && currentPath.length > 0) {
    allPaths[activeDot.pairId] = currentPath;
  }

  // Get color for a path
  const getPathColor = (pairId) => {
    const dot = dots.find((d) => d.pairId === pairId);
    return dot ? dot.color : '#999';
  };

  // Interpolate glow opacity
  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.gridContainer,
          { width: cellSize * gridSize, height: cellSize * gridSize },
        ]}
        {...(panResponder?.panHandlers || {})}
        onLayout={(event) => {
          event.target.measure((x, y, width, height, pageX, pageY) => {
            gridLayoutRef.current = { x: pageX, y: pageY };
          });
        }}
      >
        {/* Render grid cells */}
        {Array.from({ length: gridSize }).map((_, row) => (
          <View key={row} style={styles.row}>
            {Array.from({ length: gridSize }).map((_, col) => (
              <View
                key={`${row}-${col}`}
                style={[
                  styles.cell,
                  {
                    width: cellSize,
                    height: cellSize,
                    borderRightWidth: col < gridSize - 1 ? 1 : 0,
                    borderBottomWidth: row < gridSize - 1 ? 1 : 0,
                  },
                ]}
              />
            ))}
          </View>
        ))}

        {/* SVG layer for paths */}
        <Svg
          style={StyleSheet.absoluteFill}
          width={cellSize * gridSize}
          height={cellSize * gridSize}
        >
          {/* Render completed paths */}
          {Object.entries(paths).map(([pairId, pathCells]) => {
            const pathString = generatePathString(pathCells);
            const color = getPathColor(pairId);
            if (!pathString) return null;

            return (
              <G key={pairId}>
                {/* Background glow for completed paths */}
                <Path
                  d={pathString}
                  stroke={color}
                  strokeWidth={pathWidth + 8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  opacity={0.2}
                />
                {/* Main path */}
                <Path
                  d={pathString}
                  stroke={color}
                  strokeWidth={pathWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  opacity={0.8}
                />
              </G>
            );
          })}

          {/* Render active path with animated glow */}
          {activeDot && currentPath.length > 1 && (
            <G>
              {/* Animated glow layer */}
              <Path
                d={generatePathString(currentPath)}
                stroke={activeDot.color}
                strokeWidth={pathWidth + 14}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity={0.3}
              />
              {/* Main active path */}
              <Path
                d={generatePathString(currentPath)}
                stroke={activeDot.color}
                strokeWidth={pathWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity={0.9}
              />
            </G>
          )}
        </Svg>

        {/* Render dots on top */}
        {dots.map((dot) => {
          const dotSize = Math.min(cellSize * 0.6, 40);
          const leftOffset = dot.col * cellSize + (cellSize - dotSize) / 2;
          const topOffset = dot.row * cellSize + (cellSize - dotSize) / 2;
          const isActive = activeDot?.id === dot.id;

          return (
            <View
              key={dot.id}
              style={[
                styles.dotContainer,
                {
                  left: leftOffset,
                  top: topOffset,
                  width: dotSize,
                  height: dotSize,
                },
              ]}
              pointerEvents="none"
            >
              {/* Glow effect for active dot */}
              {isActive && (
                <Animated.View
                  style={[
                    styles.dotGlow,
                    {
                      width: dotSize + 16,
                      height: dotSize + 16,
                      borderRadius: (dotSize + 16) / 2,
                      backgroundColor: dot.color,
                      opacity: glowOpacity,
                      left: -8,
                      top: -8,
                    },
                  ]}
                />
              )}
              <Dot color={dot.color} size={dotSize} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  gridContainer: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E0E0E0',
  },
  dotContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotGlow: {
    position: 'absolute',
  },
});
