import React, { useState, useRef, useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions, PanResponder } from 'react-native';
import Dot from './Dot';

/**
 * GameBoard Component
 * 
 * WHAT: Renders the grid, places dots, and (in Level 2) handles touch interaction
 * 
 * WHY Dimensions API:
 * - Gets screen size to make grid responsive
 * - Works on all device sizes (phone, tablet)
 *
 * WHY PanResponder:
 * - Built-in React Native gesture system (no extra library)
 * - Lets us respond to finger down / move / up events
 * - Perfect for “drag to draw a path” interactions
 * 
 * React Native Concepts:
 * - map(): Renders lists of components (like for loops)
 * - Flexbox: Layout system (flexDirection: 'row' = horizontal)
 * - Absolute positioning: Places dots exactly where needed
 * - Nested components: GameBoard contains multiple Dots
 * - useState: Tracks current path being drawn
 * - useRef: Stores values for use inside PanResponder callbacks
 * - useEffect: Keeps refs in sync with state
 */
export default function GameBoard({ gridSize, dots, paths, onPathUpdate, onPathClear }) {
  // Calculate cell size based on screen width
  // WHY: Makes grid fit on any screen size
  const screenWidth = Dimensions.get('window').width;
  const padding = 20; // Space around grid
  const cellSize = (screenWidth - padding * 2) / gridSize;

  /**
   * LEVEL 2: State for the path the player is currently drawing
   *
   * currentPath: array of cells: [{ row, col }, { row, col }, ...]
   * activeDot:   which dot we started from (null when not dragging)
   */
  const [currentPath, setCurrentPath] = useState([]);
  const [activeDot, setActiveDot] = useState(null);

  // Refs to hold the latest values for use inside PanResponder callbacks
  const currentPathRef = useRef([]);
  const activeDotRef = useRef(null);
  const dotsRef = useRef(dots);
  const cellSizeRef = useRef(cellSize);
  const gridSizeRef = useRef(gridSize);

  // Ref to store the grid container's position on screen
  const gridLayoutRef = useRef({ x: 0, y: 0 });

  // Update refs immediately when values change
  useEffect(() => {
    currentPathRef.current = currentPath;
  }, [currentPath]);

  useEffect(() => {
    activeDotRef.current = activeDot;
  }, [activeDot]);

  // Update dots ref immediately
  dotsRef.current = dots;
  cellSizeRef.current = cellSize;
  gridSizeRef.current = gridSize;

  // Helper: find a dot at a given cell
  const getDotAtPosition = (row, col) => {
    return dots.find((dot) => dot.row === row && dot.col === col);
  };

  // Helper: are two cells neighbours? (up/down/left/right only)
  const isAdjacent = (cell1, cell2) => {
    if (!cell1 || !cell2) return false;
    const rowDiff = Math.abs(cell1.row - cell2.row);
    const colDiff = Math.abs(cell1.col - cell2.col);
    return (
      (rowDiff === 1 && colDiff === 0) ||
      (rowDiff === 0 && colDiff === 1)
    );
  };

  /**
   * Get which path occupies a cell (if any)
   *
   * @param {number} row - Row index
   * @param {number} col - Column index
   * @param {string} currentPairId - The pairId of the path we're currently drawing
   * @returns {string|null} - The pairId of the occupying path, or null if free
   */
  const getOccupyingPath = (row, col, currentPairId) => {
    // Check all completed paths (except the one we're currently drawing)
    for (const [pairId, pathCells] of Object.entries(paths)) {
      // Skip our own path
      if (pairId === currentPairId) continue;

      // Check if this cell is in another path
      const isInPath = pathCells.some(
        (cell) => cell.row === row && cell.col === col
      );
      if (isInPath) return pairId; // Return which path occupies this cell
    }
    return null; // Cell is free
  };

  /**
   * Helper: Find which dot was touched based on touch coordinates
   * Uses refs to ensure we always have latest values
   */
  const getDotAtTouchPosition = (locationX, locationY) => {
    const currentCellSize = cellSizeRef.current;
    const currentGridSize = gridSizeRef.current;
    const currentDots = dotsRef.current;
    
    // First, try cell-based detection (simpler and more reliable)
    const col = Math.floor(locationX / currentCellSize);
    const row = Math.floor(locationY / currentCellSize);
    
    // Bounds check
    if (row >= 0 && row < currentGridSize && col >= 0 && col < currentGridSize) {
      const dot = currentDots.find((d) => d.row === row && d.col === col);
      if (dot) {
        return dot;
      }
    }
    
    // Fallback: check if touch is near any dot center (for edge cases)
    const dotSize = Math.min(currentCellSize * 0.6, 40);
    const touchTolerance = dotSize / 2 + 10; // Allow some tolerance
    
    for (const dot of currentDots) {
      const dotCenterX = dot.col * currentCellSize + currentCellSize / 2;
      const dotCenterY = dot.row * currentCellSize + currentCellSize / 2;
      
      const distanceX = Math.abs(locationX - dotCenterX);
      const distanceY = Math.abs(locationY - dotCenterY);
      
      if (distanceX <= touchTolerance && distanceY <= touchTolerance) {
        return dot;
      }
    }
    
    return null;
  };

  /**
   * PanResponder: handles the finger interaction
   *
   * - onStartShouldSetPanResponder: decide if we care about this touch
   * - onMoveShouldSetPanResponder: decide if we want to track movement
   * - onPanResponderMove: finger is moving → extend the path
   * - onPanResponderRelease: finger lifted → finish / cancel path
   * 
   * WHY useMemo: Recreate PanResponder when dots, cellSize, or gridSize change
   * This ensures it always has the latest values
   */
  const panResponder = useMemo(
    () => PanResponder.create({
      // Only start responding if the user taps on a dot
      onStartShouldSetPanResponder: (evt, gestureState) => {
        // Use pageX/pageY (absolute screen coordinates) and subtract grid position
        // This fixes the bug where locationX/Y are relative to the touched child view
        const { pageX, pageY } = evt.nativeEvent;
        const gridLayout = gridLayoutRef.current;
        const locationX = pageX - gridLayout.x;
        const locationY = pageY - gridLayout.y;

        // Bounds check for grid
        if (
          locationX < 0 ||
          locationX >= cellSize * gridSize ||
          locationY < 0 ||
          locationY >= cellSize * gridSize
        ) {
          return false;
        }

        // Calculate which cell was touched
        const col = Math.floor(locationX / cellSize);
        const row = Math.floor(locationY / cellSize);
        
        // Bounds check
        if (row < 0 || row >= gridSize || col < 0 || col >= gridSize) {
          return false;
        }

        // Find dot at this cell position - dots is from closure (useMemo dependency)
        const dot = dots.find((d) => d.row === row && d.col === col);
        
        if (dot) {
          // Start a new path from this dot
          setActiveDot(dot);
          setCurrentPath([{ row: dot.row, col: dot.col }]);
          return true;
        }

        return false;
      },

      // Only move if we already started on a dot
      onMoveShouldSetPanResponder: () => {
        return activeDotRef.current !== null;
      },

      // Finger is moving across the grid
      onPanResponderMove: (evt, gestureState) => {
        const activeDotValue = activeDotRef.current;
        const currentPathValue = currentPathRef.current;

        if (!activeDotValue || currentPathValue.length === 0) return;

        // Use pageX/pageY and subtract grid position (same fix as onStartShouldSetPanResponder)
        const { pageX, pageY } = evt.nativeEvent;
        const gridLayout = gridLayoutRef.current;
        const locationX = pageX - gridLayout.x;
        const locationY = pageY - gridLayout.y;

        const col = Math.floor(locationX / cellSize);
        const row = Math.floor(locationY / cellSize);

        if (
          row < 0 ||
          row >= gridSize ||
          col < 0 ||
          col >= gridSize
        ) {
          return;
        }

        const newCell = { row, col };
        const lastCell =
          currentPathValue[currentPathValue.length - 1];

        // Only add if it's adjacent
        if (!isAdjacent(lastCell, newCell)) return;

        // Allow simple backtracking: if you go back one step, remove last cell
        if (currentPathValue.length > 1) {
          const prevCell =
            currentPathValue[currentPathValue.length - 2];
          if (prevCell.row === row && prevCell.col === col) {
            setCurrentPath((prev) => prev.slice(0, -1));
            return;
          }
        }

        // Avoid loops (same cell twice in the same path)
        const alreadyInPath = currentPathValue.some(
          (cell) => cell.row === row && cell.col === col
        );
        if (alreadyInPath) return;

        // Check if this cell contains a dot that blocks us
        const dotAtCell = getDotAtPosition(row, col);
        if (dotAtCell) {
          // Only allow if this is the matching end dot (same color, different dot)
          const isMatchingEndDot = dotAtCell.pairId === activeDotValue.pairId && dotAtCell.id !== activeDotValue.id;
          if (!isMatchingEndDot) {
            return; // Can't pass through other dots
          }
        }

        // Check if this cell is occupied by another path
        const occupyingPairId = getOccupyingPath(row, col, activeDotValue.pairId);
        if (occupyingPairId && onPathClear) {
          // Break the other path so we can draw through
          onPathClear(occupyingPairId);
        }

        // Add the new cell to the path
        setCurrentPath((prev) => [...prev, newCell]);

        // If we reached the matching dot, consider the path "completed"
        const endDot = getDotAtPosition(row, col);
        if (
          endDot &&
          endDot.pairId === activeDotValue.pairId &&
          endDot.id !== activeDotValue.id
        ) {
          const completedPath = [...currentPathValue, newCell];
          // Update refs synchronously to prevent duplicate completions
          // (useEffect updates are async and onPanResponderMove can fire multiple times)
          currentPathRef.current = [];
          activeDotRef.current = null;
          if (onPathUpdate) {
            onPathUpdate(activeDotValue.pairId, completedPath);
          }
          setCurrentPath([]);
          setActiveDot(null);
          // Win condition is now checked via useEffect in GameScreen
        }
      },

      // Finger lifted → cancel unfinished path
      onPanResponderRelease: () => {
        if (activeDotRef.current) {
          setCurrentPath([]);
          setActiveDot(null);
        }
      },
    }),
    [dots, cellSize, gridSize, paths, onPathUpdate, onPathClear] // Recreate when these change
  );

  /**
   * Combine completed paths (from parent) with the temporary path
   * we are currently drawing, so we can color cells.
   */
  const allPaths = { ...paths };
  if (activeDot && currentPath.length > 0) {
    allPaths[activeDot.pairId] = currentPath;
  }

  // Get the color for a cell if it belongs to any path
  const getCellColor = (row, col) => {
    for (const [pairId, pathCells] of Object.entries(allPaths)) {
      const isInPath = pathCells.some(
        (cell) => cell.row === row && cell.col === col
      );
      if (isInPath) {
        const dot = dots.find((d) => d.pairId === pairId);
        return dot ? dot.color : null;
      }
    }
    return null;
  };

  return (
    <View style={styles.container}>
      {/* Grid Container with PanResponder handling touches */}
      <View
        style={[
          styles.gridContainer,
          { width: cellSize * gridSize, height: cellSize * gridSize },
        ]}
        {...(panResponder?.panHandlers || {})}
        onLayout={(event) => {
          // Capture the grid's position on screen for accurate touch calculations
          event.target.measure((x, y, width, height, pageX, pageY) => {
            gridLayoutRef.current = { x: pageX, y: pageY };
          });
        }}
      >
        {/* Render grid rows */}
        {Array.from({ length: gridSize }).map((_, row) => (
          <View key={row} style={styles.row}>
            {/* Render grid cells in each row */}
            {Array.from({ length: gridSize }).map((_, col) => {
              const cellColor = getCellColor(row, col);
              return (
                <View
                  key={`${row}-${col}`}
                  style={[
                    styles.cell,
                    {
                      width: cellSize,
                      height: cellSize,
                      // Add borders to create grid lines
                      borderRightWidth: col < gridSize - 1 ? 1 : 0,
                      borderBottomWidth: row < gridSize - 1 ? 1 : 0,
                      // Lightly fill the cell if it's part of a path
                      backgroundColor: cellColor
                        ? cellColor + '40' // 40 = ~25% opacity
                        : '#FFFFFF',
                    },
                  ]}
                />
              );
            })}
          </View>
        ))}

        {/* Render dots on top of grid */}
        {/* WHY Absolute positioning: Dots need to sit on top of cells, not push them */}
        {dots.map((dot) => {
          const dotSize = Math.min(cellSize * 0.6, 40);
          // Center dot within the cell
          // left = cell start + (cell width - dot width) / 2
          const leftOffset = dot.col * cellSize + (cellSize - dotSize) / 2;
          const topOffset = dot.row * cellSize + (cellSize - dotSize) / 2;
          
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
              <Dot color={dot.color} size={dotSize} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

/**
 * WHY Flexbox:
 * - flexDirection: 'row' = children arranged horizontally
 * - alignItems: 'center' = centers content vertically
 * - justifyContent: 'center' = centers content horizontally
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  gridContainer: {
    position: 'relative', // Needed for absolute positioning of dots
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    overflow: 'hidden', // Hides dots outside grid
  },
  row: {
    flexDirection: 'row', // Cells in a row
  },
  cell: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E0E0E0',
  },
  dotContainer: {
    position: 'absolute', // Position dots exactly where needed
    alignItems: 'center',
    justifyContent: 'center',
    // left and top are set dynamically based on dot position
  },
});

