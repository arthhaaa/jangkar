"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, Loader2, MapPin, Users, X } from "lucide-react";
import DocumentUploadField from "@/components/DocumentUploadField";
import { collectReportPhotos, resolveReportPhotoUrl } from "@/lib/report-photos";
import { getTeamPetugasNames } from "@/lib/team-petugas";
import { showPopupNotification } from "@/lib/popup-notifications";
import { toApiErrorInfo } from '@/lib/api-error-info';


const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { ssr: false });

type Petugas = {
  id: string | number;
  nama_panjang?: string;
  nama?: string;
  email?: string;
  role?: string;
  id_role?: string;
  is_active?: boolean;
};

const statusLaporan = (laporan: any) => String(
  laporan?.status_efektif || laporan?.status_pengaduan || laporan?.status || "menunggu",
).toLowerCase();

const laporanMasihMenunggu = (laporan: any) => ![
  "sp02", "diproses", "proses", "sp03", "diterima", "disetujui", "selesai", "approved", "sp04", "ditolak", "rejected",
].includes(statusLaporan(laporan));

const formatStatus = (laporan: any) => {
  const status = statusLaporan(laporan);
  if (["sp03", "diterima", "disetujui", "selesai", "approved"].includes(status)) return "Disetujui";
  if (["sp04", "ditolak", "rejected"].includes(status)) return "Ditolak";
  if (["sp02", "diproses", "proses"].includes(status)) return "Diproses";
  return "Menunggu validasi";
};

const formatSektor = (laporan: any) => {
  const raw = laporan?.sektor || laporan?.tujuan_droping?.nama_tujuan || laporan?.tujuan_droping || laporan?.id_tujuan_droping || "";
  const value = String(raw).toLowerCase();
  const labels: Record<string, string> = {
    tda01: "Rumah Tangga",
    tda02: "Sawah / Kebun",
    tda03: "Lainnya",
    tda04: "Peternakan",
    rumah: "Rumah Tangga",
    rumah_tangga: "Rumah Tangga",
    "rumah tangga": "Rumah Tangga",
    kebun: "Sawah / Kebun",
    sawah: "Sawah / Kebun",
    "kebun/tani": "Kebun / Tani",
    lain: "Lainnya",
    peternakan: "Peternakan",
    lainnya: "Lainnya",
  };
  return labels[value] || value || "Belum dicantumkan";
};

function asPoint(raw: any): [number, number] | null {
  let value = raw;
  if (typeof value === "string") {
    try { value = JSON.parse(value); } catch { return null; }
  }
  if (value?.coordinates) value = value.coordinates;
  if (!Array.isArray(value) || value.length < 2) return null;
  const first = Number(value[0]);
  const second = Number(value[1]);
  return Number.isFinite(first) && Number.isFinite(second) ? [first, second] : null;
}

