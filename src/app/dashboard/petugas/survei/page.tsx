"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bell, CalendarDays, ClipboardList, Clock3, Droplets, Eye, FilePlus2, History, Image as ImageIcon, Loader2, MapPin, Zap } from "lucide-react";
import { getAssignedPetugasIds } from "@/lib/petugas-assignments";
import { getTeamPetugasNames } from "@/lib/team-petugas";
import { collectSurveyDocumentationUrls } from "@/lib/report-photos";
import { getCompletedSurveyTickets } from "@/lib/survey-session";
import { toApiErrorInfo } from '@/lib/api-error-info';


type Tab = "tugas" | "riwayat";

const unwrapList = (value: any): any[] => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.data?.data)) return value.data.data;
  return [];
};

const normalizeIds = (value: any): string[] => {
  if (value == null) return [];
  if (Array.isArray(value)) return value.flatMap(normalizeIds);
  if (typeof value === "object") {
    const id = value.id_user ?? value.user_id ?? value.id_petugas ?? value.petugas_id ?? value.pivot?.id_user ?? value.pivot?.user_id ?? value.id;
    if (id != null) return [String(id)];
    return [value.petugas_ids, value.assigned_petugas_ids, value.petugas_ditugaskan_ids, value.petugas, value.users, value.data, value.pivot].flatMap(normalizeIds);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try { return normalizeIds(JSON.parse(trimmed)); } catch { /* treat as a single id */ }
    }
    return trimmed.split(",").map((id) => id.trim()).filter(Boolean);
  }
  return [String(value)];
};

const getReportId = (survey: any) => String(survey.id_laporan_geolistrik ?? survey.laporan_id_geolistrik ?? survey.id_laporan ?? survey.laporan_id ?? survey.laporan_geolistrik_id ?? survey.report_id ?? survey.laporan?.id ?? "");
const getGeolistrikReportId = (report: any) => {
  return String(report.id ?? report.id_laporan_geolistrik ?? report.laporan_id_geolistrik ?? report.id_laporan ?? report.laporan_id ?? report.laporan?.id ?? "");
};
const getReportType = (report: any) => {
  const type = String(report.jenis_laporan || report.jenis_survei || report.laporan?.jenis_laporan || "kekeringan").toLowerCase();
  return type.includes("geo") ? "geolistrik" : type.includes("drop") ? "droping" : "kekeringan";
};
const getReportMatchKeys = (report: any) => {
  const type = getReportType(report);
  const relatedReport = report.laporan ?? report.report ?? report.laporan_geolistrik ?? {};
  const ids = [
    report.id,
    report.id_laporan_geolistrik,
    report.laporan_id_geolistrik,
    report.id_laporan,
    report.laporan_id,
    report.laporan_geolistrik_id,
    report.report_id,
    relatedReport.id,
    relatedReport.id_laporan_geolistrik,
    relatedReport.laporan_id_geolistrik,
    relatedReport.id_laporan,
    relatedReport.laporan_id,
    relatedReport.laporan_geolistrik_id,
    relatedReport.report_id,
  ].filter((value) => value != null && String(value).trim());
  const tickets = [
    report.nomor_tiket,
    report.no_tiket,
    report.nomor_referensi,
    report.nomor_tiket_laporan,
    relatedReport.nomor_tiket,
    relatedReport.no_tiket,
    relatedReport.nomor_referensi,
    relatedReport.nomor_tiket_laporan,
  ].filter((value) => value != null && String(value).trim());
  return new Set([
    ...ids.map((id) => `${type}:${String(id).trim().toLowerCase()}`),
    ...tickets.map((ticket) => `ticket:${String(ticket).trim().toLowerCase()}`),
  ]);
};
const formatReportInputDate = (report: any) => {
  const values = [report.created_at, report.tanggal_pelaporan, report.waktu_penginputan];
  const value = values.find((item) => typeof item === "string" && /T\d{2}:\d{2}|\s\d{2}:\d{2}/.test(item)) || values.find(Boolean);
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  const options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeZone: "Asia/Jakarta" };
  if (typeof value === "string" && /T\d{2}:\d{2}|\s\d{2}:\d{2}/.test(value)) options.timeStyle = "short";
  return new Intl.DateTimeFormat("id-ID", options).format(parsed) + (options.timeStyle ? " WIB" : "");
};
const formatSurveyDateTime = (value: unknown, includeMidnightTime = false) => {
  if (value == null || value === "") return { date: "-", time: "" };
  const raw = String(value).trim();
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    || (!includeMidnightTime && /^\d{4}-\d{2}-\d{2}[T ]00:00:00(?:\.0+)?(?:Z|[+-]00:00)?$/i.test(raw));

  if (dateOnly) {
    const [year, month, day] = raw.slice(0, 10).split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (Number.isNaN(date.getTime())) return { date: "-", time: "" };
    return {
      date: new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(date),
      time: "",
    };
  }

  const normalized = raw.replace(/(\.\d{3})\d+(?=Z|[+-]\d{2}:?\d{2}$)/i, "$1");
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return { date: "-", time: "" };
  return {
    date: new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(parsed),
    time: new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" }).format(parsed),
  };
};
const toLabel = (value: any): string => {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "object") return String(value.nama_desa ?? value.nama_kecamatan ?? value.nama ?? value.label ?? value.name ?? "");
  return "";
};
const getSurveyTypeLabel = (type: string) => type === "droping" || type === "droping_air" ? "Dropping Air" : type === "geolistrik" ? "Geolistrik" : "Kekeringan";
const getTypeIcon = (type: string) => type === "droping" || type === "droping_air" ? Droplets : type === "geolistrik" ? Zap : AlertTriangle;
const isRejected = (report: any) => ["sp04", "ditolak", "rejected"].includes(String(report.status_efektif || report.status_pengaduan || report.status || "").toLowerCase());

