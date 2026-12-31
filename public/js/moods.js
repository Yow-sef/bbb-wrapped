// Sky runs top, middle, bottom. `sun` is where the light comes from.
export const MOODS = {
  dawn: { sky: ['#27347f', '#c76b98', '#ffc892'], sun: [-0.45, 0.6, 1], light: '#ffd2a1', power: 3.1, fill: ['#dcd2ff', '#a8748a', 1.6], stars: 0.25 },
  morning: { sky: ['#1d5fb8', '#6cc0ea', '#fff1c4'], sun: [-0.5, 0.9, 0.9], light: '#fff0cf', power: 3.2, fill: ['#e2f3ff', '#9a9a6a', 1.7], stars: 0 },
  noon: { sky: ['#1458c4', '#4fa8f0', '#c9f0ff'], sun: [0.6, 1.1, 0.8], light: '#fff3d6', power: 3.2, fill: ['#dff0ff', '#8f9a72', 1.7], stars: 0 },
  sunset: { sky: ['#3b1a6e', '#e0506a', '#ffb347'], sun: [0.5, 0.6, 1], light: '#ffe2bd', power: 3.2, fill: ['#e2a3ff', '#6b2f4a', 1.4], stars: 0.2 },
  city: { sky: ['#050722', '#1d1f66', '#7a3aa8'], sun: [-0.5, 0.9, 0.7], light: '#8fa4ff', power: 2.1, fill: ['#8f9aff', '#4a2a80', 1.5], stars: 1 },
  dusk: { sky: ['#140d3c', '#54348f', '#f08a7d'], sun: [-0.8, 0.6, 0.7], light: '#ffb9a0', power: 2.3, fill: ['#a99bff', '#3d2458', 1.5], stars: 0.8 },
  grave: { sky: ['#071418', '#1f4247', '#7fa58c'], sun: [0.5, 0.9, 0.5], light: '#b8ffe0', power: 1.4, fill: ['#7fb3ad', '#14282a', 1.25], stars: 0.5, moon: true },
  love: { sky: ['#4a0f52', '#d43f86', '#ffb3a7'], sun: [-0.6, 0.8, 0.8], light: '#fff0ea', power: 2.8, fill: ['#ffb0e0', '#6a1f4f', 1.6], stars: 0.3 },
  greed: { sky: ['#0f2b2a', '#1f7a5c', '#d9d66b'], sun: [0.7, 0.8, 0.8], light: '#fff0b0', power: 2.7, fill: ['#b0ffd8', '#1f3d2a', 1.3], stars: 0.2 },
  desert: { sky: ['#1c6bb0', '#f0a860', '#ffe3ae'], sun: [0.6, 0.75, 0.9], light: '#ffe2a6', power: 3.5, fill: ['#ffe9c9', '#a86a3a', 1.4], stars: 0 },
  night: { sky: ['#03041a', '#10205c', '#3a5fa8'], sun: [-0.6, 1, 0.6], light: '#a9c1ff', power: 1.7, fill: ['#7f98e8', '#1c2140', 1.2], stars: 1, moon: true },
  launch: { sky: ['#0a0a2e', '#3f2b86', '#ff7d5a'], sun: [0.5, 0.6, 1], light: '#ffc6a0', power: 2.6, fill: ['#a79bff', '#3a2050', 1.4], stars: 0.9 },
  show: { sky: ['#150a33', '#4b1f8a', '#b03fa0'], sun: [-0.4, 1, 1], light: '#fff0f5', power: 3, fill: ['#c5a8ff', '#3b1a5e', 1.5], stars: 0.4 },
};
