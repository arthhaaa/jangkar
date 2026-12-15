type ApiErrorData = Record<string, unknown> & {
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

export type ApiErrorInfo = {
  message?: string;
  status?: number;
  response?: {
    status?: number;
    data?: ApiErrorData;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeErrors(value: unknown): ApiErrorData['errors'] {
  if (!isRecord(value)) return undefined;

  return Object.fromEntries(
    Object.entries(value).map(([key, messages]) => [
      key,
      Array.isArray(messages) ? messages.filter((message): message is string => typeof message === 'string') : undefined,
    ]),
  );
}

export function toApiErrorInfo(error: unknown): ApiErrorInfo {
  if (!isRecord(error)) return {};

  const rawResponse = isRecord(error.response) ? error.response : undefined;
  const rawData = rawResponse && isRecord(rawResponse.data) ? rawResponse.data : undefined;
  const responseStatus = typeof rawResponse?.status === 'number' ? rawResponse.status : undefined;
  const status = typeof error.status === 'number' ? error.status : undefined;
  const message = typeof error.message === 'string' ? error.message : undefined;

  return {
    message,
    status,
    response: rawResponse
      ? {
          status: responseStatus,
          data: rawData
            ? {
                ...rawData,
                message: typeof rawData.message === 'string' ? rawData.message : undefined,
                errors: normalizeErrors(rawData.errors),
              }
            : undefined,
        }
      : undefined,
  };
}
