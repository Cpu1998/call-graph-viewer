# Call Graph Viewer 📋

A VSCode extension for visualizing file dependency and function call graphs, with an interactive tree view inspired by Vue DevTools.

## Features

- **Interactive Call Graph** — Visualize function calls, imports, class hierarchies
- **Vue DevTools-style UI** — Sidebar tree + canvas graph view
- **Auto Layout Optimization** — Smart edge-crossing minimization
- **Click to Navigate** — Click any node to jump to source code
- **Search & Filter** — Find specific nodes quickly
- **Minimap** — Overview of the entire graph
- **Multiple Layout Directions** — LR / TB / RL / BT

## Usage

1. Open a JS/TS file
2. Run `Call Graph: Show Call Graph for Current File` from Command Palette
3. Or right-click a file in Explorer → `Show Call Graph`

## Controls

| Action | How |
|--------|-----|
| Pan | Click and drag on empty area |
| Zoom | Scroll wheel |
| Select node | Click on node |
| Navigate to source | Click file path in detail panel |
| Search | Type in the search box |
| Change layout | Use direction buttons (LR/TB/RL/BT) |
| Auto layout | Click Layout button |

## Supported Languages

- JavaScript (.js, .jsx, .mjs)
- TypeScript (.ts, .tsx)

## Configuration

- `callGraph.maxDepth` — Maximum traversal depth (default: 10)
- `callGraph.layoutDirection` — Default layout direction (LR/TB)
- `callGraph.excludePatterns` — Files to exclude from analysis
