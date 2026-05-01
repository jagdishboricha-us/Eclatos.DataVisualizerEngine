//src/types/sdui.types.ts
export interface FieldSchema {
    type: string;
    enum?: string[] | number[];
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    minimum?: number;
    maximum?: number;
    pattern?: string;
    errorMessage?: string; // Optional custom message
}


export interface UiAction {
    label: string;
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    href: string;
    icon?: string;
    payloadSchema?: Record<string, string | FieldSchema>;
}

export interface Metadata {
    responseTypeName: string;
    version: string;
}

export interface ApiEnvelope<T = any> {
    metadata: Metadata;
    data: T;
}

export interface ViewRule {
    widget?: string;
    label?: string;
    config?: Record<string, any>;
}

export interface ViewSchema {
    version: string;
    iconMap?: Record<string, string>;
    globalProperties: Record<string, ViewRule>;
    pathOverrides: Record<string, ViewRule>;
}

export interface IWidgetRenderer {
    render(value: any, rule: ViewRule, key: string): HTMLElement | string;
}

export interface IInputRenderer {
    render(
        fieldKey: string,
        fieldSchema: FieldSchema,
        viewRule: ViewRule,
        initialValue: any,
        onChange: (newValue: any) => void
    ): HTMLElement;
}