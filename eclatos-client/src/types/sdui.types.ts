//src/types/sdui.types.ts

// Update the UiAction interface
export interface UiAction {
    label: string;
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    href: string;
    // Upgrade payloadSchema to handle objects with enums
    payloadSchema?: Record<string, string | { type: string, enum: string[] | number[] }>;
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
    globalProperties: Record<string, ViewRule>;
    pathOverrides: Record<string, ViewRule>;
}