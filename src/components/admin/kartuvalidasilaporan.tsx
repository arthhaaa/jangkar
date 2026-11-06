"use client";

import { MapPin, Phone } from "lucide-react";

interface Laporan {
  id: string;
  status: "MENUNGGU VALIDASI" | "DITERIMA" | "DITOLAK";
  alamat: string;
  kecamatan: string;
  fotoUrl: string;
  namaPelapor: string;
  jabatanPelapor: string;
  kontak: string;
  waktu: string;
  alamatLengkap: string;
  koordinat: string;
}

interface Props {
  laporan: Laporan;
  onRefresh: () => void; // <-- Props untuk memicu refresh data
}

export default function KartuValidasiLaporan({ laporan, onRefresh }: Props) {
  const handleTerima = async () => {
    try {
      // TODO: Ganti dengan pemanggilan API asli Laravel-mu
      // await fetch(`/api/v1/laporan-kekeringan/${laporan.id}/validasi`, { method: 'PATCH', body: JSON.stringify({ status: 'DITERIMA' }) });
      
      console.log("Laporan Diterima:", laporan.id);
      alert(`Laporan ${laporan.id} telah diterima.`);
      
      // Memicu refresh data di halaman induk
      onRefresh(); 
    } catch (error) {
      alert("Gagal memvalidasi laporan.");
    }
  };

  const handleTolak = async () => {
    try {
      // TODO: Ganti dengan pemanggilan API asli Laravel-mu
      console.log("Laporan Ditolak:", laporan.id);
      alert(`Laporan ${laporan.id} ditolak.`);
      
      onRefresh(); 
    } catch (error) {
      alert("Gagal menolak laporan.");
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden w-full max-w-sm">
      {/* Header Status */}
      <div className="flex justify-between items-center p-3 border-b border-dashed border-gray-300">
        <span className="flex items-center gap-1 text-sm font-bold text-gray-700">
          <span className="w-2 h-2 rounded-full bg-red-600"></span>
          {laporan.id}
        </span>
        <span className="bg-orange-100 text-orange-700 border border-orange-300 text-xs font-bold px-2 py-1 rounded">
          {laporan.status}
        </span>
      </div>

      {/* Konten Utama */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="text-lg font-bold text-gray-900">{laporan.alamat}</h3>
          <p className="text-sm text-blue-600 font-medium">{laporan.kecamatan}</p>
        </div>

        {/* Foto Dokumentasi */}
        <div className="relative rounded-lg overflow-hidden h-40 bg-gray-100">
          <img src={laporan.fotoUrl} alt="Dokumentasi" className="w-full h-full object-cover" />
          <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-2 truncate">
            Dokumentasi Lapangan: {laporan.alamat}
          </div>
        </div>

        {/* Info Pelapor */}
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
          <div>
            <p className="font-semibold text-gray-800">Pelapor:</p>
            <p className="font-bold text-gray-900">{laporan.namaPelapor}</p>
            <p>{laporan.jabatanPelapor}</p>
          </div>
          <div>
            <p className="font-semibold text-gray-800">Kontak Telepon:</p>
            <p className="font-bold text-blue-700 flex items-center gap-1">
              <Phone size={12} /> {laporan.kontak}
            </p>
            <p>{laporan.waktu}</p>
          </div>
        </div>

        {/* Koordinat */}
        <div className="flex items-start gap-1 text-xs text-gray-600 pt-2 border-t border-gray-100">
          <MapPin size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
          <p>{laporan.alamatLengkap}</p>
        </div>
      </div>

      {/* Tombol Aksi */}
      <div className="p-4 flex gap-3">
        <button 
          onClick={handleTolak}
          className="flex-1 bg-red-700 hover:bg-red-800 text-white font-bold py-2 rounded-lg text-sm transition"
        >
          DITOLAK
        </button>
        <button 
          onClick={handleTerima}
          className="flex-1 bg-teal-700 hover:bg-teal-800 text-white font-bold py-2 rounded-lg text-sm transition"
        >
          DITERIMA
        </button>
      </div>
    </div>
  );
}