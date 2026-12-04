export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);

  if (!response.ok) {
    let detail = response.status === 413
      ? 'Tổng dung lượng yêu cầu vượt giới hạn máy chủ. Hãy giảm kích thước tài liệu và thử lại.'
      : `Request failed with status ${response.status}`;

    try {
      const body = await response.json();
      if (body?.error) detail = body.error;
    } catch {
      // Keep the status-based message when the response is not JSON.
    }

    throw new ApiError(detail, response.status);
  }

  return response.json() as Promise<T>;
}

export function jsonRequest(body: unknown, method: 'POST' | 'PATCH' = 'POST'): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}
