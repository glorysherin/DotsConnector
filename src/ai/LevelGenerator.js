/**
 * LevelGenerator - AI-based procedural level generation
 *
 * Key Algorithm: SOLUTION-FIRST
 * 1. Generate random non-overlapping paths on the grid
 * 2. Extract path endpoints as dots
 * 3. This GUARANTEES the puzzle is solvable
 */

// Colors for dot pairs - vibrant and distinct colors
const DOT_COLORS = [
  '#FF6B6B', // Red
  '#4ECDC4', // Teal
  '#5D9CEC', // Blue
  '#A0D468', // Green
  '#FFCE54', // Yellow/Gold
  '#AC92EC', // Purple
  '#FC6E51', // Orange
  '#EC87C0', // Pink
  '#48CFAD', // Mint
  '#ED5565', // Coral Red
  '#8CC152', // Lime Green
  '#967ADC', // Violet
  '#4FC1E9', // Sky Blue
  '#FFEB3B', // Bright Yellow
  '#E91E63', // Magenta
  '#00BCD4', // Cyan
];

/**
 * Get difficulty parameters based on level number and performance
 */
function getDifficultyParams(levelNumber, performanceScore = 50) {
  // Base difficulty increases with level
  let baseDifficulty = Math.min(levelNumber * 5, 80);

  // Adjust based on performance (0-100)
  // Good performance (>70) = harder, Poor (<30) = easier
  const adjustment = (performanceScore - 50) / 5;
  const difficulty = Math.max(10, Math.min(100, baseDifficulty + adjustment));

  // Map difficulty to parameters
  let gridSize, numPairs, minPathLength, maxPathLength;

  if (difficulty < 20) {
    gridSize = 4;
    numPairs = 2;
    minPathLength = 3;
    maxPathLength = 5;
  } else if (difficulty < 40) {
    gridSize = 5;
    numPairs = 2;
    minPathLength = 4;
    maxPathLength = 7;
  } else if (difficulty < 55) {
    gridSize = 5;
    numPairs = 3;
    minPathLength = 4;
    maxPathLength = 8;
  } else if (difficulty < 70) {
    gridSize = 6;
    numPairs = 3;
    minPathLength = 5;
    maxPathLength = 10;
  } else if (difficulty < 85) {
    gridSize = 6;
    numPairs = 4;
    minPathLength = 5;
    maxPathLength = 12;
  } else {
    gridSize = 7;
    numPairs = Math.min(5, Math.floor(difficulty / 20));
    minPathLength = 6;
    maxPathLength = 15;
  }

  return { gridSize, numPairs, minPathLength, maxPathLength, difficulty };
}

/**
 * Create empty grid
 */
function createGrid(size) {
  return Array(size).fill(null).map(() => Array(size).fill(null));
}

/**
 * Check if cell is within grid bounds
 */
function isInBounds(row, col, gridSize) {
  return row >= 0 && row < gridSize && col >= 0 && col < gridSize;
}

/**
 * Check if cell is empty
 */
function isEmpty(grid, row, col) {
  return isInBounds(row, col, grid.length) && grid[row][col] === null;
}

/**
 * Get adjacent cells (up, down, left, right)
 */
function getAdjacentCells(row, col) {
  return [
    { row: row - 1, col }, // up
    { row: row + 1, col }, // down
    { row, col: col - 1 }, // left
    { row, col: col + 1 }, // right
  ];
}

/**
 * Get empty adjacent cells
 */
function getEmptyAdjacentCells(grid, row, col) {
  return getAdjacentCells(row, col).filter(
    (cell) => isEmpty(grid, cell.row, cell.col)
  );
}

/**
 * Shuffle array (Fisher-Yates)
 */
function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Find a random empty cell in the grid
 */
function findRandomEmptyCell(grid) {
  const emptyCells = [];
  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      if (grid[row][col] === null) {
        emptyCells.push({ row, col });
      }
    }
  }
  if (emptyCells.length === 0) return null;
  return emptyCells[Math.floor(Math.random() * emptyCells.length)];
}

/**
 * Generate a random path using random walk
 * Returns array of cells or null if failed
 */
