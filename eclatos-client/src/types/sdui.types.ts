//src/types/sdui.types.ts

export interface UiAction {
    label: string;
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    href: string;
    payloadSchema?: Record<string, string>; // Simple key-value schema for now
}

export interface Metadata {
    responseTypeName: string;
    version: string;
}

export interface ApiEnvelope<T = any> {
    metadata: Metadata;
    data: T;
}