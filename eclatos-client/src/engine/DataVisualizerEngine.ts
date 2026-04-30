import type { ApiEnvelope, UiAction, ViewSchema, ViewRule } from '../types/sdui.types';

export class DataVisualizerEngine {
    private container: HTMLElement;
    private schema: ViewSchema | null = null;

    constructor(containerId: string) {
        const el = document.getElementById(containerId);
        if (!el) throw new Error(`DVE Error: Container #${containerId} not found`);
        this.container = el;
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

        // --- (Around line 39) ---
        if (obj.uiActions) {
            header.appendChild(this.renderActionBar(obj.uiActions, obj, currentPath)); // Pass obj here!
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
        // 1. Resolve the UI rules for this property
        const rule = this.resolveRule(path, key);

        // 2. If the schema explicitly says to hide it, return an empty div
        if (rule.widget === 'Hidden') {
            const hiddenObj = document.createElement('div');
            hiddenObj.style.display = 'none';
            return hiddenObj;
        }

        // 3. Build the container
        const row = document.createElement('div');
        row.className = 'dve-row';

        const label = document.createElement('strong');
        // Use the Schema's custom label if provided, otherwise format the key
        label.innerText = (rule.label || this.formatLabel(key)) + ': ';
        row.appendChild(label);

        // 4. Widget Rendering Factory (Expandable later)
        const valContainer = document.createElement('span');

        if (rule.widget === 'CurrencyText' && typeof value === 'number') {
            // Apply Global Currency formatting
            const currency = rule.config?.currency || 'USD';
            valContainer.innerText = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
        }
        else if (rule.widget === 'AlertCurrencyText' && typeof value === 'number') {
            // Apply Context-Specific Alert formatting
            const currency = rule.config?.currency || 'USD';
            valContainer.innerText = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
            if (value >= (rule.config?.threshold || 0)) {
                valContainer.style.color = rule.config?.alertColor || 'red';
                valContainer.style.fontWeight = 'bold';
            }
        }
        else if (rule.widget === 'ToggleSwitch' && typeof value === 'boolean') {
            // Mocking a toggle switch text representation for now
            const tLabel = rule.config?.trueLabel || 'Yes';
            const fLabel = rule.config?.falseLabel || 'No';
            valContainer.innerText = value ? `🟢 ${tLabel}` : `🔴 ${fLabel}`;
        }
        else if (rule.widget === 'DateTimeText' && typeof value === 'string') {
            // New Explicit Date Formatter
            const dateObj = new Date(value);
            if (!isNaN(dateObj.getTime())) {
                const locale = rule.config?.locale || undefined; // undefined defaults to browser locale
                valContainer.innerText = new Intl.DateTimeFormat(locale, {
                    dateStyle: rule.config?.dateStyle || 'medium',
                    timeStyle: rule.config?.timeStyle || 'short'
                }).format(dateObj);
            } else {
                valContainer.innerText = 'Invalid Date';
            }
        }
        // --- INTELLIGENT PRIMITIVE FALLBACK (Tier 3) ---
        else {
            // Check if a raw string happens to be an ISO 8601 Date
            const isoDateRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/;
            // Also check for simple YYYY-MM-DD
            const simpleDateRegex = /^\d{4}-\d{2}-\d{2}$/;

            if (typeof value === 'string' && (isoDateRegex.test(value) || simpleDateRegex.test(value))) {
                const dateObj = new Date(value);
                if (!isNaN(dateObj.getTime())) {
                    // Automatically format it using the user's browser locale default
                    valContainer.innerText = new Intl.DateTimeFormat().format(dateObj);
                } else {
                    valContainer.innerText = value;
                }
            }
            // NEW: Array Detection
            else if (Array.isArray(value)) {
                // Check if the first item is a primitive (string/number/boolean)
                if (value.length > 0 && typeof value[0] !== 'object') {
                    const tagContainer = document.createElement('div');
                    tagContainer.className = 'dve-tag-list';

                    value.forEach(item => {
                        const tag = document.createElement('span');
                        tag.className = 'dve-tag';
                        tag.innerText = String(item);
                        tagContainer.appendChild(tag);
                    });

                    valContainer.appendChild(tagContainer);
                } else {
                    // Placeholder for when we build the Array of Objects (Data Table) logic
                    valContainer.innerText = `[Array of ${value.length} Objects]`;
                }
            } else {
                // Absolute fallback: Just dump the string/number
                valContainer.innerText = String(value);
            }
        }

        row.appendChild(valContainer);
        return row;
    }

    // --- Replace renderActionBar and add the new Modal methods below ---

    private renderActionBar(actions: Record<string, UiAction>, contextData: any, currentPath: string): HTMLElement {
        const actionBar = document.createElement('div');
        actionBar.className = 'dve-action-bar';
        for (const [key, action] of Object.entries(actions)) {
            const btn = document.createElement('button');
            btn.className = 'dve-icon-btn';
            btn.title = action.label;
            btn.innerText = this.getEmojiForAction(key);

            btn.onclick = (e) => {
                e.stopPropagation();
                // If it's an action requiring input (has a schema), open the Modal form
                if (action.payloadSchema) {
                    this.openActionModal(action, contextData, currentPath);
                } else {
                    // Quick actions (like delete or simple toggles) execute immediately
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
        const body = document.createElement('div');
        body.className = 'dve-modal-body';
        const formValues: Record<string, any> = {}; // Store user inputs here

        if (action.payloadSchema) {
            for (const [fieldKey, fieldSchema] of Object.entries(action.payloadSchema)) {
                const formGroup = document.createElement('div');
                formGroup.className = 'dve-form-group';

                // Calculate the exact path of this field (e.g., guestDetails.corporateAccountId)
                const fieldPath = currentPath ? `${currentPath}.${fieldKey}` : fieldKey;
                const rule = this.resolveRule(fieldPath, fieldKey);

                const label = document.createElement('label');
                label.innerText = rule.label || this.formatLabel(fieldKey);
                formGroup.appendChild(label);

                // --- NEW: ASYNC LOOKUP (LOV) ---
                if (rule.widget === 'AsyncLookup') {
                    const lookupContainer = document.createElement('div');
                    lookupContainer.className = 'dve-async-lookup-container';

                    const input = document.createElement('input');
                    input.type = 'text';
                    input.className = 'dve-form-input';
                    input.placeholder = 'Search...';
                    input.autocomplete = 'off';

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
                if (typeof fieldSchema === 'object' && fieldSchema.enum) {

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

                    } else {
                        // SINGLE-SELECT: Render as a Dropdown
                        const select = document.createElement('select');
                        select.className = 'dve-form-input';

                        fieldSchema.enum.forEach(opt => {
                            const optionEl = document.createElement('option');
                            optionEl.value = String(opt);
                            optionEl.innerText = String(opt);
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

                    if (fieldSchema === 'boolean') {
                        input.type = 'checkbox';
                        input.checked = contextData[fieldKey] === true;
                        input.onchange = (e) => formValues[fieldKey] = (e.target as HTMLInputElement).checked;
                        formValues[fieldKey] = input.checked;
                    } else if (fieldSchema === 'number') {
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

                body.appendChild(formGroup);
            }
        }

        // 5. Footer (Submit/Cancel)
        const footer = document.createElement('div');
        footer.className = 'dve-modal-footer';

        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'dve-btn dve-btn-cancel';
        cancelBtn.innerText = 'Cancel';
        cancelBtn.onclick = () => document.body.removeChild(overlay);

        const submitBtn = document.createElement('button');
        submitBtn.className = 'dve-btn dve-btn-submit';
        submitBtn.innerText = 'Save Changes';
        submitBtn.onclick = () => {
            // Here is where you will eventually execute the fetch()
            console.log(`Executing ${action.method} to ${action.href}`, formValues);
            alert(`Simulated saving: \n${JSON.stringify(formValues, null, 2)}`);
            document.body.removeChild(overlay);
        };

        footer.appendChild(cancelBtn);
        footer.appendChild(submitBtn);

        // 6. Assemble & Mount
        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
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
        if (key.includes('checkout')) return '🚶';
        return '⚡';
    }

    private formatLabel(key: string): string {
        const formatted = key.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').trim();
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }
}