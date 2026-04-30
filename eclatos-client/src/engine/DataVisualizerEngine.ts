// src/engine/DataVisualizerEngine.ts
import type { ApiEnvelope } from '../types/sdui.types';

export class DataVisualizerEngine {
    private container: HTMLElement;

    constructor(containerId: string) {
        const el = document.getElementById(containerId);
        if (!el) throw new Error(`DVE Error: Container #${containerId} not found`);
        this.container = el;
    }

    public render(envelope: ApiEnvelope) {
        this.container.innerHTML = ''; // Clear previous renders

        const wrapper = document.createElement('div');
        wrapper.className = 'dve-root';

        // Start the recursive rendering loop on the payload payload
        const rootContent = this.renderObject('Data', envelope.data);
        wrapper.appendChild(rootContent);

        this.container.appendChild(wrapper);
    }

    private renderObject(title: string, obj: any): HTMLElement {
        const section = document.createElement('div');
        section.className = 'dve-section';
        section.style.marginLeft = '20px'; // Temporary inline style for nesting depth
        section.style.marginBottom = '15px';

        const heading = document.createElement('h3');
        heading.innerText = this.formatLabel(title);
        heading.style.borderBottom = '1px solid #ccc';
        section.appendChild(heading);

        for (const [key, value] of Object.entries(obj)) {
            // THE INTERCEPTOR: Ignore the HATEOAS actions in the standard data loop
            if (key === 'uiActions') continue;

            if (value === null || value === undefined) {
                section.appendChild(this.renderPrimitive(key, 'N/A'));
            } else if (typeof value === 'object' && !Array.isArray(value)) {
                // Recursion for nested objects
                section.appendChild(this.renderObject(key, value));
            } else {
                // Primitives (and arrays, temporarily, until we build the Table renderer)
                section.appendChild(this.renderPrimitive(key, value));
            }
        }
        return section;
    }

    private renderPrimitive(key: string, value: any): HTMLElement {
        const row = document.createElement('div');
        row.className = 'dve-row';
        row.style.padding = '4px 0';

        const label = document.createElement('strong');
        label.innerText = this.formatLabel(key) + ': ';

        const val = document.createElement('span');
        val.innerText = String(value); // Force to string for simple rendering

        row.appendChild(label);
        row.appendChild(val);
        return row;
    }

    private formatLabel(key: string): string {
        // Splits camelCase, replaces _ or - with spaces, capitalizes first letter
        const formatted = key.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').trim();
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }
}