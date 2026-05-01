// src/engine/FormWidgets.ts
import type { IInputRenderer, FieldSchema, ViewRule } from '../types/sdui.types';

export abstract class BaseInputWidget implements IInputRenderer {
    // Shared Validation Logic
    protected applyValidation(el: HTMLInputElement | HTMLSelectElement, schema: FieldSchema) {
        if (schema.required) el.required = true;
        if (el instanceof HTMLInputElement) {
            if (schema.minLength !== undefined) el.minLength = schema.minLength;
            if (schema.maxLength !== undefined) el.maxLength = schema.maxLength;
            if (schema.minimum !== undefined) el.min = String(schema.minimum);
            if (schema.maximum !== undefined) el.max = String(schema.maximum);
            if (schema.pattern) el.pattern = schema.pattern;
        }
    }

    abstract render(key: string, schema: FieldSchema, rule: ViewRule, val: any, onChange: (v: any) => void): HTMLElement;
}

export class TextInputWidget extends BaseInputWidget {
    render(_key: string, schema: FieldSchema, _rule: ViewRule, val: any, onChange: (v: any) => void): HTMLElement {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'dve-form-input';
        input.value = val || '';
        this.applyValidation(input, schema);
        input.oninput = (e) => onChange((e.target as HTMLInputElement).value);
        return input;
    }
}

export class NumberInputWidget extends BaseInputWidget {
    render(_key: string, schema: FieldSchema, _rule: ViewRule, val: any, onChange: (v: any) => void): HTMLElement {
        const input = document.createElement('input');
        input.type = 'number';
        input.className = 'dve-form-input';
        input.value = val || '';
        this.applyValidation(input, schema);
        input.oninput = (e) => onChange(Number((e.target as HTMLInputElement).value));
        return input;
    }
}

export class EnumSelectWidget extends BaseInputWidget {
    render(_key: string, schema: FieldSchema, _rule: ViewRule, val: any, onChange: (v: any) => void): HTMLElement {
        const select = document.createElement('select');
        select.className = 'dve-form-input';
        this.applyValidation(select, schema);

        if (schema.required && !val) {
            const def = document.createElement('option');
            def.value = ''; def.innerText = '-- Select --';
            def.disabled = true; def.selected = true;
            select.appendChild(def);
        }

        schema.enum?.forEach((opt) => {
            const optionEl = document.createElement('option');
            optionEl.value = String(opt);
            optionEl.innerText = String(opt);
            if (val === opt) optionEl.selected = true;
            select.appendChild(optionEl);
        });

        select.onchange = (e) => onChange((e.target as HTMLSelectElement).value);
        return select;
    }
}

export class AsyncLookupWidget extends BaseInputWidget {
    render(_key: string, schema: FieldSchema, rule: ViewRule, val: any, onChange: (v: any) => void): HTMLElement {
        const lookupContainer = document.createElement('div');
        lookupContainer.className = 'dve-async-lookup-container';

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'dve-form-input';
        input.placeholder = 'Search...';
        input.autocomplete = 'off';
        this.applyValidation(input, schema);

        // If we already have a value, ideally the API would have sent a companion 'Name' field, 
        // but for now, we just show the ID if it's pre-filled
        input.value = val || '';

        const dropdown = document.createElement('ul');
        dropdown.className = 'dve-autocomplete-list';

        lookupContainer.appendChild(input);
        lookupContainer.appendChild(dropdown);

        let timeoutId: number;
        const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

        input.oninput = (e) => {
            clearTimeout(timeoutId);
            const searchVal = (e.target as HTMLInputElement).value;

            if (!searchVal) {
                dropdown.style.display = 'none';
                onChange(null); // Clear state
                return;
            }

            timeoutId = setTimeout(async () => {
                try {
                    const url = `${API_BASE}${rule.config?.endpoint}?${rule.config?.queryParam}=${encodeURIComponent(searchVal)}`;
                    const res = await fetch(url);
                    const results = await res.json();

                    dropdown.innerHTML = '';
                    if (results.length > 0) {
                        results.forEach((item: any) => {
                            const li = document.createElement('li');
                            li.innerText = item[rule.config?.labelField || 'name'];
                            li.onclick = () => {
                                input.value = item[rule.config?.labelField || 'name'];
                                onChange(item[rule.config?.valueField || 'id']); // Bubble the ID up!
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

        document.addEventListener('click', (e) => {
            if (!lookupContainer.contains(e.target as Node)) {
                dropdown.style.display = 'none';
            }
        });

        return lookupContainer;
    }
}
// We will keep AsyncLookup slightly simplified here for brevity,
// but it implements the exact same interface!