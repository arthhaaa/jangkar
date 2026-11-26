"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Bell, CheckCircle2, ClipboardList, Loader2, Search, UploadCloud, Users, X } from "lucide-react";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), {
  ssr: false,
  loading: () => <div style={{ minHeight: "70vh", display: "grid", placeItems: "center" }}><Loader2 className="animate-spin text-blue-600" size={38} /></div>,
});

type Petugas = {
  id: string | number;
  nama_panjang?: string;
  nama?: string;
  email?: string;
  id_role?: string;
  role?: string;
  is_active?: boolean;
};

const getStatus = (report: any) => String(report?.status_efektif || report?.status_pengaduan || report?.status || "menunggu").toLowerCase();
const placeLabel = (value: any) => typeof value === "string" || typeof value === "number"
  ? String(value)
  : value && typeof value === "object"
    ? String(value.nama_desa ?? value.nama_kecamatan ?? value.nama ?? value.label ?? "")
    : "";
const isPending = (report: any) => !["diterima", "disetujui", "approved", "sp03", "selesai", "ditolak", "rejected", "sp04"].includes(getStatus(report));
const statusLabel = (report: any) => {
  const status = getStatus(report);
  if (["diterima", "disetujui", "approved", "sp03", "selesai"].includes(status)) return "Disetujui";
  if (["ditolak", "rejected", "sp04"].includes(status)) return "Ditolak";
  if (["diproses", "proses", "sp02"].includes(status)) return "Diproses";
  return "Menunggu validasi";
};

function Info({ label, value }: { label: string; value: string }) {
  return <div style={{ minWidth: 0, padding: "10px 12px", borderRadius: 10, background: "#f8fafc" }}><div style={{ marginBottom: 4, color: "#64748b", fontSize: 11 }}>{label}</div><div style={{ color: "#0f172a", fontSize: 13, fontWeight: 650, overflowWrap: "anywhere" }}>{value}</div></div>;
}

