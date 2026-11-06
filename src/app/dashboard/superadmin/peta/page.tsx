"use client";

import dynamic from "next/dynamic";

const PetaInteraktif = dynamic(() => import('@/components/PetaInteraktif'), {
  ssr: false,
  loading: () => (
    <div className="h-screen flex justify-center items-center bg-gray-50">
      <p>Memuat Peta Pantauan...</p>
    </div>
  ),
})

export default function SuperadminPetaPage() {
  // Superadmin memantau saja
  return (
    <div className="w-full h-screen">
      <PetaInteraktif role="admin" /> 
    </div>
  )
}