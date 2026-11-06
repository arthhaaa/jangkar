"use client";

import { MapPin, Phone, FileText, X } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

interface Laporan {
  id: string;
  status: string;
  alamat: string;
  kecamatan: string;
  fotoUrl: string;
  namaPelapor: string;
  jabatanPelapor: string;
  kontak: string;
  waktu: string;
  alamatLengkap: string;
  suratTugasUrl: string; // URL file PDF/Gambar surat tugas
}

export default function KartuTugasPetugas({ laporan }: { laporan: Laporan }) {
  const [showSurat, setShowSurat] = useState(false);

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden w-full max-w-sm flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-3 border-b border-dashed border-gray-300">
          <span className="flex items-center gap-1 text-sm font-bold text-gray-700">
            <span className="w-2 h-2 rounded-full bg-red-600"></span>
            {laporan.id}
          </span>
          <span className="bg-green-100 text-green-700 border border-green-300 text-xs font-bold px-2 py-1 rounded">
            {laporan.status}
          </span>
        </div>

        {/* Konten Utama */}
        <div className="p-4 space-y-3 flex-1">
          <div>
            <h3 className="text-lg font-bold text-gray-900">{laporan.alamat}</h3>
            <p className="text-sm text-blue-600 font-medium">{laporan.kecamatan}</p>
          </div>

          <div className="relative rounded-lg overflow-hidden h-40 bg-gray-100">
            <img src={laporan.fotoUrl} alt="Dokumentasi" className="w-full h-full object-cover" />
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-2 truncate">
              Dokumentasi Lapangan: {laporan.alamat}
            </div>
          </div>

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

          <div className="flex items-start gap-1 text-xs text-gray-600 pt-2 border-t border-gray-100">
            <MapPin size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
            <p>{laporan.alamatLengkap}</p>
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="p-4 border-t border-gray-100 flex gap-3">
          <button 
            onClick={() => setShowSurat(true)}
            className="flex-1 flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 font-semibold py-2 rounded-lg text-sm hover:bg-gray-50 transition"
          >
            <FileText size={16} /> Surat Tugas
          </button>
          <Link 
            href={`/dashboard/petugas/survei/${laporan.id}`} 
            className="flex-1 bg-blue-900 hover:bg-blue-800 text-white font-bold py-2 rounded-lg text-sm text-center transition"
          >
            BUAT HASIL SURVEI
          </Link>
        </div>
      </div>

      {/* MODAL / POPUP SURAT TUGAS */}
      {showSurat && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h2 className="font-bold text-gray-800">Surat Tugas - {laporan.id}</h2>
              <button onClick={() => setShowSurat(false)} className="text-gray-500 hover:text-red-600">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-4 flex-1 overflow-auto bg-gray-200 flex justify-center">
              {/* Tampilkan PDF atau Gambar */}
              {laporan.suratTugasUrl.endsWith('.pdf') ? (
                <iframe src={laporan.suratTugasUrl} className="w-full h-[60vh] rounded" />
              ) : (
                <img src={laporan.suratTugasUrl} alt="Surat Tugas" className="max-w-full rounded shadow" />
              )}
            </div>
            
            <div className="p-4 border-t bg-gray-50 text-right">
              <button onClick={() => setShowSurat(false)} className="bg-gray-300 text-gray-800 font-bold px-4 py-2 rounded-lg text-sm">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}