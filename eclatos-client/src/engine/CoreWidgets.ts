// src/engine/CoreWidgets.ts
import type { IWidgetRenderer, ViewRule } from '../types/sdui.types';

export class CurrencyWidget implements IWidgetRenderer {
    render(value: any, rule: ViewRule): string {
        if (typeof value !== 'number') return String(value);
        const currency = rule.config?.currency || 'USD';
        return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
    }
}

export class AlertCurrencyWidget implements IWidgetRenderer {
    render(value: any, rule: ViewRule): HTMLElement {
        const span = document.createElement('span');
        if (typeof value !== 'number') {
            span.innerText = String(value);
            return span;
        }

        const currency = rule.config?.currency || 'USD';
        span.innerText = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);

        if (value >= (rule.config?.threshold || 0)) {
            span.style.color = rule.config?.alertColor || 'red';
            span.style.fontWeight = 'bold';
        }
        return span;
    }
}

export class ToggleSwitchWidget implements IWidgetRenderer {
    render(value: any, rule: ViewRule): string {
        const tLabel = rule.config?.trueLabel || 'Yes';
        const fLabel = rule.config?.falseLabel || 'No';
        return value ? `🟢 ${tLabel}` : `🔴 ${fLabel}`;
    }
}

export class DateTimeWidget implements IWidgetRenderer {
    render(value: any, rule: ViewRule): string {
        const dateObj = new Date(value);
        if (isNaN(dateObj.getTime())) return 'Invalid Date';
        return new Intl.DateTimeFormat(rule.config?.locale, {
            dateStyle: rule.config?.dateStyle || 'medium',
            timeStyle: rule.config?.timeStyle || 'short'
        }).format(dateObj);
    }
}

// The smart fallback widget that handles raw strings, arrays, and hidden regex sniffing
export class DefaultPrimitiveWidget implements IWidgetRenderer {
    render(value: any): HTMLElement | string {
        if (Array.isArray(value)) {
            if (value.length > 0 && typeof value[0] !== 'object') {
                const container = document.createElement('div');
                container.className = 'dve-tag-list';
                value.forEach(item => {
                    const tag = document.createElement('span');
                    tag.className = 'dve-tag';
                    tag.innerText = String(item);
                    container.appendChild(tag);
                });
                return container;
            }
            return `[Array of ${value.length} Objects]`;
        }

        if (typeof value === 'string') {
            const isoDateRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/;
            const simpleDateRegex = /^\d{4}-\d{2}-\d{2}$/;
            if (isoDateRegex.test(value) || simpleDateRegex.test(value)) {
                const dateObj = new Date(value);
                if (!isNaN(dateObj.getTime())) return new Intl.DateTimeFormat().format(dateObj);
            }
        }

        return String(value);
    }
}