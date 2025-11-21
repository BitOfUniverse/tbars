/**
 * Terminal Trading View - Candlestick Chart Visualizer
 * 
 * This application creates an interactive candlestick chart in the terminal using the blessed library.
 * It generates sample trading data (or can accept real data) and displays it as a scrollable chart
 * with color-coded candles (green for price increases, red for decreases).
 * 
 * Features:
 * - Horizontal scrolling through historical data (arrow keys or A/D)
 * - Vertical panning to zoom in on price ranges (arrow keys or W/S)
 * - Real-time rendering of candlestick patterns with high/low wicks
 * - Price axis labels and timeline
 * - Terminal-based UI with color support
 * 
 * Controls:
 * - Left/Right arrows or A/D: Scroll horizontally through time
 * - Up/Down arrows or W/S: Pan vertically through price ranges
 * - Q or ESC: Exit the application
 */

// Fix terminal color compatibility
process.env.TERM = 'xterm';
delete process.env.COLORTERM;

import blessed from 'blessed';

interface CandleData {
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function generateSampleData(days: number = 30): CandleData[] {
  const data: CandleData[] = [];
  let currentPrice = 100;
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() - days);

  for (let i = 0; i < days; i++) {
    const date = new Date(baseDate);
    date.setDate(date.getDate() + i);

    const volatility = 0.02;
    const trend = Math.random() > 0.5 ? 1 : -1;
    const change = (Math.random() - 0.5) * currentPrice * volatility * trend;

    const open = currentPrice;
    const close = Math.max(1, currentPrice + change);
    const high = Math.max(open, close) + Math.random() * currentPrice * 0.01;
    const low = Math.min(open, close) - Math.random() * currentPrice * 0.01;
    const volume = Math.floor(Math.random() * 1000000) + 100000;

    data.push({
      timestamp: date,
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume
    });

    currentPrice = close;
  }

  return data;
}

