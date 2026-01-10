# 🔴 Dots Connector

A React Native puzzle game where players connect matching colored dots without crossing paths. Features procedurally generated infinite levels with adaptive difficulty.

<p align="center">
  <img src="https://github.com/user-attachments/assets/e96d0942-3378-4ad6-adbb-b3dd529e9e6a" width="250" alt="Gameplay"/>
  &nbsp;&nbsp;&nbsp;
  <img src="https://github.com/user-attachments/assets/ae1b7ce1-f3b7-4cd9-b23b-44b971ae3ccd" width="250" alt="Level Complete"/>
</p>

<!-- <p align="center">
  <a href="https://www.youtube.com/watch?v=YOUR_VIDEO_ID">
    <img src="https://img.youtube.com/vi/YOUR_VIDEO_ID/maxresdefault.jpg" width="500" alt="Demo Video"/>
  </a>
</p> -->

## ✨ Features

- **Infinite Levels** — Procedurally generated puzzles that never run out
- **Adaptive Difficulty** — Game adjusts based on your performance
- **Smooth Path Drawing** — SVG-based paths with Bezier curves and glow effects
- **Haptic Feedback** — Tactile vibrations on path drawing and level completion
- **Progress Persistence** — Your progress is saved automatically
- **16 Distinct Colors** — Vibrant color palette for challenging puzzles

## 🛠 Tech Stack

| Technology | Purpose |
|------------|---------|
| React Native | Cross-platform mobile framework |
| Expo SDK 54 | Development and build tooling |
| PanResponder | Touch gesture handling for drag interactions |
| React Native SVG | Smooth path rendering with Bezier curves |
| AsyncStorage | Local data persistence |
| Expo Haptics | Vibration feedback |

## 🚀 Getting Started

```bash
# Clone the repository
git clone https://github.com/glorysherin/DotsConnector.git
cd DotsConnector

# Install dependencies
npm install

# Start development server
npx expo start
```

Scan the QR code with Expo Go (Android) or Camera app (iOS) to run on your device.

## 📁 Project Structure

```
DotsConnector/
├── src/
│   ├── ai/
│   │   └── LevelGenerator.js    # Procedural level generation
│   ├── components/
│   │   └── GameBoard.js         # Game board with touch handling
│   ├── screens/
│   │   └── GameScreen.js        # Game UI and state management
│   └── utils/
│       └── SoundManager.js      # Haptics manager
├── App.js
└── package.json
```

## 🧠 How It Works

### Solution-First Algorithm

The level generator uses a solution-first approach to guarantee every puzzle is solvable:

```
1. Create empty grid
2. For each dot pair:
   - Random walk to create a valid path
   - Save start & end points as dots
3. Return only dots (solution stays hidden)
```

This ensures players never encounter an unsolvable puzzle.

---

<p align="center">
  Made with ❤️ using React Native & Expo
</p>
