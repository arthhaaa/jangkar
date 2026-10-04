'use client'

import dynamic from 'next/dynamic'

const LocationMap = dynamic(() => import('@/components/LocationMap'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        width: '100%',
        height: 400,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#999',
      }}
    >
      Memuat peta...
    </div>
  ),
})

interface Props {
  lat: number
  lng: number
  nama?: string
  alamat?: string
  label?: string
}

export default function LocationMapWrapper(props: Props) {
  return <LocationMap {...props} />
}