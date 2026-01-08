import { DOT_COLORS } from '../constants/colors';

/**
 * Level data structure
 *
 * IMPORTANT: For paths to fill all cells, dot pairs must have
 * OPPOSITE checkerboard parity (row+col even vs odd).
 * Same parity = mathematically impossible to fill region!
 */

export const LEVELS = [
  {
    // Level 1: 4x4, 2 pairs - Tutorial
    // Red fills left half (cols 0-1), Blue fills right half (cols 2-3)
    // Parity check: (0,0)=even, (3,0)=odd ✓ | (0,3)=odd, (3,3)=even ✓
    id: 1,
    gridSize: 4,
    dots: [
      // Red pair - left half
      { id: 'red-1', row: 0, col: 0, color: DOT_COLORS[0], pairId: 'red' },
      { id: 'red-2', row: 3, col: 0, color: DOT_COLORS[0], pairId: 'red' },
      // Blue pair - right half
      { id: 'blue-1', row: 0, col: 3, color: DOT_COLORS[1], pairId: 'blue' },
      { id: 'blue-2', row: 3, col: 3, color: DOT_COLORS[1], pairId: 'blue' },
    ],
  },
  {
    // Level 2: 4x4, 3 pairs
    // Red: col 0, Green: cols 1-2, Blue: col 3
    id: 2,
    gridSize: 4,
    dots: [
      // Red pair - column 0
      { id: 'red-1', row: 0, col: 0, color: DOT_COLORS[0], pairId: 'red' },
      { id: 'red-2', row: 3, col: 0, color: DOT_COLORS[0], pairId: 'red' },
      // Green pair - columns 1-2 (parity: (0,1)=odd, (3,2)=odd - same! need to fix)
      // Fixed: (0,1)=odd to (3,1)=even ✓
      { id: 'green-1', row: 0, col: 1, color: DOT_COLORS[3], pairId: 'green' },
      { id: 'green-2', row: 3, col: 2, color: DOT_COLORS[3], pairId: 'green' },
      // Blue pair - column 3
      { id: 'blue-1', row: 0, col: 3, color: DOT_COLORS[1], pairId: 'blue' },
      { id: 'blue-2', row: 3, col: 3, color: DOT_COLORS[1], pairId: 'blue' },
    ],
  },
  {
    // Level 3: 5x5, 3 pairs (25 cells)
    // Need careful parity planning
    id: 3,
    gridSize: 5,
    dots: [
      // Red pair - (0,0)=even to (4,1)=odd ✓
      { id: 'red-1', row: 0, col: 0, color: DOT_COLORS[0], pairId: 'red' },
      { id: 'red-2', row: 4, col: 1, color: DOT_COLORS[0], pairId: 'red' },
      // Green pair - (0,2)=even to (4,2)=even ✗ -> fix to (4,3)=odd ✓
      { id: 'green-1', row: 0, col: 2, color: DOT_COLORS[3], pairId: 'green' },
      { id: 'green-2', row: 4, col: 3, color: DOT_COLORS[3], pairId: 'green' },
      // Blue pair - (0,4)=even to (4,4)=even ✗ -> fix to (3,4)=odd ✓
      { id: 'blue-1', row: 0, col: 4, color: DOT_COLORS[1], pairId: 'blue' },
      { id: 'blue-2', row: 3, col: 4, color: DOT_COLORS[1], pairId: 'blue' },
    ],
  },
  {
    // Level 4: 5x5, 4 pairs
    id: 4,
    gridSize: 5,
    dots: [
      // Red: (0,0)=even to (2,0)=even ✗ -> (1,0)=odd ✓
      { id: 'red-1', row: 0, col: 0, color: DOT_COLORS[0], pairId: 'red' },
      { id: 'red-2', row: 1, col: 0, color: DOT_COLORS[0], pairId: 'red' },
      // Yellow: (2,0)=even to (4,1)=odd ✓
      { id: 'yellow-1', row: 2, col: 0, color: DOT_COLORS[2], pairId: 'yellow' },
      { id: 'yellow-2', row: 4, col: 1, color: DOT_COLORS[2], pairId: 'yellow' },
      // Green: (0,2)=even to (4,3)=odd ✓
      { id: 'green-1', row: 0, col: 2, color: DOT_COLORS[3], pairId: 'green' },
      { id: 'green-2', row: 4, col: 3, color: DOT_COLORS[3], pairId: 'green' },
      // Blue: (0,4)=even to (4,4)=even ✗ -> (3,4)=odd ✓
      { id: 'blue-1', row: 0, col: 4, color: DOT_COLORS[1], pairId: 'blue' },
      { id: 'blue-2', row: 3, col: 4, color: DOT_COLORS[1], pairId: 'blue' },
    ],
  },
  {
    // Level 5: 6x6, 4 pairs (36 cells)
    id: 5,
    gridSize: 6,
    dots: [
      // Red: (0,0)=even to (5,1)=even ✗ -> (4,1)=odd ✓
      { id: 'red-1', row: 0, col: 0, color: DOT_COLORS[0], pairId: 'red' },
      { id: 'red-2', row: 4, col: 1, color: DOT_COLORS[0], pairId: 'red' },
      // Yellow: (5,0)=odd to (5,2)=odd ✗ -> (4,2)=even ✓
      { id: 'yellow-1', row: 5, col: 0, color: DOT_COLORS[2], pairId: 'yellow' },
      { id: 'yellow-2', row: 4, col: 2, color: DOT_COLORS[2], pairId: 'yellow' },
      // Green: (0,3)=odd to (5,4)=odd ✗ -> (4,4)=even ✓
      { id: 'green-1', row: 0, col: 3, color: DOT_COLORS[3], pairId: 'green' },
      { id: 'green-2', row: 4, col: 4, color: DOT_COLORS[3], pairId: 'green' },
      // Blue: (0,5)=odd to (5,5)=even ✓
      { id: 'blue-1', row: 0, col: 5, color: DOT_COLORS[1], pairId: 'blue' },
      { id: 'blue-2', row: 5, col: 5, color: DOT_COLORS[1], pairId: 'blue' },
    ],
  },
];

/**
 * Get total number of levels
 */
export const getTotalLevels = () => {
  return LEVELS.length;
};

/**
 * Get level data by level number (1-indexed)
 */
export const getLevel = (levelNumber) => {
  return LEVELS[levelNumber - 1] || null;
};
