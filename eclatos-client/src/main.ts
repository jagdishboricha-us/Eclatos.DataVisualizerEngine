import './style.css';
import { DataVisualizerEngine } from './engine/DataVisualizerEngine';
import type { ApiEnvelope, ViewSchema } from './types/sdui.types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const API_URL = `${API_BASE_URL}/api/hotel/rooms/101`;
const SCHEMA_URL = '/schemas/room-view.json'; // Fetches from Vite's public folder

async function fetchAndRender() {
  const appDiv = document.querySelector<HTMLDivElement>('#app')!;
  appDiv.innerHTML = `<h3>Loading Room Data...</h3>`;

  try {
    // Fetch Data and Schema in parallel for performance
    const [dataResponse, schemaResponse] = await Promise.all([
      fetch(API_URL),
      fetch(SCHEMA_URL)
    ]);

    const payload: ApiEnvelope = await dataResponse.json();
    const viewSchema: ViewSchema = await schemaResponse.json();

    appDiv.innerHTML = '<div id="dve-mount-point"></div>';

    const engine = new DataVisualizerEngine('dve-mount-point');
    engine.render(payload, viewSchema);

  } catch (error) {
    appDiv.innerHTML = `<h3 style="color:red">Error fetching data or schema. Check Minimal API and console.</h3>`;
    console.error(error);
  }
}

fetchAndRender();