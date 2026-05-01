import type { ApiEnvelope, UiAction, ViewSchema, ViewRule, IWidgetRenderer, FieldSchema } from '../types/sdui.types';
import { CurrencyWidget, AlertCurrencyWidget, ToggleSwitchWidget, DateTimeWidget, DefaultPrimitiveWidget } from './CoreWidgets';
import { ModalManager } from './ModalManager';

export class DataVisualizerEngine {
    private container: HTMLElement;
    private schema: ViewSchema | null = null;
    private widgetRegistry: Map<string, IWidgetRenderer> = new Map();
    private modalManager: ModalManager;

    constructor(containerId: string) {
        const el = document.getElementById(containerId);
        if (!el) throw new Error(`DVE Error: Container #${containerId} not found`);
        this.container = el;

        // Register core widgets on boot
        this.registerWidget('CurrencyText', new CurrencyWidget());
        this.registerWidget('AlertCurrencyText', new AlertCurrencyWidget());
        this.registerWidget('ToggleSwitch', new ToggleSwitchWidget());
        this.registerWidget('DateTimeText', new DateTimeWidget());
        this.registerWidget('DefaultPrimitive', new DefaultPrimitiveWidget());
        this.modalManager = new ModalManager();
    }

    public registerWidget(name: string, renderer: IWidgetRenderer) {
        this.widgetRegistry.set(name, renderer);
    }

    // Now accepts both the data envelope AND the View Schema
    public render(envelope: ApiEnvelope, schema?: ViewSchema) {
        this.container.innerHTML = '';
        if (schema) this.schema = schema;

        const wrapper = document.createElement('div');
        wrapper.className = 'dve-root dve-layout-sequential';

        // Start recursion with an empty path at the root
        const rootContent = this.renderObject('Room Overview', envelope.data, '');
        wrapper.appendChild(rootContent);

        this.container.appendChild(wrapper);
    }

    private renderObject(title: string, obj: any, currentPath: string): HTMLElement {
        const section = document.createElement('div');
        section.className = 'dve-section';

        const header = document.createElement('div');
        header.className = 'dve-section-header';

        const heading = document.createElement('h3');
        heading.innerText = this.formatLabel(title);
        header.appendChild(heading);

        if (obj.uiActions) {
            header.appendChild(this.renderActionBar(obj.uiActions, obj, currentPath)); 
        }

        section.appendChild(header);

        const contentBody = document.createElement('div');
        contentBody.className = 'dve-section-body';

        for (const [key, value] of Object.entries(obj)) {
            if (key === 'uiActions') continue;

            // Calculate the dot-notation path for this specific property
            const propertyPath = currentPath ? `${currentPath}.${key}` : key;

            if (value === null || value === undefined) {
                contentBody.appendChild(this.renderWidget(propertyPath, key, 'N/A'));
            } else if (typeof value === 'object' && !Array.isArray(value)) {
                // Pass the path down to the next level of recursion
                contentBody.appendChild(this.renderObject(key, value, propertyPath));
            } else {
                contentBody.appendChild(this.renderWidget(propertyPath, key, value));
            }
        }

        section.appendChild(contentBody);
        return section;
    }

    // THE THREE-TIER FALLBACK LOGIC
    private resolveRule(path: string, key: string): ViewRule {
        if (!this.schema) return {}; // Failsafe: No schema, return empty rules

        // Tier 1: Context Match (Absolute Path)
        if (this.schema.pathOverrides && this.schema.pathOverrides[path]) {
            return this.schema.pathOverrides[path];
        }

        // Tier 2: Global Match (Property Name)
        if (this.schema.globalProperties && this.schema.globalProperties[key]) {
            return this.schema.globalProperties[key];
        }

        // Tier 3: Primitive Base (Handled naturally by returning an empty rule)
        return {};
    }

