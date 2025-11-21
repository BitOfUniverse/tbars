# Candles

An interactive terminal-based candlestick chart visualizer for trading data. This application displays financial candlestick charts directly in your terminal with full navigation controls.

![alt text](image.png)

## Features

- **Interactive Candlestick Charts**: Visualize OHLC (Open, High, Low, Close) trading data with color-coded candles
- **Horizontal Scrolling**: Navigate through historical data using arrow keys or A/D keys
- **Vertical Panning**: Zoom into specific price ranges using up/down arrows or W/S keys
- **Color-Coded Candles**: Green for bullish (price increase), red for bearish (price decrease)
- **Terminal UI**: Built with blessed for a smooth terminal experience
- **Sample Data Generator**: Includes a function to generate realistic sample trading data

## Controls

- **Left/Right arrows** or **A/D keys**: Scroll horizontally through time
- **Up/Down arrows** or **W/S keys**: Pan vertically through price ranges
- **Q** or **ESC**: Exit the application

## Installation

To install dependencies:

```bash
bun install
```

## Usage

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.2.13. [Bun](https://bun.sh) is a fast all-in-one JavaScript runtime.
