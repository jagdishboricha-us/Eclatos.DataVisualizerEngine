import type { ApiEnvelope, UiAction } from '../types/sdui.types';

export class DataVisualizerEngine {
    private container: HTMLElement;

    constructor(containerId: string) {
        const el = document.getElementById(containerId);
        if (!el) throw new Error(`DVE Error: Container #${containerId} not found`);
        this.container = el;
    }

    public render(envelope: ApiEnvelope) {
        this.container.innerHTML = '';

        const wrapper = document.createElement('div');
        wrapper.className = 'dve-root dve-layout-sequential'; // Hook for future Tabs/Carousel toggle

        const rootContent = this.renderObject('Room Overview', envelope.data);
        wrapper.appendChild(rootContent);

        this.container.appendChild(wrapper);
    }

    private renderObject(title: string, obj: any): HTMLElement {
        const section = document.createElement('div');
        section.className = 'dve-section';

        // 1. Build the Header Layout (Flexbox for Title + Actions)
        const header = document.createElement('div');
        header.className = 'dve-section-header';

        const heading = document.createElement('h3');
        heading.innerText = this.formatLabel(title);
        header.appendChild(heading);

        // 2. Extract and Render Actions for THIS specific section
        if (obj.uiActions) {
            const actionBar = this.renderActionBar(obj.uiActions);
            header.appendChild(actionBar);
        }

        section.appendChild(header);

        // 3. Render the Data
        const contentBody = document.createElement('div');
        contentBody.className = 'dve-section-body';

        for (const [key, value] of Object.entries(obj)) {
            if (key === 'uiActions') continue;

            if (value === null || value === undefined) {
                contentBody.appendChild(this.renderPrimitive(key, 'N/A'));
            } else if (typeof value === 'object' && !Array.isArray(value)) {
                contentBody.appendChild(this.renderObject(key, value));
            } else {
                contentBody.appendChild(this.renderPrimitive(key, value));
            }
        }

        section.appendChild(contentBody);
        return section;
    }

    private renderActionBar(actions: Record<string, UiAction>): HTMLElement {
        const actionBar = document.createElement('div');
        actionBar.className = 'dve-action-bar';

        for (const [key, action] of Object.entries(actions)) {
            const btn = document.createElement('button');
            btn.className = 'dve-icon-btn';
            btn.title = action.label; // Tooltip on hover
            btn.innerText = this.getEmojiForAction(key);

            // Temporary click handler just to prove it works
            btn.onclick = (e) => {
                e.stopPropagation();
                alert(`Executing ${action.method} to ${action.href}`);
            };

            actionBar.appendChild(btn);
        }

        return actionBar;
    }

    private getEmojiForAction(actionKey: string): string {
        const key = actionKey.toLowerCase();
        if (key.includes('edit')) return '✏️';
        if (key.includes('save') || key.includes('update')) return '✅';
        if (key.includes('cancel')) return '❌';
        if (key.includes('notify') || key.includes('alert')) return '🔔';
        if (key.includes('copy')) return '📋';
        if (key.includes('delete') || key.includes('remove')) return '🗑️';
        if (key.includes('pay')) return '💳';
        return '⚡'; // Default action icon
    }

    private renderPrimitive(key: string, value: any): HTMLElement {
        const row = document.createElement('div');
        row.className = 'dve-row';

        const label = document.createElement('strong');
        label.innerText = this.formatLabel(key) + ': ';

        const val = document.createElement('span');
        val.innerText = String(value);

        row.appendChild(label);
        row.appendChild(val);
        return row;
    }

    private formatLabel(key: string): string {
        const formatted = key.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').trim();
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }
}