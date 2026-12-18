import apiClient from '@/services/api-client';
import { extractReportRows, isApiRecord } from '@/lib/report-rows';

function getPagination(value: unknown): { currentPage: number; lastPage: number } | null {
  for (let depth = 0; depth < 5 && isApiRecord(value); depth += 1) {
    const meta = isApiRecord(value.meta) ? value.meta : {};
    const currentPage = Number(value.current_page ?? meta.current_page);
    const lastPage = Number(value.last_page ?? meta.last_page);
    if (
      Number.isSafeInteger(currentPage)
      && Number.isSafeInteger(lastPage)
      && currentPage > 0
      && lastPage >= currentPage
    ) {
      return { currentPage, lastPage };
    }

    value = value.data ?? value.laporan ?? value.reports ?? value.items;
  }

  return null;
}

export async function fetchAllApiRows(endpoint: string, token: string) {
  const headers = { Authorization: `Bearer ${token}` };
  const firstResponse = await apiClient.get(endpoint, { headers });
  const rows = extractReportRows(firstResponse.data);
  const pagination = getPagination(firstResponse.data);

  if (!pagination || pagination.currentPage >= pagination.lastPage) {
    return rows;
  }

  const remainingPages = await Promise.all(
    Array.from(
      { length: pagination.lastPage - pagination.currentPage },
      (_, index) => apiClient.get(endpoint, {
        headers,
        params: { page: pagination.currentPage + index + 1 },
      }),
    ),
  );

  return [
    ...rows,
    ...remainingPages.flatMap((response) => extractReportRows(response.data)),
  ];
}
