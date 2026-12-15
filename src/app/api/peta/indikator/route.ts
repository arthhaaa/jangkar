import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';
import { isApiRecord } from '@/lib/report-rows';
import { toApiErrorInfo } from '@/lib/api-error-info';

const endpoints = {
  kekeringan: '/peta/sebaran-kekeringan',
  droping: '/peta/sebaran-dropping-air',
  mataAir: '/peta/sebaran-mata-air',
  embung: '/peta/sebaran-embung',
} as const;

type FeatureCollectionPayload = { type: 'FeatureCollection'; features: unknown[] };

function toFeatureCollection(value: unknown): FeatureCollectionPayload {
  let current: unknown = value;
  for (let depth = 0; depth < 4 && isApiRecord(current); depth += 1) {
    if (current.type === 'FeatureCollection' && Array.isArray(current.features)) {
      return { type: 'FeatureCollection', features: current.features };
    }
    current = current.data;
  }
  if (Array.isArray(value)) return { type: 'FeatureCollection', features: value };
  return { type: 'FeatureCollection', features: [] };
}

export async function GET() {
  const entries = Object.entries(endpoints) as [keyof typeof endpoints, string][];
  const results = await Promise.allSettled(entries.map(([, endpoint]) => apiClient.get(endpoint)));
  const layers: Record<string, FeatureCollectionPayload> = {};
  const errors: string[] = [];

  results.forEach((result, index) => {
    const [name] = entries[index];
    if (result.status === 'fulfilled') {
      layers[name] = toFeatureCollection(result.value.data);
    } else {
      layers[name] = { type: 'FeatureCollection', features: [] };
      errors.push(name);
      const apiError = toApiErrorInfo(result.reason);
      console.error(`Gagal mengambil indikator peta ${name}:`, apiError.response?.data || apiError.message);
    }
  });

  return NextResponse.json({ layers, unavailable: errors });
}
