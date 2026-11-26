import { NextResponse } from 'next/server';
import apiClient from '@/services/api-client';

const endpoints = {
  kekeringan: '/peta/sebaran-kekeringan',
  droping: '/peta/sebaran-dropping-air',
  mataAir: '/peta/sebaran-mata-air',
  embung: '/peta/sebaran-embung',
} as const;

function toFeatureCollection(value: any) {
  let current = value;
  for (let depth = 0; depth < 4 && current; depth += 1) {
    if (current.type === 'FeatureCollection' && Array.isArray(current.features)) return current;
    current = current.data;
  }
  if (Array.isArray(value)) return { type: 'FeatureCollection', features: value };
  return { type: 'FeatureCollection', features: [] };
}

export async function GET() {
  const entries = Object.entries(endpoints) as [keyof typeof endpoints, string][];
  const results = await Promise.allSettled(entries.map(([, endpoint]) => apiClient.get(endpoint)));
  const layers: Record<string, any> = {};
  const errors: string[] = [];

  results.forEach((result, index) => {
    const [name] = entries[index];
    if (result.status === 'fulfilled') {
      layers[name] = toFeatureCollection(result.value.data);
    } else {
      layers[name] = { type: 'FeatureCollection', features: [] };
      errors.push(name);
      console.error(`Gagal mengambil indikator peta ${name}:`, result.reason?.response?.data || result.reason?.message);
    }
  });

  return NextResponse.json({ layers, unavailable: errors });
}