function getAdminFeedbackHistory(report: any): any[] {
  const values = [report?.feedbacks, report?.riwayat_feedback, report?.riwayat, report?.feedback, report?.feedback_terakhir, report?.latest_feedback]
    .flatMap((value) => Array.isArray(value) ? value : value ? [value] : []);
  const seen = new Set<string>();
  return values.filter((item) => {
    if (!item || typeof item !== "object") return false;
    const key = String(item.id ?? `${item.jenis_feedback ?? item.status ?? ""}:${item.created_at ?? ""}:${item.pesan_feedback ?? ""}`);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function getFeedbackDocuments(feedback: any): { label: string; url: string }[] {
  const direct = [feedback?.surat_tugas_url, feedback?.url_surat_tugas, feedback?.file_surat_tugas, feedback?.surat_tugas];
  let attachments = feedback?.lampiran ?? feedback?.lampirans ?? feedback?.attachments ?? feedback?.media;
  if (typeof attachments === "string" && /^[\[{]/.test(attachments.trim())) {
    try { attachments = JSON.parse(attachments); } catch { attachments = [attachments]; }
  }
  const paths = [...direct, ...(Array.isArray(attachments) ? attachments : attachments ? [attachments] : [])];
  return Array.from(new Set(paths.map((item) => {
    const path = typeof item === "string" ? item : item?.url_file ?? item?.url ?? item?.file_url ?? item?.path ?? item?.file_path ?? item?.nama_file;
    return typeof path === "string" && path.trim() ? resolveReportPhotoUrl(path) : "";
  }).filter(Boolean))).map((url, index) => ({ label: index === 0 ? "Buka dokumen admin" : `Buka dokumen ${index + 1}`, url }));
}

export default function AdminPengajuanDroppingPage() {
  const [laporanList, setLaporanList] = useState<any[]>([]);
  const [petugasList, setPetugasList] = useState<Petugas[]>([]);
  const [selectedLaporan, setSelectedLaporan] = useState<any | null>(null);
  const [selectedPetugas, setSelectedPetugas] = useState<string[]>([]);
  const [pesanFeedback, setPesanFeedback] = useState("");
  const [volumeKirim, setVolumeKirim] = useState(0);
  const [fileSurat, setFileSurat] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [reportsResponse, mapResponse, staffResponse] = await Promise.all([
        fetch("/api/admin-dropping", { cache: "no-store" }),
        fetch("/api/admin-laporan", { cache: "no-store" }),
        fetch("/api/users?role=ptg", { cache: "no-store" }),
      ]);
      const [reportsJson, mapJson, staffJson] = await Promise.all([
        reportsResponse.json(), mapResponse.json(), staffResponse.json(),
      ]);
      if (!reportsResponse.ok) throw new Error(reportsJson?.message || "Gagal memuat pengajuan dropping.");
      if (!staffResponse.ok) throw new Error(staffJson?.message || "Gagal memuat daftar petugas.");

      const rawReports = Array.isArray(reportsJson?.pengajuan) ? reportsJson.pengajuan : [];
      const mapReports = Array.isArray(mapJson?.droping) ? mapJson.droping : [];
      const mapById = new Map<string, any>(mapReports.map((report: any) => [String(report.id), report]));
      const reportsById = new Map<string, any>();
      [...mapReports, ...rawReports].forEach((report: any) => {
        const id = report?.id ?? report?.id_laporan ?? report?.laporan_id;
        if (id != null) reportsById.set(String(id), { ...reportsById.get(String(id)), ...report });
      });
      const normalized = Array.from(reportsById.values()).map((report: any) => {
        const mapReport = mapById.get(String(report.id ?? report.id_laporan ?? report.laporan_id));
        const point = asPoint(report.koordinat || report.lokasi_parsed || report.lokasi)
          || asPoint(mapReport?.koordinat);
        return {
          ...mapReport,
          ...report,
          jenis_laporan: "droping",
          koordinat: point,
        };
      });
      setLaporanList(normalized.filter((report: any) => report.koordinat));

      const users = Array.isArray(staffJson?.data) ? staffJson.data : [];
      setPetugasList(users.filter((user: Petugas) =>
        (user.id_role === "ptg" || user.role === "petugas") && user.is_active !== false,
      ));
    } catch (error) {
    const apiError = toApiErrorInfo(error);
      setErrorMsg(apiError.message || "Gagal memuat data pengajuan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(); }, [fetchData]);

  const pendingCount = useMemo(() => laporanList.filter(laporanMasihMenunggu).length, [laporanList]);
  const getFotoUrl = (url: string) => resolveReportPhotoUrl(url);
  const selectedReportPhotos = selectedLaporan ? collectReportPhotos(selectedLaporan) : [];

  const togglePetugas = (id: string) => {
    setSelectedPetugas((current) => {
      if (current.includes(id)) return current.filter((selectedId) => selectedId !== id);
      if (current.length >= 5) {
        setErrorMsg("Maksimal 5 petugas untuk satu penugasan.");
        return current;
      }
      setErrorMsg(null);
      return [...current, id];
    });
  };

  const handleValidasi = async (decision: "diterima" | "ditolak") => {
    if (!selectedLaporan) return;
    if (decision === "diterima" && !fileSurat) return setErrorMsg("Unggah surat tugas sebelum menyetujui pengajuan.");
    if (decision === "diterima" && (!Number.isSafeInteger(volumeKirim) || volumeKirim <= 0)) {
      return setErrorMsg("Masukkan volume air yang akan dikirim dalam liter, lebih dari 0.");
    }
    if (decision === "diterima" && (selectedPetugas.length < 2 || selectedPetugas.length > 5)) {
      return setErrorMsg("Pilih 2 sampai 5 petugas untuk surat tugas.");
    }
    if (decision === "ditolak" && !pesanFeedback.trim()) return setErrorMsg("Tuliskan alasan penolakan.");

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const formData = new FormData();
      formData.append("jenis_laporan", "droping");
      formData.append("laporan_id", String(selectedLaporan.id));
      formData.append("jenis_feedback", decision);
      formData.append("pesan_feedback", pesanFeedback.trim() || "Pengajuan disetujui dan petugas ditugaskan.");
      if (decision === "diterima") formData.append("volume_air", String(volumeKirim));
      if (fileSurat) formData.append("surat_tugas", fileSurat);
      if (decision === "diterima") formData.append("petugas_ids", JSON.stringify(selectedPetugas));

      const response = await fetch("/api/admin-validasi", { method: "POST", body: formData });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Gagal menyimpan validasi dan penugasan.");

      const successMessage = decision === "diterima" ? "Pengajuan disetujui dan surat tugas dikirim." : "Pengajuan ditolak.";
      setSuccessMsg(successMessage); showPopupNotification('success', successMessage);
      setSelectedLaporan(null);
      setSelectedPetugas([]);
      setPesanFeedback("");
      setFileSurat(null);
      await fetchData();
    } catch (error) {
    const apiError = toApiErrorInfo(error);
      const message = apiError.message || "Terjadi kesalahan saat memvalidasi pengajuan."; setErrorMsg(message); showPopupNotification('error', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openLaporan = (laporan: any) => {
    setSelectedLaporan(laporan);
    setSelectedPetugas([]);
    setPesanFeedback("");
    setVolumeKirim(Number(laporan.volume_air || 0));
    setFileSurat(null);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  if (loading) return <div style={{ minHeight: "70vh", display: "grid", placeItems: "center" }}><Loader2 className="animate-spin" size={36} color="#0d9488" /></div>;

  return (
    <div style={{ position: "relative", width: "100%", height: "calc(100vh - 80px)", minHeight: 620, overflow: "hidden", background: "#f1f5f9" }}>
      <PetaInteraktif role="admin" laporanList={laporanList} onMarkerClick={openLaporan} isModeLapor={false} />

      <div style={{ position: "absolute", zIndex: 900, top: 16, left: 16, background: "white", borderRadius: 12, padding: "12px 16px", boxShadow: "0 4px 16px #0002" }}>
        <strong style={{ color: "#0f172a" }}>Pengajuan Dropping Air</strong>
        <div style={{ fontSize: 12, color: "#64748b", marginTop: 3 }}>{pendingCount} menunggu validasi · {laporanList.length} total pengajuan</div>
      </div>

      {selectedLaporan && (
        <aside style={{ position: "absolute", zIndex: 1000, top: 96, right: 16, bottom: 16, width: "min(460px, calc(100vw - 32px))", overflowY: "auto", background: "white", borderRadius: 16, boxShadow: "0 12px 35px #0003", padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", marginBottom: 18 }}>
            <div>
              <h2 style={{ margin: 0, color: "#0f172a", fontSize: 20 }}>Validasi Pengajuan</h2>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>Nomor Tiket: {selectedLaporan.nomor_tiket ?? selectedLaporan.no_tiket ?? selectedLaporan.id ?? "-"}</p>
            </div>
            <button type="button" aria-label="Tutup detail laporan" title="Tutup detail" onClick={() => setSelectedLaporan(null)} style={{ display: "grid", placeItems: "center", width: 34, height: 34, flexShrink: 0, border: "1px solid #fecaca", borderRadius: 9, background: "#fee2e2", color: "#b91c1c", cursor: "pointer" }}><X size={19} /></button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <Info label="Status" value={formatStatus(selectedLaporan)} />
            <Info label="Wilayah" value={[selectedLaporan.desa, selectedLaporan.kecamatan].filter(Boolean).join(", ") || "-"} />
            <Info label="Pelapor" value={selectedLaporan.nama_pelapor || selectedLaporan.nama || "-"} />
            <Info label="Kontak" value={selectedLaporan.kontak_pelapor || "-"} />
            <Info label="Sektor pengguna" value={formatSektor(selectedLaporan)} />
            <Info label="Volume yang dimohon" value={selectedLaporan.volume_air ? `${Number(selectedLaporan.volume_air).toLocaleString("id-ID")} liter` : "-"} />
          </div>

          <section style={sectionStyle}>
            <div style={labelStyle}>Alamat lokasi</div>
            <div style={valueStyle}>{selectedLaporan.alamat_lokasi || "Alamat tidak tersedia"}</div>
          </section>
          <section style={sectionStyle}>
            <div style={labelStyle}>Deskripsi kebutuhan</div>
            <div style={{ ...valueStyle, whiteSpace: "pre-wrap" }}>{selectedLaporan.deskripsi || "Tidak ada deskripsi."}</div>
          </section>

          {selectedReportPhotos.length > 0 && (
            <section style={sectionStyle}>
              <div style={labelStyle}>Dokumentasi</div>
              <div style={{ display: "flex", gap: 8, overflowX: "auto" }}>
                {selectedReportPhotos.map((foto, index) => <img key={`${foto}-${index}`} src={getFotoUrl(foto)} alt="Dokumentasi pengajuan" style={{ width: 112, height: 88, objectFit: "cover", borderRadius: 8 }} />)}
              </div>
            </section>
          )}

          {laporanMasihMenunggu(selectedLaporan) ? (
            <>
              <section style={sectionStyle}>
                <label htmlFor="volume-dropping-admin" style={{ ...labelStyle, display: "block", marginBottom: 6 }}>Volume air yang akan dikirim (liter)</label>
                <input id="volume-dropping-admin" type="text" inputMode="numeric" value={Number(volumeKirim || 0).toLocaleString("id-ID")} onChange={(event) => setVolumeKirim(Number(event.target.value.replace(/\D/g, "")))} style={inputStyle} />
                <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 11 }}>Sesuaikan dengan kapasitas armada/perusahaan yang ditugaskan. Volume ini menjadi acuan petugas dan boleh berbeda dari jumlah permohonan.</p>
              </section>
              <section style={sectionStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ color: "#0f172a", fontWeight: 700, display: "flex", gap: 7, alignItems: "center" }}><Users size={17} /> Petugas ditugaskan</div>
                  <span style={{ fontSize: 12, color: selectedPetugas.length >= 2 ? "#047857" : "#b45309" }}>{selectedPetugas.length}/5 dipilih · minimal 2</span>
                </div>
                <div style={{ display: "grid", gap: 7, maxHeight: 190, overflowY: "auto" }}>
                  {petugasList.length ? petugasList.map((petugas) => {
                    const id = String(petugas.id);
                    const checked = selectedPetugas.includes(id);
                    return (
                      <label key={id} style={{ display: "flex", gap: 9, alignItems: "center", padding: "9px 10px", border: `1px solid ${checked ? "#0d9488" : "#e2e8f0"}`, background: checked ? "#f0fdfa" : "white", borderRadius: 8, cursor: "pointer" }}>
                        <input type="checkbox" checked={checked} onChange={() => togglePetugas(id)} disabled={!checked && selectedPetugas.length >= 5} />
                        <span style={{ fontSize: 13, color: "#1e293b" }}>{petugas.nama_panjang || petugas.nama || petugas.email || `Petugas ${id}`}</span>
                      </label>
                    );
                  }) : <p style={{ color: "#b91c1c", fontSize: 13, margin: 0 }}>Daftar petugas aktif belum tersedia.</p>}
                </div>
              </section>

              <section style={sectionStyle}>
                <label htmlFor="pesan-validasi-dropping" style={{ ...labelStyle, display: "block", marginBottom: 6 }}>Catatan untuk petugas / alasan penolakan</label>
                <textarea id="pesan-validasi-dropping" value={pesanFeedback} onChange={(event) => setPesanFeedback(event.target.value)} rows={3} placeholder="Tulis instruksi lapangan atau alasan penolakan" style={{ ...inputStyle, resize: "vertical" }} />
              </section>

              <section style={sectionStyle}>
                <DocumentUploadField file={fileSurat} onFileChange={setFileSurat} label="Surat tugas · wajib saat menyetujui" />
              </section>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <button type="button" disabled={isSubmitting} onClick={() => void handleValidasi("ditolak")} style={{ ...actionButton, background: "#b91c1c" }}>Tolak</button>
                <button type="button" disabled={isSubmitting} onClick={() => void handleValidasi("diterima")} style={{ ...actionButton, background: "#0d9488" }}>
                  {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />} Setujui & Tugaskan
                </button>
              </div>
            </>
          ) : (
            <>
              <section style={{ ...sectionStyle, background: statusLaporan(selectedLaporan).includes("tolak") ? "#fef2f2" : "#f0fdfa", borderRadius: 10, padding: 12 }}>
                <strong style={{ color: "#0f172a" }}>{formatStatus(selectedLaporan)}</strong>
                <p style={{ margin: "8px 0 0", color: "#475569", fontSize: 12 }}>Volume yang ditetapkan admin: <strong>{Number(selectedLaporan.feedback?.volume_air ?? getAdminFeedbackHistory(selectedLaporan).find((item) => item.volume_air != null)?.volume_air ?? selectedLaporan.volume_air ?? 0).toLocaleString("id-ID")} liter</strong></p>
                {getTeamPetugasNames(selectedLaporan).length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 9 }} aria-label="Tim petugas">{getTeamPetugasNames(selectedLaporan).map((name, index) => <span key={`${name}-${index}`} style={{ padding: "4px 9px", borderRadius: 999, background: "#ecfeff", color: "#0e7490", fontSize: 11, fontWeight: 700 }}>{name}</span>)}</div>}
              </section>
              <section style={sectionStyle}>
                <strong style={{ display: "block", marginBottom: 9, color: "#0f172a", fontSize: 13 }}>Riwayat instruksi dan dokumen admin</strong>
                {getAdminFeedbackHistory(selectedLaporan).length ? getAdminFeedbackHistory(selectedLaporan).map((feedback, index) => {
                  const documents = getFeedbackDocuments(feedback);
                  return <div key={String(feedback.id ?? index)} style={{ padding: "10px 0", borderTop: index ? "1px solid #e2e8f0" : undefined }}>
                    <div style={{ color: "#64748b", fontSize: 11 }}>{feedback.jenis_feedback || feedback.status || "Tindakan admin"}{feedback.created_at ? ` · ${new Date(feedback.created_at).toLocaleString("id-ID")}` : ""}</div>
                    <p style={{ margin: "5px 0", color: "#334155", fontSize: 13, whiteSpace: "pre-wrap" }}>{feedback.pesan_feedback || "Tidak ada catatan admin."}</p>
                    {documents.map((document) => <a key={document.url} href={document.url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", margin: "3px 8px 3px 0", color: "#1d4ed8", fontSize: 12, fontWeight: 700 }}>{document.label}</a>)}
                  </div>;
                }) : <p style={{ margin: 0, color: "#64748b", fontSize: 12 }}>Riwayat dokumen/catatan belum dikirim kembali oleh backend.</p>}
                {selectedLaporan.feedback?.pesan_feedback && !getAdminFeedbackHistory(selectedLaporan).length && <p style={{ color: "#475569", fontSize: 13, marginBottom: 0 }}>{selectedLaporan.feedback.pesan_feedback}</p>}
              </section>
            </>
          )}

          {(errorMsg || successMsg) && <p role="status" style={{ color: errorMsg ? "#b91c1c" : "#047857", fontSize: 13, margin: "12px 0 0" }}>{errorMsg || successMsg}</p>}
        </aside>
      )}
      {!selectedLaporan && (errorMsg || successMsg) && <div role="status" style={{ position: "absolute", zIndex: 1000, right: 16, bottom: 16, maxWidth: 420, padding: 12, borderRadius: 10, background: "white", color: errorMsg ? "#b91c1c" : "#047857", boxShadow: "0 4px 16px #0002" }}>{errorMsg || successMsg}</div>}
    </div>
  );
}

const sectionStyle: React.CSSProperties = { marginBottom: 14, paddingBottom: 13, borderBottom: "1px solid #e2e8f0" };
const labelStyle: React.CSSProperties = { fontSize: 11, color: "#64748b", marginBottom: 3 };
const valueStyle: React.CSSProperties = { color: "#1e293b", fontSize: 14, lineHeight: 1.55 };
const inputStyle: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: 10, border: "1px solid #cbd5e1", borderRadius: 8, background: "#f8fafc", fontSize: 13 };
const actionButton: React.CSSProperties = { display: "flex", justifyContent: "center", alignItems: "center", gap: 7, color: "white", padding: 11, border: 0, borderRadius: 8, fontWeight: 700, cursor: "pointer" };

function Info({ label, value }: { label: string; value: string }) {
  return <div style={{ padding: "9px 10px", background: "#f8fafc", borderRadius: 8 }}><div style={labelStyle}>{label}</div><div style={{ ...valueStyle, fontWeight: 600 }}>{value}</div></div>;
}
