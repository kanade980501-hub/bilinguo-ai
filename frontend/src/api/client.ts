import { Platform } from 'react-native';

import type {
  HealthResponse,
  Lesson,
  LessonGenerationRequest,
  LessonListResponse,
} from '../types/api';

const simulatorBaseUrl = Platform.select({
  android: 'http://10.0.2.2:8000/api/v1',
  default: 'http://127.0.0.1:8000/api/v1',
});

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? simulatorBaseUrl;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: string };
      message = body.detail ?? message;
    } catch {
      // Keep the HTTP fallback message when the body is not JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/health');
}

export function getLessons(): Promise<LessonListResponse> {
  return request<LessonListResponse>('/lessons?limit=1');
}

export function generateLesson(payload: LessonGenerationRequest): Promise<Lesson> {
  return request<Lesson>('/lessons/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

