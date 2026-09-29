export type Role = 'admin' | 'petugas' | 'warga'

export interface UserProfile {
  id: string
  email: string
  nama: string
  nik: string
  alamat: string
  noHp: string
  role: Role
  lat: number      
  lng: number     
}