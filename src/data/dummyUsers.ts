import type { UserProfile } from '@/types/user'

export const dummyUsers: Record<string, UserProfile> = {
  admin: {
    id: '1',
    email: 'admin@j-gis.com',
    nama: 'Admin J-GIS',
    nik: '242410101001',
    alamat: 'Sumbersari Jember',
    noHp: '085123456700',
    role: 'admin',
    lat: -8.1689,      // ← koordinat Sumbersari
    lng: 113.7021,
  },
  petugas: {
    id: '2',
    email: 'petugas@j-gis.com',
    nama: 'Petugas Lapangan',
    nik: '242410101002',
    alamat: 'Sumbersari Jember',
    noHp: '085123456701',
    role: 'petugas',
    lat: -8.1705,
    lng: 113.7180,
  },
  warga: {
    id: '3',
    email: 'sabrinanaila65@gmail.com',
    nama: 'Nayla Lisabrina Salsabella',
    nik: '242410101033',
    alamat: 'Sumbersari Jember',
    noHp: '085123456789',
    role: 'warga',
    lat: -8.1650,
    lng: 113.7090,
  },
}