export default function AdminLaporanPage() {
  const [laporanList, setLaporanList] = useState<any[]>([]);
  const [petugasList, setPetugasList] = useState<Petugas[]>([]);
  const [selectedLaporan, setSelectedLaporan] = useState<any | null>(null);
  const [selectedPetugas, setSelectedPetugas] = useState<string[]>([]);
  const [searchPetugas, setSearchPetugas] = useState("");
  const [pesanFeedback, setPesanFeedback] = useState("");
  const [fileSurat, setFileSurat] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const notificationContainerRef = useRef<HTMLDivElement>(null);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [reportsResponse, staffResponse] = await Promise.all([
        fetch("/api/admin-laporan", { cache: "no-store" }),
        fetch("/api/users?role=ptg", { cache: "no-store" }),
      ]);
      const [reportData, staffData] = await Promise.all([
        reportsResponse.json(), staffResponse.json(),
      ]);
      if (!reportsResponse.ok) throw new Error(reportData?.message || "Gagal mengambil data laporan.");

      const mapData = (source: any, jenis: string) => {
        const reports = source?.data || source;
        if (!Array.isArray(reports)) return [];
        return reports.map((report: any) => {
          let coordinates = report.lokasi_parsed?.coordinates || report.koordinat || report.lokasi?.coordinates || report.lokasi;
          if (coordinates && !Array.isArray(coordinates) && coordinates.coordinates) coordinates = coordinates.coordinates;
          return { ...report, jenis_laporan: jenis, koordinat: Array.isArray(coordinates) && coordinates.length >= 2 ? coordinates : null };
        }).filter((report: any) => report.koordinat);
      };

      setLaporanList([
        ...mapData(reportData.kekeringan, "kekeringan"),
        ...mapData(reportData.droping, "droping"),
        ...mapData(reportData.geolistrik, "geolistrik"),
      ]);
      const users = Array.isArray(staffData?.data) ? staffData.data : [];
      setPetugasList(users.filter((user: Petugas) => (user.id_role === "ptg" || user.role === "petugas") && user.is_active !== false));
      setErrorMsg(staffResponse.ok ? null : staffData?.message || "Titik laporan dimuat, tetapi daftar petugas gagal diambil.");
    } catch (error: any) {
      setErrorMsg(error.message || "Gagal memuat data admin.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!notificationOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!notificationContainerRef.current?.contains(event.target as Node)) setNotificationOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [notificationOpen]);

  const pendingCount = useMemo(() => laporanList.filter(isPending).length, [laporanList]);
  const pendingReports = useMemo(() => laporanList.filter(isPending).sort((first, second) => {
    const firstDate = new Date(first.created_at || first.tanggal_pelaporan || 0).getTime();
    const secondDate = new Date(second.created_at || second.tanggal_pelaporan || 0).getTime();
    return secondDate - firstDate;
  }), [laporanList]);
  const filteredPetugas = useMemo(() => {
    const query = searchPetugas.trim().toLowerCase();
    return petugasList.filter((person) => !query || `${person.nama_panjang || person.nama || ""} ${person.email || ""}`.toLowerCase().includes(query));
  }, [petugasList, searchPetugas]);

  const getFotoUrl = (url?: string) => {
    if (!url || url.startsWith("http")) return url || "";
    const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://127.0.0.1:8000";
    return `${baseUrl}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  const openReport = (report: any) => {
    setNotificationOpen(false);
    setSelectedLaporan(report);
    setSelectedPetugas([]);
    setPesanFeedback("");
    setFileSurat(null);
    setErrorMsg(null);
    setSuccessMsg(null);
    setSearchPetugas("");
  };

  const togglePetugas = (id: string) => {
    setSelectedPetugas((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 5) return current;
      return [...current, id];
    });
    setErrorMsg(null);
  };

  const handleValidasi = async (decision: "diterima" | "ditolak") => {
    if (!selectedLaporan) return;
    if (decision === "diterima" && (selectedPetugas.length < 2 || selectedPetugas.length > 5)) {
      setErrorMsg("Pilih 2 sampai 5 petugas sebelum menyetujui laporan.");
      return;
    }
    if (decision === "diterima" && !fileSurat) {
      setErrorMsg("Unggah surat tugas sebelum menyetujui laporan.");
      return;
    }
    if (decision === "ditolak" && !pesanFeedback.trim()) {
      setErrorMsg("Tuliskan alasan penolakan terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const formData = new FormData();
      formData.append("jenis_laporan", selectedLaporan.jenis_laporan);
      formData.append("laporan_id", String(selectedLaporan.id));
      formData.append("jenis_feedback", decision);
      formData.append("pesan_feedback", pesanFeedback.trim() || "Laporan disetujui dan petugas ditugaskan.");
      if (fileSurat) formData.append("surat_tugas", fileSurat);
      if (decision === "diterima") selectedPetugas.forEach((id) => formData.append("petugas_ids[]", id));

      const response = await fetch("/api/admin-validasi", { method: "POST", body: formData });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Gagal menyimpan validasi.");

      setSuccessMsg(decision === "diterima" ? "Laporan disetujui. Surat tugas dan daftar petugas telah dikirim." : "Laporan berhasil ditolak.");
      setSelectedLaporan(null);
      setSelectedPetugas([]);
      setPesanFeedback("");
      setFileSurat(null);
      await fetchData();
    } catch (error: any) {
      setErrorMsg(error.message || "Terjadi kesalahan saat memvalidasi laporan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div style={{ minHeight: "70vh", display: "grid", placeItems: "center" }}><Loader2 className="animate-spin text-blue-600" size={38} /></div>;

  return (
    <div style={{ position: "relative", height: "100vh", minHeight: 600, overflow: "hidden", background: "#f1f5f9" }}>
      <PetaInteraktif role="admin" laporanList={laporanList} onMarkerClick={openReport} isModeLapor={false} />

      <div ref={notificationContainerRef} style={{ position: "absolute", zIndex: 1200, top: 96, left: 16 }}>
        <button type="button" aria-label={`${pendingCount} laporan menunggu validasi`} aria-expanded={notificationOpen} onClick={() => setNotificationOpen((open) => !open)} style={{ position: "relative", display: "grid", placeItems: "center", width: 48, height: 48, border: "1px solid #e2e8f0", borderRadius: 15, background: "white", color: "#334155", boxShadow: "0 8px 24px #0f172a25", cursor: "pointer" }}>
          <Bell size={21} />
          <span style={{ position: "absolute", top: -7, right: -7, minWidth: 21, height: 21, display: "grid", placeItems: "center", padding: "0 4px", border: "2px solid white", borderRadius: 999, background: "#b91c1c", color: "white", fontSize: 10, fontWeight: 800 }}>{pendingCount > 99 ? "99+" : pendingCount}</span>
        </button>

        {notificationOpen && <section aria-label="Daftar laporan masuk" style={{ position: "absolute", top: 58, left: 0, width: "min(370px, calc(100vw - 32px))", maxHeight: "min(66vh, 560px)", display: "flex", flexDirection: "column", overflow: "hidden", border: "1px solid #e2e8f0", borderRadius: 15, background: "white", boxShadow: "0 16px 40px #0f172a30" }}>
          <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "14px 16px", borderBottom: "1px solid #e2e8f0" }}>
            <div><strong style={{ color: "#0f172a", fontSize: 14 }}>Laporan masuk</strong><div style={{ marginTop: 3, color: "#64748b", fontSize: 11 }}>{pendingCount} menunggu validasi</div></div>
            <button type="button" aria-label="Tutup notifikasi" onClick={() => setNotificationOpen(false)} style={{ display: "grid", placeItems: "center", width: 30, height: 30, border: 0, borderRadius: 8, background: "#f1f5f9", color: "#475569", cursor: "pointer" }}><X size={17} /></button>
          </header>
          <div style={{ overflowY: "auto", padding: 8 }}>
            {pendingReports.length ? pendingReports.map((report) => <button key={`${report.jenis_laporan}-${report.id}`} type="button" onClick={() => openReport(report)} style={{ display: "block", width: "100%", padding: "11px 10px", border: 0, borderRadius: 10, background: "white", textAlign: "left", cursor: "pointer" }} onMouseEnter={(event) => { event.currentTarget.style.background = "#f8fafc" }} onMouseLeave={(event) => { event.currentTarget.style.background = "white" }}>
              <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                <strong style={{ color: "#0f172a", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{report.alamat_lokasi?.split(",")[0] || placeLabel(report.nama_desa || report.desa) || "Lokasi laporan"}</strong>
                <span style={{ flexShrink: 0, padding: "3px 7px", borderRadius: 999, background: "#fff7ed", color: "#c2410c", fontSize: 9, fontWeight: 800 }}>BARU</span>
              </span>
              <span style={{ display: "block", marginTop: 4, color: "#475569", fontSize: 11 }}>{report.nama_pelapor || report.nama || "Pelapor"} · {report.jenis_laporan === "droping" ? "Dropping air" : report.jenis_laporan === "geolistrik" ? "Geolistrik" : "Kekeringan"}</span>
              <span style={{ display: "block", marginTop: 3, color: "#94a3b8", fontSize: 10 }}>{[placeLabel(report.desa || report.nama_desa), placeLabel(report.kecamatan)].filter(Boolean).join(", ") || "Wilayah tidak tersedia"}</span>
            </button>) : <div style={{ padding: "24px 12px", color: "#64748b", fontSize: 12, textAlign: "center" }}>Tidak ada laporan yang menunggu validasi.</div>}
          </div>
        </section>}
      </div>

      {(errorMsg || successMsg) && !selectedLaporan && <div role="status" style={{ position: "absolute", zIndex: 1100, left: 16, bottom: 20, maxWidth: 420, padding: "12px 16px", borderRadius: 12, background: "white", color: errorMsg ? "#b91c1c" : "#047857", boxShadow: "0 8px 24px #0f172a20", fontSize: 13 }}>{errorMsg || successMsg}</div>}

      {selectedLaporan && (
        <aside style={{ position: "absolute", zIndex: 1000, inset: "96px 16px 16px auto", display: "flex", flexDirection: "column", width: "min(460px, calc(100vw - 32px))", overflow: "hidden", border: "1px solid #e2e8f0", borderRadius: 18, background: "white", boxShadow: "0 16px 45px #0f172a35" }}>
          <header style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, padding: "18px 20px", borderBottom: "1px solid #e2e8f0" }}>
            <div>
              <div style={{ color: "#64748b", fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase" }}>Detail & validasi</div>
              <h2 style={{ margin: "5px 0 0", color: "#0f172a", fontSize: 20 }}>{selectedLaporan.alamat_lokasi?.split(",")[0] || "Lokasi laporan"}</h2>
              <div style={{ marginTop: 4, color: "#64748b", fontSize: 12 }}>#{selectedLaporan.id || "-"}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ padding: "6px 9px", borderRadius: 999, background: isPending(selectedLaporan) ? "#fff7ed" : getStatus(selectedLaporan).includes("tolak") || getStatus(selectedLaporan) === "sp04" ? "#fef2f2" : "#ecfdf5", color: isPending(selectedLaporan) ? "#c2410c" : getStatus(selectedLaporan).includes("tolak") || getStatus(selectedLaporan) === "sp04" ? "#b91c1c" : "#047857", fontSize: 10, fontWeight: 800, whiteSpace: "nowrap" }}>{statusLabel(selectedLaporan)}</span>
              <button type="button" aria-label="Tutup detail laporan" title="Tutup detail" onClick={() => setSelectedLaporan(null)} style={{ display: "grid", placeItems: "center", width: 34, height: 34, flexShrink: 0, border: "1px solid #fecaca", borderRadius: 9, background: "#fee2e2", color: "#b91c1c", cursor: "pointer" }}><X size={19} /></button>
            </div>
          </header>

          <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
            {Array.isArray(selectedLaporan.fotos) && selectedLaporan.fotos.length > 0 ? (
              <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto" }}>
                {selectedLaporan.fotos.map((photo: any, index: number) => <img key={photo.id || index} src={getFotoUrl(photo.url_foto || photo.url)} alt={`Foto laporan ${index + 1}`} style={{ flex: "0 0 auto", width: 160, height: 116, objectFit: "cover", borderRadius: 12, background: "#f1f5f9" }} />)}
              </div>
            ) : <div style={{ display: "grid", placeItems: "center", height: 92, marginBottom: 16, border: "1px dashed #cbd5e1", borderRadius: 12, color: "#94a3b8", fontSize: 13 }}>Tidak ada foto terlampir</div>}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
              <Info label="Pelapor" value={selectedLaporan.nama_pelapor || selectedLaporan.nama || "-"} />
              <Info label="Kontak" value={selectedLaporan.kontak_pelapor || selectedLaporan.no_hp || "-"} />
              <Info label="Desa" value={placeLabel(selectedLaporan.desa || selectedLaporan.nama_desa) || "-"} />
              <Info label="Kecamatan" value={placeLabel(selectedLaporan.kecamatan) || "-"} />
              <Info label="Jenis laporan" value={selectedLaporan.jenis_laporan === "droping" ? "Dropping air" : selectedLaporan.jenis_laporan === "geolistrik" ? "Geolistrik" : "Kekeringan"} />
              <Info label="Tanggal laporan" value={selectedLaporan.tanggal_pelaporan || selectedLaporan.created_at || "-"} />
            </div>
            <section style={{ marginBottom: 16 }}>
              <div style={fieldLabel}>Alamat lokasi</div>
              <div style={{ color: "#334155", fontSize: 13, lineHeight: 1.55 }}>{selectedLaporan.alamat_lokasi || "Alamat tidak tersedia"}</div>
            </section>
            <section style={{ marginBottom: 18, padding: 12, borderRadius: 12, background: "#f8fafc" }}>
              <div style={{ ...fieldLabel, marginBottom: 6 }}>Deskripsi laporan</div>
              <div style={{ color: "#334155", fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selectedLaporan.deskripsi || selectedLaporan.keterangan || "Pelapor tidak menambahkan deskripsi."}</div>
            </section>

            {isPending(selectedLaporan) ? (
              <>
                <section style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7, color: "#0f172a", fontSize: 14, fontWeight: 750 }}><Users size={17} /> Petugas lapangan</div>
                    <span style={{ color: selectedPetugas.length >= 2 ? "#047857" : "#b45309", fontSize: 11, fontWeight: 700 }}>{selectedPetugas.length}/5 · pilih 2–5</span>
                  </div>
                  <div style={{ position: "relative", marginBottom: 8 }}>
                    <Search size={15} color="#94a3b8" style={{ position: "absolute", top: 10, left: 10 }} />
                    <input value={searchPetugas} onChange={(event) => setSearchPetugas(event.target.value)} placeholder="Cari nama petugas" style={{ ...inputStyle, paddingLeft: 32 }} />
                  </div>
                  <div style={{ display: "grid", gap: 7, maxHeight: 168, overflowY: "auto", paddingRight: 3 }}>
                    {filteredPetugas.map((person) => {
                      const id = String(person.id);
                      const checked = selectedPetugas.includes(id);
                      return <label key={id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", border: `1px solid ${checked ? "#0d9488" : "#e2e8f0"}`, borderRadius: 10, background: checked ? "#f0fdfa" : "white", cursor: "pointer" }}>
                        <input type="checkbox" checked={checked} disabled={!checked && selectedPetugas.length >= 5} onChange={() => togglePetugas(id)} />
                        <span style={{ minWidth: 0, flex: 1 }}><span style={{ display: "block", color: "#1e293b", fontSize: 13, fontWeight: 650 }}>{person.nama_panjang || person.nama || person.email || `Petugas ${id}`}</span>{person.email && <span style={{ display: "block", color: "#94a3b8", fontSize: 11 }}>{person.email}</span>}</span>
                        {checked && <CheckCircle2 size={16} color="#0d9488" />}
                      </label>;
                    })}
                    {!filteredPetugas.length && <div style={{ padding: 12, borderRadius: 10, background: "#f8fafc", color: "#64748b", fontSize: 12 }}>{petugasList.length ? "Petugas tidak ditemukan." : "Daftar petugas aktif tidak tersedia."}</div>}
                  </div>
                </section>

                <section style={{ marginBottom: 14 }}>
                  <label htmlFor="catatan-validasi" style={{ ...fieldLabel, display: "block", marginBottom: 6 }}>Instruksi untuk petugas / alasan penolakan</label>
                  <textarea id="catatan-validasi" value={pesanFeedback} onChange={(event) => setPesanFeedback(event.target.value)} rows={3} placeholder="Contoh: lakukan pengecekan kondisi sumber air di lokasi" style={{ ...inputStyle, resize: "vertical" }} />
                </section>

                <section style={{ marginBottom: 16 }}>
                  <div style={{ ...fieldLabel, marginBottom: 6 }}>Surat tugas <span style={{ color: "#dc2626" }}>* wajib saat menyetujui</span></div>
                  <input ref={fileInputRef} type="file" accept=".pdf,image/*" onChange={(event) => setFileSurat(event.target.files?.[0] || null)} style={{ display: "none" }} />
                  <button type="button" onClick={() => fileInputRef.current?.click()} style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "center", gap: 8, padding: 12, border: `1px dashed ${fileSurat ? "#0d9488" : "#94a3b8"}`, borderRadius: 10, background: fileSurat ? "#f0fdfa" : "#f8fafc", color: fileSurat ? "#0f766e" : "#475569", fontSize: 12, fontWeight: 650, cursor: "pointer" }}><UploadCloud size={17} />{fileSurat?.name || "Pilih surat tugas (PDF atau gambar)"}</button>
                </section>

                {errorMsg && <div role="alert" style={{ marginBottom: 12, padding: "10px 12px", borderRadius: 10, background: "#fef2f2", color: "#b91c1c", fontSize: 12 }}>{errorMsg}</div>}
                <div style={{ display: "grid", gridTemplateColumns: "0.8fr 1.2fr", gap: 9 }}>
                  <button type="button" disabled={isSubmitting} onClick={() => void handleValidasi("ditolak")} style={{ ...buttonStyle, background: "#fff", color: "#b91c1c", border: "1px solid #fecaca" }}>Tolak laporan</button>
                  <button type="button" disabled={isSubmitting} onClick={() => void handleValidasi("diterima")} style={{ ...buttonStyle, background: "#0d9488", color: "white", border: "1px solid #0d9488" }}>{isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />} Setujui & kirim tugas</button>
                </div>
              </>
            ) : (
              <div style={{ padding: 14, borderRadius: 12, background: getStatus(selectedLaporan).includes("tolak") || getStatus(selectedLaporan) === "sp04" ? "#fef2f2" : "#ecfdf5", color: "#334155" }}>
                <strong style={{ fontSize: 14 }}>{statusLabel(selectedLaporan)}</strong>
                {selectedLaporan.feedback?.pesan_feedback && <p style={{ margin: "7px 0 0", fontSize: 12, lineHeight: 1.5 }}>{selectedLaporan.feedback.pesan_feedback}</p>}
                {Array.isArray(selectedLaporan.petugas) && selectedLaporan.petugas.length > 0 && <p style={{ margin: "8px 0 0", fontSize: 12 }}>Petugas: {selectedLaporan.petugas.map((person: any) => person.nama_panjang || person.nama).filter(Boolean).join(", ")}</p>}
                <Link href="/dashboard/admin/rekap-survey/lapangan" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 12, padding: 10, borderRadius: 9, background: "#2563eb", color: "white", textDecoration: "none", fontSize: 12, fontWeight: 700 }}><ClipboardList size={16} /> Lihat hasil survei</Link>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}

const fieldLabel: React.CSSProperties = { color: "#64748b", fontSize: 11, fontWeight: 700 };
const inputStyle: React.CSSProperties = { boxSizing: "border-box", width: "100%", border: "1px solid #cbd5e1", borderRadius: 9, padding: "9px 10px", background: "#fff", color: "#1e293b", fontSize: 12, outline: "none" };
const buttonStyle: React.CSSProperties = { display: "flex", minHeight: 42, alignItems: "center", justifyContent: "center", gap: 7, padding: "9px 10px", borderRadius: 10, fontSize: 12, fontWeight: 750, cursor: "pointer" };
