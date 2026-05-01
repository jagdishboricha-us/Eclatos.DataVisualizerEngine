// src/engine/ModalManager.ts
import type { UiAction, FieldSchema, ViewRule, IInputRenderer } from '../types/sdui.types';
import { TextInputWidget, NumberInputWidget, EnumSelectWidget, AsyncLookupWidget } from './FormWidgets';

export class ModalManager {
    private inputRegistry: Map<string, IInputRenderer> = new Map();

    constructor() {
        // Register default input handlers
        this.inputRegistry.set('text', new TextInputWidget());
        this.inputRegistry.set('number', new NumberInputWidget());
        this.inputRegistry.set('select', new EnumSelectWidget());
        // You can register AsyncLookup and MultiSelect here too!
        this.inputRegistry.set('asyncLookup', new AsyncLookupWidget());
    }

    public open(action: UiAction, contextData: any, currentPath: string, resolveRule: (p: string, k: string) => ViewRule) {
        const overlay = document.createElement('div');
        overlay.className = 'dve-modal-overlay';

        const modal = document.createElement('div');
        modal.className = 'dve-modal';

        const header = document.createElement('div');
        header.className = 'dve-modal-header';
        header.innerHTML = `<h3>${action.label}</h3>`;

        const closeBtn = document.createElement('button');
        closeBtn.className = 'dve-icon-btn';
        closeBtn.innerText = '❌';
        closeBtn.onclick = () => document.body.removeChild(overlay);
        header.appendChild(closeBtn);

        const form = document.createElement('form');
        form.className = 'dve-modal-body';
        const formValues: Record<string, any> = {};

        form.onsubmit = (e) => {
            e.preventDefault();
            console.log(`Executing ${action.method} to ${action.href}`, formValues);
            alert(`Validation Passed! Saving: \n${JSON.stringify(formValues, null, 2)}`);
            document.body.removeChild(overlay);
        };

        if (action.payloadSchema) {
            for (const [fieldKey, rawSchema] of Object.entries(action.payloadSchema)) {
                // 1. Normalize Schema
                const fieldSchema: FieldSchema = typeof rawSchema === 'string'
                    ? { type: rawSchema } : rawSchema as FieldSchema;

                const fieldPath = currentPath ? `${currentPath}.${fieldKey}` : fieldKey;
                const rule = resolveRule(fieldPath, fieldKey);

                // 2. Build Container & Label
                const formGroup = document.createElement('div');
                formGroup.className = 'dve-form-group';
                const label = document.createElement('label');
                label.innerText = rule.label || this.formatLabel(fieldKey);
                if (fieldSchema.required) {
                    label.innerText += ' *';
                    label.style.color = '#b91c1c';
                }
                formGroup.appendChild(label);

                // 3. Determine Widget Type via Registry
                let widgetKey = 'text'; // Default
                if (rule.widget === 'AsyncLookup') widgetKey = 'asyncLookup';
                else if (fieldSchema.enum && fieldSchema.type !== 'array') widgetKey = 'select';
                else if (fieldSchema.enum && fieldSchema.type === 'array') widgetKey = 'multiSelect';
                else if (fieldSchema.type === 'number') widgetKey = 'number';

                const renderer = this.inputRegistry.get(widgetKey) || this.inputRegistry.get('text')!;

                // 4. Initialize State & Render
                formValues[fieldKey] = contextData[fieldKey] || null;
                const inputElement = renderer.render(
                    fieldKey,
                    fieldSchema,
                    rule,
                    contextData[fieldKey],
                    (newVal) => formValues[fieldKey] = newVal // The state callback!
                );

                formGroup.appendChild(inputElement);
                form.appendChild(formGroup);
            }
        }

        const footer = document.createElement('div');
        footer.className = 'dve-modal-footer';
        footer.innerHTML = `
            <button type="button" class="dve-btn dve-btn-cancel">Cancel</button>
            <button type="submit" class="dve-btn dve-btn-submit">Save Changes</button>
        `;
        footer.querySelector('.dve-btn-cancel')!.addEventListener('click', () => document.body.removeChild(overlay));

        form.appendChild(footer);
        modal.appendChild(header);
        modal.appendChild(form);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
    }

    private formatLabel(key: string): string {
        const formatted = key.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').trim();
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }
}