export default function PetugasSurveiPage() {
  const [userId, setUserId] = useState("");
  const [laporanList, setLaporanList] = useState<any[]>([]);
  const [surveiList, setSurveiList] = useState<any[]>([]);
  const [completedTickets, setCompletedTickets] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("tugas");
  const [selectedHistory, setSelectedHistory] = useState<any | null>(null);
  const [failedHistoryPhotoUrls, setFailedHistoryPhotoUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setCompletedTickets(getCompletedSurveyTickets());
  }, []);

  useEffect(() => {
    let cancelled = false;
    let userRequest: Promise<any> | null = null;
    const getUserData = () => {
      if (!userRequest) {
        userRequest = fetch("/api/auth/me", { cache: "no-store" })
          .then((response) => response.ok ? response.json() : null)
          .catch(() => null);
      }
      return userRequest;
    };

    const loadData = async () => {
      try {
        const [reportsResponse, historyResponse, userResponse] = await Promise.all([
          fetch("/api/petugas-laporan", { cache: "no-store" }),
          fetch("/api/petugas-laporan?cek_survei=true", { cache: "no-store" }),
          getUserData(),
        ]);
        if (!reportsResponse.ok) throw new Error("Gagal memuat daftar tugas laporan.");
        const [reportData, historyData] = await Promise.all([
          reportsResponse.json(), historyResponse.ok ? historyResponse.json() : Promise.resolve([]),
        ]);
        if (cancelled) return;
        const currentUser = userResponse?.data?.user ?? userResponse?.data?.profile ?? userResponse?.data ?? userResponse?.user ?? userResponse?.profile;
        setUserId(currentUser?.id == null && currentUser?.id_user == null && currentUser?.user_id == null && currentUser?.id_petugas == null ? "" : String(currentUser.id ?? currentUser.id_user ?? currentUser.user_id ?? currentUser.id_petugas));
        setLaporanList([
          ...unwrapList(reportData.kekeringan).map((item) => ({ ...item, jenis_laporan: "kekeringan" })),
          ...unwrapList(reportData.droping).map((item) => ({ ...item, jenis_laporan: "droping" })),
          ...unwrapList(reportData.geolistrik).map((item) => ({ ...item, jenis_laporan: "geolistrik" })),
        ]);
        setSurveiList(unwrapList(historyData));
      } catch (error) {
    const apiError = toApiErrorInfo(error);
        if (!cancelled) setErrorMsg(apiError.message || "Gagal memuat data survei.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadData();
    const refreshAssignedReports = () => {
      if (!cancelled && document.visibilityState === "visible") void loadData();
    };
    const refreshTimer = window.setInterval(refreshAssignedReports, 10000);
    window.addEventListener("focus", refreshAssignedReports);
    return () => {
      cancelled = true;
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshAssignedReports);
    };
  }, []);

  const surveyMatchKeys = useMemo(() => {
    const keys = new Set<string>();
    surveiList.forEach((survey) => getReportMatchKeys(survey).forEach((key) => keys.add(key)));
    return keys;
  }, [surveiList]);
  const assignedReportMatchKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!userId) return keys;
    laporanList
      .filter((report) => getAssignedPetugasIds(report).includes(userId))
      .forEach((report) => getReportMatchKeys(report).forEach((key) => keys.add(key)));
    return keys;
  }, [laporanList, userId]);
  const historySaya = useMemo(() => {
    if (!userId) return [];
    return surveiList.filter((survey) => {
      const ownerValues = [
        survey.id_petugas, survey.petugas_id, survey.id_petugas_survei, survey.petugas_survei_id,
        survey.id_user_petugas, survey.user_id_petugas, survey.id_user, survey.user_id,
        survey.created_by, survey.created_by_id, survey.petugas, survey.petugas_survei, survey.user,
      ].flatMap(normalizeIds);
      const submittedByMe = ownerValues.includes(userId);
      const belongsToMyAssignedTeam = Array.from(getReportMatchKeys(survey)).some((key) => assignedReportMatchKeys.has(key));
      return submittedByMe || belongsToMyAssignedTeam;
    }).sort((a, b) => new Date(b.created_at || b.tanggal_survei || 0).getTime() - new Date(a.created_at || a.tanggal_survei || 0).getTime());
  }, [surveiList, userId, assignedReportMatchKeys]);
  const tugasSaya = useMemo(() => laporanList.filter((report) => {
    if (!userId || isRejected(report)) return false;
    const alreadySurveyed = Array.from(getReportMatchKeys(report)).some((key) => surveyMatchKeys.has(key));
    const ticket = String(report.nomor_tiket ?? report.no_tiket ?? report.nomor_referensi ?? '').trim().toLowerCase();
    const markedCompleteThisSession = ticket && completedTickets.includes(ticket);
    const markedCompleteByBackend = Boolean(report.is_sudah_disurvei || report.latest_survei || report.latestSurvei || report.survei_terisi);
    return getAssignedPetugasIds(report).includes(userId) && !alreadySurveyed && !markedCompleteThisSession && !markedCompleteByBackend;
  }).sort((a, b) => new Date(b.created_at || b.tanggal_pelaporan || 0).getTime() - new Date(a.created_at || a.tanggal_pelaporan || 0).getTime()), [laporanList, userId, surveyMatchKeys, completedTickets]);

  const historyPhotoUrls = selectedHistory ? collectSurveyDocumentationUrls(selectedHistory) : [];

  if (loading) return <div style={{ minHeight: "70vh", display: "grid", placeItems: "center" }}><Loader2 className="animate-spin text-blue-600" size={38} /></div>;

  const displayedList = activeTab === "tugas" ? tugasSaya : historySaya;

  return (
    <main style={{ minHeight: "100vh", padding: "28px 24px 60px", background: "#f8fafc" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <div style={{ marginBottom: 22 }}>
          <p style={{ margin: "0 0 6px", color: "#b91c1c", fontSize: 11, fontWeight: 800, letterSpacing: ".08em", textTransform: "uppercase" }}>Area Petugas</p>
          <h1 style={{ margin: 0, color: "#0f172a", fontSize: 27 }}>Survei Lapangan</h1>
          <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 14 }}>Kelola titik laporan yang ditugaskan dan lihat riwayat survei Anda.</p>
        </div>

        <div style={{ display: "flex", gap: 8, padding: 5, width: "fit-content", maxWidth: "100%", border: "1px solid #e2e8f0", borderRadius: 13, background: "white", marginBottom: 18 }}>
          <button type="button" onClick={() => setActiveTab("tugas")} style={tabStyle(activeTab === "tugas")}><ClipboardList size={16} />Tugas perlu diisi<span style={countStyle(activeTab === "tugas")}>{tugasSaya.length}</span></button>
          <button type="button" onClick={() => setActiveTab("riwayat")} style={tabStyle(activeTab === "riwayat")}><History size={16} />Riwayat saya<span style={countStyle(activeTab === "riwayat")}>{historySaya.length}</span></button>
        </div>

        {tugasSaya.length > 0 && <button type="button" onClick={() => setActiveTab("tugas")} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", marginBottom: 16, padding: "12px 15px", border: "1px solid #99f6e4", borderRadius: 12, background: "#f0fdfa", color: "#115e59", textAlign: "left", cursor: "pointer" }}>
          <Bell size={18} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1, fontSize: 13 }}><strong>{tugasSaya.length} tugas baru ditugaskan kepada Anda.</strong> Daftar diperbarui otomatis setiap 10 detik.</span>
          <span style={{ fontSize: 12, fontWeight: 750, whiteSpace: "nowrap" }}>Lihat tugas →</span>
        </button>}

        {errorMsg && <div role="alert" style={{ marginBottom: 16, padding: 13, borderRadius: 10, background: "#fef2f2", color: "#b91c1c", fontSize: 13 }}>{errorMsg}</div>}

        {displayedList.length === 0 ? (
          <div style={{ padding: "48px 24px", border: "1px dashed #cbd5e1", borderRadius: 16, background: "white", textAlign: "center" }}>
            <div style={{ display: "grid", placeItems: "center", width: 48, height: 48, margin: "0 auto 12px", borderRadius: 14, background: "#f1f5f9", color: "#64748b" }}>{activeTab === "tugas" ? <ClipboardList size={22} /> : <History size={22} />}</div>
            <strong style={{ color: "#0f172a", fontSize: 15 }}>{activeTab === "tugas" ? "Belum ada tugas survei" : "Riwayat survei masih kosong"}</strong>
            <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 13 }}>{activeTab === "tugas" ? "Titik laporan yang ditugaskan admin akan tampil di sini." : "Survei yang sudah Anda kirim akan tersimpan di sini."}</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 340px), 1fr))", gap: 14 }}>
            {displayedList.map((item: any, index: number) => {
              const isHistory = activeTab === "riwayat";
              const kind = isHistory ? String(item.jenis_laporan || item.jenis_survei || item.laporan?.jenis_laporan || "kekeringan") : item.jenis_laporan;
              const reportId = kind === "geolistrik" ? getGeolistrikReportId(item) : isHistory ? getReportId(item) : String(item.id);
              const Icon = getTypeIcon(kind);
              const reportVillage = toLabel(item.laporan?.desa || item.desa || item.nama_desa);
              const reportDistrict = toLabel(item.kecamatan || item.nama_kecamatan);
              const title = isHistory ? (item.laporan?.alamat_lokasi || item.alamat_lokasi || reportVillage || "Hasil survei") : (item.alamat_lokasi?.split(",")[0] || reportVillage || reportDistrict || "Titik laporan");
              const subtitle = isHistory ? (item.laporan?.alamat_lokasi || item.alamat_lokasi || reportVillage || "Lokasi laporan") : (item.alamat_lokasi || [reportVillage, reportDistrict].filter(Boolean).join(", ") || "Lokasi belum memiliki alamat");
              const surveyedAt = formatSurveyDateTime(item.tanggal_survei || item.created_at);
              const updateTimestamp = [item.updated_at, item.update_at, item.created_at]
                .find((value) => typeof value === "string" && /[T ]\d{2}:\d{2}/.test(value))
                ?? item.updated_at ?? item.update_at ?? item.created_at;
              const updatedAt = formatSurveyDateTime(updateTimestamp, true);
              return <article key={`${kind}-${item.id || index}`} style={{ padding: 17, border: "1px solid #e2e8f0", borderRadius: 15, background: "white", boxShadow: "0 4px 12px #0f172a08" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                  <div style={{ display: "flex", gap: 10, minWidth: 0 }}>
                    <div style={{ display: "grid", placeItems: "center", width: 38, height: 38, flexShrink: 0, borderRadius: 12, background: isHistory ? "#ecfdf5" : "#fff7ed", color: isHistory ? "#047857" : "#c2410c" }}><Icon size={19} /></div>
                    <div style={{ minWidth: 0 }}>
                      <span style={{ display: "inline-block", marginBottom: 5, color: "#64748b", fontSize: 10, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase" }}>{getSurveyTypeLabel(kind)}</span>
                      <h2 style={{ margin: 0, color: "#0f172a", fontSize: 15, lineHeight: 1.35 }}>{title}</h2>
                    </div>
                  </div>
                  <span style={{ flexShrink: 0, padding: "5px 8px", borderRadius: 999, background: isHistory ? "#ecfdf5" : "#fff7ed", color: isHistory ? "#047857" : "#c2410c", fontSize: 10, fontWeight: 800 }}>{isHistory ? "SUDAH DIISI" : "PERLU DISURVEI"}</span>
                </div>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 7, marginTop: 12, color: "#64748b", fontSize: 12, lineHeight: 1.5 }}><MapPin size={14} style={{ flexShrink: 0, marginTop: 1 }} />{subtitle}</div>
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 7, marginTop: 9, color: "#64748b", fontSize: 11 }}><Clock3 size={13} />{isHistory ? <><span>Disurvei</span><strong style={{ color: "#334155", fontWeight: 650 }}>{surveyedAt.date}</strong>{updatedAt.time && <span>· Update {updatedAt.time} WIB</span>}</> : `Laporan ${formatReportInputDate(item)}`}</div>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 7, marginTop: 9, color: "#64748b", fontSize: 11 }}><span style={{ flexShrink: 0, fontWeight: 700 }}>Nomor Tiket:</span><span style={{ overflowWrap: "anywhere", fontFamily: "monospace" }}>{item.nomor_tiket || item.no_tiket || item.laporan?.nomor_tiket || item.laporan?.no_tiket || reportId || "-"}</span></div>
                {!isHistory && getTeamPetugasNames(item).length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 10 }} aria-label="Tim petugas yang ditugaskan">{getTeamPetugasNames(item).map((name, memberIndex) => <span key={`${name}-${memberIndex}`} style={{ padding: "4px 8px", borderRadius: 999, background: "#ecfeff", color: "#0e7490", fontSize: 10, fontWeight: 700 }}>{name}</span>)}</div>}
                {isHistory ? (
                  <button type="button" onClick={() => { setSelectedHistory(item); setFailedHistoryPhotoUrls([]); }} style={{ ...actionStyle, marginTop: 15, width: "100%", color: "#1d4ed8", background: "#eff6ff", border: "1px solid #dbeafe" }}><Eye size={16} />Lihat hasil survei</button>
                ) : (
                  <Link href={`/dashboard/petugas/survei/laporan?laporan_id=${encodeURIComponent(reportId)}&jenis_laporan=${encodeURIComponent(kind)}`} style={{ ...actionStyle, marginTop: 15, color: "white", background: "#0d9488", border: "1px solid #0d9488", textDecoration: "none" }}><FilePlus2 size={16} />Isi survei</Link>
                )}
              </article>;
            })}
          </div>
        )}
      </div>

      {selectedHistory && <div onClick={() => setSelectedHistory(null)} style={{ position: "fixed", inset: 0, zIndex: 10000, display: "grid", placeItems: "center", padding: 18, background: "#0f172a80" }}>
        <section role="dialog" aria-modal="true" aria-label="Detail hasil survei" onClick={(event) => event.stopPropagation()} style={{ width: "min(760px, 100%)", maxHeight: "88vh", overflowY: "auto", borderRadius: 16, background: "white", boxShadow: "0 24px 60px #0f172a50" }}>
          <header style={{ position: "sticky", top: 0, zIndex: 1, display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, padding: "17px 20px", borderBottom: "1px solid #e2e8f0", background: "white" }}>
            <div><span style={{ color: "#64748b", fontSize: 10, fontWeight: 800, textTransform: "uppercase" }}>{getSurveyTypeLabel(selectedHistory.jenis_laporan || selectedHistory.jenis_survei)}</span><h2 style={{ margin: "4px 0 0", color: "#0f172a", fontSize: 18 }}>Detail hasil survei</h2></div>
            <button type="button" aria-label="Tutup detail" onClick={() => { setSelectedHistory(null); setFailedHistoryPhotoUrls([]); }} style={{ display: "grid", placeItems: "center", width: 34, height: 34, border: "1px solid #fecaca", borderRadius: 9, background: "#fee2e2", color: "#b91c1c", cursor: "pointer" }}><XIcon /></button>
          </header>
          <div style={{ padding: 20, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12, background: "#f8fafc" }}>
            {(() => {
              const surveyedAt = formatSurveyDateTime(selectedHistory.tanggal_survei || selectedHistory.created_at);
              const updateTimestamp = [selectedHistory.updated_at, selectedHistory.update_at, selectedHistory.created_at]
                .find((value) => typeof value === "string" && /[T ]\d{2}:\d{2}/.test(value))
                ?? selectedHistory.updated_at ?? selectedHistory.update_at ?? selectedHistory.created_at;
              const updatedAt = formatSurveyDateTime(updateTimestamp, true);
              return <>
                <div style={detailCardStyle}><div style={labelStyle}><CalendarDays size={14} />Tanggal survei</div><div style={valueStyle}>{surveyedAt.date}</div></div>
                <div style={detailCardStyle}><div style={labelStyle}><Clock3 size={14} />Jam diperbarui</div><div style={valueStyle}>{updatedAt.time ? `${updatedAt.time} WIB` : "Tidak dicantumkan"}</div></div>
              </>;
            })()}
            <div style={detailCardStyle}><div style={labelStyle}>Kondisi lapangan</div><div style={valueStyle}>{selectedHistory.kondisi_kekeringan || selectedHistory.kondisi || "-"}</div></div>
            <div style={{ ...detailCardStyle, gridColumn: "1 / -1" }}><div style={labelStyle}>Hasil pemeriksaan</div><div style={{ ...valueStyle, whiteSpace: "pre-wrap" }}>{selectedHistory.hasil_survei || selectedHistory.hasil || selectedHistory.catatan_hasil || "Tidak ada catatan."}</div></div>
            <div style={{ ...detailCardStyle, gridColumn: "1 / -1" }}><div style={labelStyle}>Rekomendasi</div><div style={{ ...valueStyle, whiteSpace: "pre-wrap" }}>{selectedHistory.rekomendasi || "Tidak ada rekomendasi."}</div></div>
            <section style={{ ...detailCardStyle, gridColumn: "1 / -1" }}>
              <div style={labelStyle}><ImageIcon size={14} />Dokumentasi survei</div>
              {historyPhotoUrls.length ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10 }}>
                  {historyPhotoUrls.map((url, index) => failedHistoryPhotoUrls.includes(url) ? (
                    <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer" style={{ display: "grid", minHeight: 140, placeItems: "center", padding: 12, border: "1px dashed #cbd5e1", borderRadius: 10, color: "#2563eb", fontSize: 12, textAlign: "center", textDecoration: "none" }}>Foto tidak dapat dimuat. Buka file</a>
                  ) : (
                    <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer" style={{ overflow: "hidden", borderRadius: 10, background: "#e2e8f0" }}>
                      <img src={url} alt={`Dokumentasi survei ${index + 1}`} onError={() => setFailedHistoryPhotoUrls((current) => current.includes(url) ? current : [...current, url])} style={{ display: "block", width: "100%", height: 190, objectFit: "contain" }} />
                    </a>
                  ))}
                </div>
              ) : <div style={{ color: "#64748b", fontSize: 12 }}>Foto dokumentasi belum tersedia.</div>}
            </section>
          </div>
        </section>
      </div>}
    </main>
  );
}