    private renderWidget(path: string, key: string, value: any): HTMLElement {
        const rule = this.resolveRule(path, key);

        if (rule.widget === 'Hidden') {
            const hiddenObj = document.createElement('div');
            hiddenObj.style.display = 'none';
            return hiddenObj;
        }

        const row = document.createElement('div');
        row.className = 'dve-row';

        const label = document.createElement('strong');
        label.innerText = (rule.label || this.formatLabel(key)) + ': ';
        row.appendChild(label);

        const valContainer = document.createElement('span');

        // --- NEW: THE OCP-COMPLIANT RENDER DISPATCHER ---
        // 1. Determine which widget to use
        const widgetName = rule.widget || 'DefaultPrimitive';
        const renderer = this.widgetRegistry.get(widgetName) || this.widgetRegistry.get('DefaultPrimitive')!;

        // 2. Ask the widget to render the value
        const renderedOutput = renderer.render(value, rule, key);

        // 3. Mount the output safely
        if (typeof renderedOutput === 'string') {
            valContainer.innerText = renderedOutput;
        } else {
            valContainer.appendChild(renderedOutput);
        }

        row.appendChild(valContainer);
        return row;
    }

    private renderActionBar(actions: Record<string, UiAction>, contextData: any, currentPath: string): HTMLElement {
        const actionBar = document.createElement('div');
        actionBar.className = 'dve-action-bar';
        for (const [key, action] of Object.entries(actions)) {
            const btn = document.createElement('button');
            btn.className = 'dve-icon-btn';
            btn.title = action.label;
            btn.innerHTML = this.resolveIcon(key, action);

            btn.onclick = (e) => {
                e.stopPropagation();
                if (action.payloadSchema) {
                    // THE HANDOFF! We pass the resolveRule function so the manager can check overrides
                    this.modalManager.open(action, contextData, currentPath, this.resolveRule.bind(this));
                } else {
                    alert(`Executing quick action: ${action.method} to ${action.href}`);
                }
            };
            actionBar.appendChild(btn);
        }
        return actionBar;
    }