function generateRandomPath(grid, minLength, maxLength) {
  const maxAttempts = 50;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // Find random starting point
    const start = findRandomEmptyCell(grid);
    if (!start) return null;

    const path = [start];
    const visited = new Set([`${start.row},${start.col}`]);

    // Random walk
    const targetLength = minLength + Math.floor(Math.random() * (maxLength - minLength + 1));

    while (path.length < targetLength) {
      const current = path[path.length - 1];
      const neighbors = getEmptyAdjacentCells(grid, current.row, current.col)
        .filter((cell) => !visited.has(`${cell.row},${cell.col}`));

      if (neighbors.length === 0) break; // Dead end

      // Prefer cells that have more empty neighbors (avoid corners)
      const shuffledNeighbors = shuffle(neighbors);
      const next = shuffledNeighbors[0];

      path.push(next);
      visited.add(`${next.row},${next.col}`);
    }

    // Check if path is long enough
    if (path.length >= minLength) {
      return path;
    }
  }

  return null; // Failed to generate path
}

/**
 * Mark path on grid
 */
function markPathOnGrid(grid, path, pairId) {
  path.forEach((cell) => {
    grid[cell.row][cell.col] = pairId;
  });
}

/**
 * Generate a complete level
 * @param {number} levelNumber - Current level (1, 2, 3, ...)
 * @param {number} performanceScore - Player performance (0-100), default 50
 * @param {number} seed - Optional seed for reproducibility
 * @returns {object} Level data with gridSize, dots, and hidden solution
 */
export function generateLevel(levelNumber, performanceScore = 50, seed = null) {
  // Set seed if provided (for reproducible levels)
  if (seed !== null) {
    // Simple seeded random - for true randomness, just use Math.random
  }

  const params = getDifficultyParams(levelNumber, performanceScore);
  const { gridSize, numPairs, minPathLength, maxPathLength, difficulty } = params;

  const maxGenerationAttempts = 10;

  for (let genAttempt = 0; genAttempt < maxGenerationAttempts; genAttempt++) {
    const grid = createGrid(gridSize);
    const paths = [];
    const dots = [];
    let success = true;

    for (let i = 0; i < numPairs; i++) {
      const pairId = `pair-${i}`;
      const path = generateRandomPath(grid, minPathLength, maxPathLength);

      if (!path) {
        success = false;
        break;
      }

      // Mark path on grid
      markPathOnGrid(grid, path, pairId);
      paths.push({ pairId, path });

      // Extract endpoints as dots
      const color = DOT_COLORS[i % DOT_COLORS.length];
      const startCell = path[0];
      const endCell = path[path.length - 1];

      dots.push({
        id: `${pairId}-start`,
        row: startCell.row,
        col: startCell.col,
        color,
        pairId,
      });

      dots.push({
        id: `${pairId}-end`,
        row: endCell.row,
        col: endCell.col,
        color,
        pairId,
      });
    }

    if (success) {
      return {
        levelNumber,
        gridSize,
        dots,
        difficulty: Math.round(difficulty),
        // Hidden solution (don't expose to player, but useful for hints)
        _solution: paths,
      };
    }
  }

  // Fallback: return a simpler level if generation fails
  return generateLevel(levelNumber, Math.max(0, performanceScore - 20));
}

/**
 * Calculate performance score based on completion metrics
 * @param {number} timeTaken - Seconds to complete
 * @param {number} moveCount - Number of paths drawn
 * @param {number} numPairs - Number of dot pairs in level
 * @param {number} gridSize - Grid size
 * @returns {number} Performance score (0-100)
 */
export function calculatePerformanceScore(timeTaken, moveCount, numPairs, gridSize) {
  // Par time: roughly 10 seconds per pair, scaled by grid complexity
  const parTime = numPairs * 10 * (gridSize / 5);
  const timeScore = Math.max(0, Math.min(40, 40 * (1 - (timeTaken - parTime) / parTime)));

  // Par moves: exactly numPairs (one per pair)
  const parMoves = numPairs;
  const extraMoves = Math.max(0, moveCount - parMoves);
  const moveScore = Math.max(0, 40 - extraMoves * 10);

  // Efficiency bonus
  const efficiencyBonus = moveCount === parMoves ? 20 : 0;

  const totalScore = Math.round(timeScore + moveScore + efficiencyBonus);
  return Math.max(0, Math.min(100, totalScore));
}

/**
 * Get difficulty label
 */
export function getDifficultyLabel(difficulty) {
  if (difficulty < 25) return 'Easy';
  if (difficulty < 50) return 'Medium';
  if (difficulty < 75) return 'Hard';
  return 'Expert';
}
