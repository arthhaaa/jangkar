"use client";

import { MapPin, UploadCloud } from "lucide-react";
import { useState } from "react";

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
  koordinat: string;
}

interface Props {
  laporan: Laporan;
  onRefresh: () => void; // <-- Props untuk memicu refresh data
}

export default function KartuSuratTugas({ laporan, onRefresh }: Props) {
  const [file, setFile] = useState<File | null>(null);

  const handleUpload = async () => {
    if (!file) {
      alert("Pilih file surat tugas terlebih dahulu!");
      return;
    }
    
    try {
      // TODO: Ganti dengan pemanggilan API asli Laravel-mu (Upload FormData)
      console.log("Mengunggah:", file.name);
      alert(`Surat tugas untuk ${laporan.id} berhasil diunggah.`);
      
      // Memicu refresh data di halaman induk
      onRefresh(); 
    } catch (error) {
      alert("Gagal mengunggah surat tugas.");
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden w-full max-w-sm">
      {/* Header */}
      <div className="flex justify-between items-center p-3 border-b border-dashed border-gray-300">
        <span className="flex items-center gap-1 text-sm font-bold text-gray-700">
          <span className="w-2 h-2 rounded-full bg-red-600"></span>
          {laporan.id}
        </span>
        <span className="bg-green-100 text-green-700 border border-green-300 text-xs font-bold px-2 py-1 rounded">
          DITERIMA
        </span>
      </div>

      {/* Konten */}
      <div className="p-4 space-y-3">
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

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
          <div>
            <p className="font-semibold text-gray-800">Pelapor:</p>
            <p className="font-bold text-gray-900">{laporan.namaPelapor}</p>
            <p>{laporan.jabatanPelapor}</p>
          </div>
          <div>
            <p className="font-semibold text-gray-800">Kontak Telepon:</p>
            <p className="font-bold text-blue-700">{laporan.kontak}</p>
            <p>{laporan.waktu}</p>
          </div>
        </div>

        <div className="flex items-start gap-1 text-xs text-gray-600 pt-2 border-t border-gray-100">
          <MapPin size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
          <p>{laporan.koordinat}</p>
        </div>
      </div>

      {/* Area Upload Surat Tugas */}
      <div className="p-4 border-t border-gray-100">
        <input 
          type="file" 
          id={`file-surat-${laporan.id}`} 
          className="hidden" 
          onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)} 
        />
        
        {!file ? (
          <button 
            onClick={() => document.getElementById(`file-surat-${laporan.id}`)?.click()}
            className="w-full flex items-center justify-center gap-2 bg-blue-50 border border-blue-200 text-blue-700 font-semibold py-3 rounded-lg hover:bg-blue-100 transition text-sm"
          >
            <UploadCloud size={18} />
            Pilih File Surat Tugas
          </button>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-gray-600 text-center truncate">File: <strong>{file.name}</strong></p>
            <button 
              onClick={handleUpload}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 rounded-lg text-sm transition"
            >
              UPLOAD SURAT TUGAS
            </button>
          </div>
        )}
      </div>
    </div>
  );
}