function formatPrice(price: number): string {
  return price.toFixed(2);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

class CandlestickChart {
  private screen: any;
  private chartBox: any;
  private data: CandleData[];
  private viewOffset: number;
  private priceOffset: number;

  constructor(data: CandleData[]) {
    this.data = data;
    this.viewOffset = Math.max(0, data.length - 80); // Start showing most recent data
    this.priceOffset = 0; // Vertical offset for price axis
    this.initializeScreen();
    this.setupChart();
  }

  private initializeScreen() {
    this.screen = blessed.screen({
      smartCSR: true,
      title: 'Terminal Trading View',
      terminal: 'xterm',
      fullUnicode: false,
      dockBorders: false,
      warnings: false,
      debug: false
    });

    this.screen.key(['escape', 'q', 'C-c'], () => {
      return process.exit(0);
    });

    this.screen.key(['left'], () => {
      this.scrollLeft();
    });

    this.screen.key(['right'], () => {
      this.scrollRight();
    });

    this.screen.key(['a'], () => {
      this.scrollLeft();
    });

    this.screen.key(['d'], () => {
      this.scrollRight();
    });

    this.screen.key(['up'], () => {
      this.scrollUp();
    });

    this.screen.key(['down'], () => {
      this.scrollDown();
    });

    this.screen.key(['w'], () => {
      this.scrollUp();
    });

    this.screen.key(['s'], () => {
      this.scrollDown();
    });

    this.screen.key('*', (ch: any, key: any) => {
      if (key.name === 'left') {
        this.scrollLeft();
      } else if (key.name === 'right') {
        this.scrollRight();
      } else if (key.name === 'up') {
        this.scrollUp();
      } else if (key.name === 'down') {
        this.scrollDown();
      }
    });
  }

  private scrollLeft() {
    this.viewOffset = Math.max(0, this.viewOffset - 5);
    this.renderChart();
  }

  private scrollRight() {
    this.viewOffset = Math.min(this.data.length - 1, this.viewOffset + 5);
    this.renderChart();
  }

  private scrollUp() {
    this.priceOffset += 0.1;
    this.renderChart();
  }

  private scrollDown() {
    this.priceOffset -= 0.1;
    this.renderChart();
  }

  private setupChart() {
    this.chartBox = blessed.box({
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      content: '',
      tags: true,
      border: {
        type: 'line'
      },
      style: {
        fg: 'white',
        border: {
          fg: '#f0f0f0'
        }
      }
    });

    this.screen.append(this.chartBox);
    this.renderChart();
  }

  private renderChart() {
    const width = this.chartBox.width as number - 4;
    const height = this.chartBox.height as number - 4;
    const chartWidth = width - 10;
    const chartHeight = height - 6;

    if (chartWidth <= 0 || chartHeight <= 0) return;

    const prices = this.data.map(d => [d.high, d.low, d.open, d.close]).flat();
    const baseMinPrice = Math.min(...prices);
    const baseMaxPrice = Math.max(...prices);
    const basePriceRange = baseMaxPrice - baseMinPrice;

    // Apply vertical offset
    const rangeOffset = basePriceRange * this.priceOffset;
    const minPrice = baseMinPrice + rangeOffset;
    const maxPrice = baseMaxPrice + rangeOffset;
    const priceRange = maxPrice - minPrice;

    let content = `{bold}Terminal Trading View - Candlestick Chart{/bold}\n\n`;

    const priceScale = (price: number) => {
      return Math.floor((1 - (price - minPrice) / priceRange) * (chartHeight - 1));
    };

    const candlesPerScreen = Math.min(this.data.length, chartWidth);
    const startIndex = Math.max(0, this.viewOffset);
    const endIndex = Math.min(this.data.length, startIndex + candlesPerScreen);
    const visibleData = this.data.slice(startIndex, endIndex);

    const grid: string[][] = Array(chartHeight).fill(null).map(() => Array(chartWidth).fill(' '));

    // Draw horizontal grid lines
    for (let y = 0; y < chartHeight; y++) {
      for (let x = 0; x < chartWidth; x++) {
        grid[y]![x] = ' ';
      }
    }

    visibleData.forEach((candle, i) => {
      if (i >= chartWidth) return;

      const openY = priceScale(candle.open);
      const closeY = priceScale(candle.close);
      const highY = priceScale(candle.high);
      const lowY = priceScale(candle.low);

      const isGreen = candle.close > candle.open;
      const bodyTop = Math.min(openY, closeY);
      const bodyBottom = Math.max(openY, closeY);

      for (let y = highY; y <= lowY; y++) {
        if (y >= 0 && y < chartHeight) {
          if (y >= bodyTop && y <= bodyBottom) {
            grid[y]![i] = isGreen ? '█' : '█';
          } else {
            grid[y]![i] = '│';
          }
        }
      }
    });

    for (let y = 0; y < chartHeight; y++) {
      const price = minPrice + (1 - y / (chartHeight - 1)) * priceRange;
      const priceLabel = formatPrice(price).padStart(8);
      let line = `{cyan-fg}${priceLabel}{/cyan-fg} `;

      for (let x = 0; x < chartWidth; x++) {
        const candleIndex = x;
        if (candleIndex < visibleData.length) {
          const candle = visibleData[candleIndex]!;
          const isGreen = candle.close > candle.open;
          const char = grid[y]![x];

          if (char === '█') {
            line += isGreen ? `{bright-green-fg}${char}{/bright-green-fg}` : `{bright-red-fg}${char}{/bright-red-fg}`;
          } else if (char === '│') {
            line += `{white-fg}${char}{/white-fg}`;
          } else if (char === '·') {
            line += `{gray-fg}${char}{/gray-fg}`;
          } else {
            line += char;
          }
        } else {
          line += ' ';
        }
      }
      content += line + '\n';
    }

    content += '\n';

    content += '\n';
    content += ' '.repeat(10); // Same padding as price labels

    // Timeline should match exact chart width
    const numLabels = Math.floor(chartWidth / 10); // Calculate based on chartWidth

    // Map timeline labels to actual chart positions
    const labelStep = Math.max(1, Math.floor(visibleData.length / numLabels));

    for (let i = 0; i < visibleData.length; i += labelStep) {
      if (i >= chartWidth) break;

      const candle = visibleData[i]!;
      const date = formatDate(candle.timestamp);

      // Position label at exact chart column (same as candle position)
      const currentPos = content.length - content.lastIndexOf('\n') - 1 - 10;
      const targetPos = i; // Chart position matches array index

      if (targetPos > currentPos) {
        content += ' '.repeat(targetPos - currentPos);
      }
      content += `{cyan-fg}${date}{/cyan-fg} | `;
    }

    const currentPos = Math.floor((this.viewOffset / Math.max(1, this.data.length - 1)) * 100);
    content += `\n{magenta-fg}Position: ${this.viewOffset}/${this.data.length} (${currentPos}%) | Vertical Offset: ${this.priceOffset.toFixed(2)}{/magenta-fg}`;
    content += '\n{yellow-fg}← → arrows or A/D keys to scroll horizontally • ↑ ↓ arrows or W/S keys for vertical movement • Q or ESC to exit{/yellow-fg}';

    this.chartBox.setContent(content);
    this.screen.render();
  }

  public start() {
    this.screen.render();
  }
}

const sampleData = generateSampleData(365);
const chart = new CandlestickChart(sampleData);
chart.start();