const tabStyle = (active: boolean): React.CSSProperties => ({ display: "flex", alignItems: "center", gap: 7, padding: "9px 12px", border: 0, borderRadius: 9, background: active ? "#b91c1c" : "transparent", color: active ? "white" : "#475569", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer" });
const countStyle = (active: boolean): React.CSSProperties => ({ display: "grid", placeItems: "center", minWidth: 20, height: 20, padding: "0 5px", borderRadius: 999, background: active ? "#ffffff30" : "#f1f5f9", color: active ? "white" : "#475569", fontSize: 10 });
const actionStyle: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", gap: 7, width: "100%", minHeight: 40, padding: "9px 12px", borderRadius: 10, fontSize: 12, fontWeight: 750, cursor: "pointer", boxSizing: "border-box" };
const labelStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 6, marginBottom: 7, color: "#64748b", fontSize: 11, fontWeight: 700 };
const valueStyle: React.CSSProperties = { color: "#1e293b", fontSize: 13, lineHeight: 1.55 };
const detailCardStyle: React.CSSProperties = { padding: 14, border: "1px solid #e2e8f0", borderRadius: 12, background: "white", boxShadow: "0 2px 8px #0f172a08" };
function XIcon() { return <span aria-hidden="true" style={{ fontSize: 21, lineHeight: 1 }}>×</span>; }