    openActionModal(action: UiAction, contextData: any, currentPath: string) {
        // 1. Create Overlay
        const overlay = document.createElement('div');
        overlay.className = 'dve-modal-overlay';

        // 2. Create Modal Box
        const modal = document.createElement('div');
        modal.className = 'dve-modal';

        // 3. Header
        const header = document.createElement('div');
        header.className = 'dve-modal-header';
        header.innerHTML = `<h3>${action.label}</h3>`;
        const closeBtn = document.createElement('button');
        closeBtn.className = 'dve-icon-btn';
        closeBtn.innerText = '❌';
        closeBtn.onclick = () => document.body.removeChild(overlay);
        header.appendChild(closeBtn);

        // 4. Body (Dynamic Form Generation)
        const form = document.createElement('form');
        form.className = 'dve-modal-body';
        const formValues: Record<string, any> = {};

        form.onsubmit = (e) => {
            e.preventDefault(); // Stop page reload!

            // If the code reaches here, the browser has already verified all validation passes!
            console.log(`Executing ${action.method} to ${action.href}`, formValues);
            alert(`Validation Passed! Saving: \n${JSON.stringify(formValues, null, 2)}`);
            document.body.removeChild(overlay);
        };



        if (action.payloadSchema) {
            for (const [fieldKey, rawSchema] of Object.entries(action.payloadSchema)) {
                
                const formGroup = document.createElement('div');
                formGroup.className = 'dve-form-group';

                const fieldPath = currentPath ? `${currentPath}.${fieldKey}` : fieldKey;
                const rule = this.resolveRule(fieldPath, fieldKey);

                const label = document.createElement('label');
                label.innerText = rule.label || this.formatLabel(fieldKey);
                formGroup.appendChild(label);

                // Normalize shorthand strings (e.g., "string") into objects for easier parsing
                const fieldSchema: FieldSchema = typeof rawSchema === 'string'
                    ? { type: rawSchema }
                    : rawSchema as FieldSchema;

                // A helper function to apply native HTML5 validation attributes
                const applyValidation = (el: HTMLInputElement | HTMLSelectElement) => {
                    if (fieldSchema.required) {
                        el.required = true;
                        label.innerText += ' *'; // Visually indicate required
                        label.style.color = '#b91c1c'; // Dark red
                    }
                    if (el instanceof HTMLInputElement) {
                        if (fieldSchema.minLength !== undefined) el.minLength = fieldSchema.minLength;
                        if (fieldSchema.maxLength !== undefined) el.maxLength = fieldSchema.maxLength;
                        if (fieldSchema.minimum !== undefined) el.min = String(fieldSchema.minimum);
                        if (fieldSchema.maximum !== undefined) el.max = String(fieldSchema.maximum);
                        if (fieldSchema.pattern) el.pattern = fieldSchema.pattern;
                    }
                };
                // --- NEW: ASYNC LOOKUP (LOV) ---
                if (rule.widget === 'AsyncLookup') {
                    const lookupContainer = document.createElement('div');
                    lookupContainer.className = 'dve-async-lookup-container';

                    const input = document.createElement('input');
                    input.type = 'text';
                    input.className = 'dve-form-input';
                    input.placeholder = 'Search...';
                    input.autocomplete = 'off';
                    applyValidation(input);

                    const dropdown = document.createElement('ul');
                    dropdown.className = 'dve-autocomplete-list';

                    lookupContainer.appendChild(input);
                    lookupContainer.appendChild(dropdown);
                    formGroup.appendChild(lookupContainer);

                    let timeoutId: number;
                    const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
                    
                    input.oninput = (e) => {
                        clearTimeout(timeoutId);
                        const val = (e.target as HTMLInputElement).value;

                        if (!val) {
                            dropdown.style.display = 'none';
                            formValues[fieldKey] = null; // Clear state if input is empty
                            return;
                        }

                        // Debounce the network request
                        timeoutId = setTimeout(async () => {
                            try {
                                const url = `${API_BASE}${rule.config?.endpoint}?${rule.config?.queryParam}=${encodeURIComponent(val)}`;
                                const res = await fetch(url);
                                const results = await res.json();

                                dropdown.innerHTML = '';
                                if (results.length > 0) {
                                    results.forEach((item: any) => {
                                        const li = document.createElement('li');
                                        li.innerText = item[rule.config?.labelField || 'name'];
                                        li.onclick = () => {
                                            // 1. Visually update input to show the readable name
                                            input.value = item[rule.config?.labelField || 'name'];
                                            // 2. Secretly save the actual ID to the form state
                                            formValues[fieldKey] = item[rule.config?.valueField || 'id'];
                                            // 3. Hide dropdown
                                            dropdown.style.display = 'none';
                                        };
                                        dropdown.appendChild(li);
                                    });
                                    dropdown.style.display = 'block';
                                } else {
                                    dropdown.style.display = 'none';
                                }
                            } catch (err) {
                                console.error("LOV Fetch Error:", err);
                            }
                        }, rule.config?.debounceMs || 300);
                    };

                    // Close dropdown if user clicks outside
                    document.addEventListener('click', (e) => {
                        if (!lookupContainer.contains(e.target as Node)) {
                            dropdown.style.display = 'none';
                        }
                    });

                    // Init state
                    formValues[fieldKey] = contextData[fieldKey] || null;
                }

                // --- NEW: Handle Bounded Options (Enum) ---
                else if (fieldSchema.enum) {

                    if (fieldSchema.type === 'array') {
                        // MULTI-SELECT: Render as a Checkbox Group
                        const groupDiv = document.createElement('div');
                        groupDiv.className = 'dve-checkbox-group';

                        // Initialize state as an array (fallback to empty array if null)
                        formValues[fieldKey] = Array.isArray(contextData[fieldKey]) ? [...contextData[fieldKey]] : [];
                        
                        fieldSchema.enum.forEach(opt => {
                            const labelEl = document.createElement('label');
                            labelEl.className = 'dve-checkbox-label';

                            const checkbox = document.createElement('input');
                            checkbox.type = 'checkbox';
                            checkbox.value = String(opt);

                            // Check it if it already exists in the user's data
                            checkbox.checked = formValues[fieldKey].includes(opt);

                            // Update the state array on change
                            checkbox.onchange = (e) => {
                                const isChecked = (e.target as HTMLInputElement).checked;
                                if (isChecked) {
                                    formValues[fieldKey].push(opt);
                                } else {
                                    formValues[fieldKey] = formValues[fieldKey].filter((val: any) => val !== opt);
                                }
                            };

                            labelEl.appendChild(checkbox);
                            labelEl.appendChild(document.createTextNode(String(opt)));
                            groupDiv.appendChild(labelEl);
                        });
                        formGroup.appendChild(groupDiv);
                        // Note: Native HTML doesn't validate "at least one checkbox" easily,
                        // so we usually rely on backend validation for array minimums.

                    } else {
                        // SINGLE-SELECT: Render as a Dropdown
                        const select = document.createElement('select');
                        select.className = 'dve-form-input';
                        applyValidation(select); // Apply validation

                        // Add an empty default option if it's required but currently null
                        if (fieldSchema.required && !contextData[fieldKey]) {
                            const defaultOpt = document.createElement('option');
                            defaultOpt.value = '';
                            defaultOpt.innerText = '-- Select --';
                            defaultOpt.disabled = true;
                            defaultOpt.selected = true;
                            select.appendChild(defaultOpt);
                        }

                        fieldSchema.enum.forEach((opt: string | number) => {
                            const optionEl = document.createElement('option');
                            optionEl.value = String(opt);
                            optionEl.innerText = String(opt);
                            // Pre-select if it matches the current data
                            if (contextData[fieldKey] === opt) optionEl.selected = true;
                            select.appendChild(optionEl);
                        });
                        
                        select.onchange = (e) => formValues[fieldKey] = (e.target as HTMLSelectElement).value;
                        formValues[fieldKey] = select.value;
                        formGroup.appendChild(select);
                    }
                }
                // --- EXISTING: Standard primitive inputs ---
                else {
                    const input = document.createElement('input');
                    input.className = 'dve-form-input';
                    applyValidation(input); // Apply validation

                    if (fieldSchema.type === 'boolean') {
                        input.type = 'checkbox';
                        input.checked = contextData[fieldKey] === true;
                        input.onchange = (e) => formValues[fieldKey] = (e.target as HTMLInputElement).checked;
                        formValues[fieldKey] = input.checked;
                    } else if (fieldSchema.type === 'number') {
                        input.type = 'number';
                        input.value = contextData[fieldKey] || '';
                        input.oninput = (e) => formValues[fieldKey] = Number((e.target as HTMLInputElement).value);
                        formValues[fieldKey] = Number(input.value);
                    } else {
                        input.type = 'text';
                        input.value = contextData[fieldKey] || '';
                        input.oninput = (e) => formValues[fieldKey] = (e.target as HTMLInputElement).value;
                        formValues[fieldKey] = input.value;
                    }
                    formGroup.appendChild(input);
                }

                form.appendChild(formGroup);
            }
        }

        // 5. Footer (Submit/Cancel)
        const footer = document.createElement('div');
        footer.className = 'dve-modal-footer';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button'; // FIX 1: Explicitly prevent form submission
        cancelBtn.className = 'dve-btn dve-btn-cancel';
        cancelBtn.innerText = 'Cancel';
        cancelBtn.onclick = () => document.body.removeChild(overlay);

        const submitBtn = document.createElement('button');
        submitBtn.type = 'submit'; // FIX 1: This is the magic validation trigger
        submitBtn.className = 'dve-btn dve-btn-submit';
        submitBtn.innerText = 'Save Changes';
        // FIX 2: REMOVED the onclick handler entirely!

        footer.appendChild(cancelBtn);
        footer.appendChild(submitBtn);

        // 6. Assemble & Mount
        form.appendChild(footer); // FIX 3: Append footer TO THE FORM, not the modal

        modal.appendChild(header);
        modal.appendChild(form);

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        
    }

