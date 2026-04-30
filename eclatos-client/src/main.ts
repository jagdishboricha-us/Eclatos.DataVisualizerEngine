// src/main.ts
import './style.css';
import { DataVisualizerEngine } from './engine/DataVisualizerEngine';
import type { ApiEnvelope } from './types/sdui.types';

// Fallback to empty string if not defined, allowing relative paths in production
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const API_URL = `${API_BASE_URL}/api/hotel/rooms/101`;

async function fetchAndRender() {
  const appDiv = document.querySelector<HTMLDivElement>('#app')!;
  appDiv.innerHTML = `<h3>Loading Room Data...</h3>`;

  try {
    const response = await fetch(API_URL);
    const payload: ApiEnvelope = await response.json();

    // Ensure DOM is ready, then clear loading text and render
    appDiv.innerHTML = '<div id="dve-mount-point"></div>';

    const engine = new DataVisualizerEngine('dve-mount-point');
    engine.render(payload);

  } catch (error) {
    appDiv.innerHTML = `<h3 style="color:red">Error fetching data. Check Minimal API.</h3>`;
    console.error(error);
  }
}

fetchAndRender();