    // NEW: 3-Tier Cascading Icon Resolver
    private resolveIcon(actionKey: string, action: UiAction): string {
        const renderAsHtml = (icon: string) => {
            // If it looks like an image/SVG path or an HTML tag (like <svg> or <i class="fa fa-pencil">)
            if (icon.startsWith('<') || icon.includes('/')) return icon; 
            return icon; // Otherwise assume it's an emoji/text
        };

        // Tier 1: API explicitly overrides the icon
        if (action.icon) return renderAsHtml(action.icon);

        // Tier 2: View Schema globally maps the key
        if (this.schema?.iconMap && this.schema.iconMap[actionKey]) {
            return renderAsHtml(this.schema.iconMap[actionKey]);
        }

        // Tier 3: Engine Fallback Dictionary
        const fallbackDictionary: Record<string, string> = {
            edit: '✏️', save: '✅', update: '✅', cancel: '❌', 
            notify: '🔔', alert: '🔔', copy: '📋', delete: '🗑️', 
            remove: '🗑️', pay: '💳', checkout: '🚶'
        };

        const lowerKey = actionKey.toLowerCase();
        for (const [key, emoji] of Object.entries(fallbackDictionary)) {
            if (lowerKey.includes(key)) return emoji;
        }

        return '⚡'; 
    }

    private formatLabel(key: string): string {
        const formatted = key.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').trim();
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }
}