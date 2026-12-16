"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Bell, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, FileText, Loader2, Search, Trash2, UploadCloud, Users, X } from "lucide-react";
import { getAssignedPetugasIds } from "@/lib/petugas-assignments";
import { collectReportPhotos, collectSurveyDocumentationUrls, resolveReportPhotoUrl } from "@/lib/report-photos";
import { getTeamPetugasNames } from "@/lib/team-petugas";
import { showPopupNotification } from "@/lib/popup-notifications";
import { parseReportCoordinates } from "@/lib/geo-coordinates";
import { getReportStatusLabel } from "@/lib/report-status-label";
import { toApiErrorInfo } from '@/lib/api-error-info';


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

const getStatus = (report: any) => {
  const feedbacks = Array.isArray(report?.feedbacks) ? report.feedbacks : [];
  const latestFeedback = report?.feedback_terakhir ?? report?.latest_feedback ?? report?.feedback ?? feedbacks[0];
  const normalize = (value: any) => String(value ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const directStatus = normalize(report?.status_laporan || report?.status_pengaduan || report?.status_efektif || report?.status);
  const feedbackStatus = normalize(latestFeedback?.status_efektif || latestFeedback?.status_laporan || latestFeedback?.status_pengaduan || latestFeedback?.status);
  const feedbackType = normalize(latestFeedback?.jenis_feedback || latestFeedback?.feedback_type);
  const feedbackStage = normalize(latestFeedback?.tahap_feedback || latestFeedback?.tahap);

  if (directStatus === "dalam_survei") return directStatus;
  if (feedbackType === "diterima" && feedbackStage === "screening_awal") return "diterima_awal";
  if (feedbackType === "diterima" && feedbackStage === "keputusan_akhir") return feedbackStatus || "diterima";
  return feedbackStatus || feedbackType || directStatus || "menunggu";
};
const isFinalReview = (report: any) => report?.jenis_laporan === "kekeringan" && getStatus(report) === "dalam_survei";
const placeLabel = (value: any) => typeof value === "string" || typeof value === "number"
  ? String(value)
  : value && typeof value === "object"
    ? String(value.nama_desa ?? value.nama_kecamatan ?? value.nama ?? value.label ?? "")
    : "";
const getReporterName = (report: any) => report?.nama_pelapor || report?.nama_pemohon || report?.pemohon || report?.nama || report?.pelapor?.nama_panjang || report?.pelapor?.nama || report?.user?.name || "-";
const getReporterContact = (report: any) => report?.kontak_pelapor || report?.kontak_pemohon || report?.nomor_whatsapp || report?.no_whatsapp || report?.no_wa || report?.no_hp || report?.no_hp_pemohon || report?.nomor_telepon || report?.telepon || report?.kontak || report?.pelapor?.no_hp || report?.pelapor?.email || report?.pelapor?.kontak || "-";
const getDistrictName = (report: any) => {
  const district = placeLabel(report?.kecamatan || report?.nama_kecamatan || report?.kecamatan_laporan || report?.district || report?.desa?.kecamatan);
  if (district) return district;
  const address = String(report?.alamat_lokasi || report?.alamat || "");
  return address.match(/\bKec(?:amatan)?\.?\s*([^,]+)/i)?.[1]?.trim() || "-";
};
const getComplaintDescription = (report: any) => report?.keterangan_pengaduan || report?.deskripsi_pengaduan || report?.deskripsi_kebutuhan || report?.deskripsi || report?.keterangan || report?.uraian || "Pelapor tidak menambahkan keterangan pengaduan.";
const isPending = (report: any) => !["diterima", "diterima_awal", "disetujui", "approved", "sp02", "diproses", "proses", "sp03", "selesai", "ditolak", "rejected", "sp04"].includes(getStatus(report));
const formatReportInputDate = (report: any) => {
  const values = [report?.created_at, report?.tanggal_pelaporan, report?.waktu_penginputan];
  const value = values.find((item) => typeof item === "string" && /T\d{2}:\d{2}|\s\d{2}:\d{2}/.test(item)) || values.find(Boolean);
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  const options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeZone: "Asia/Jakarta" };
  if (typeof value === "string" && /T\d{2}:\d{2}|\s\d{2}:\d{2}/.test(value)) options.timeStyle = "short";
  return new Intl.DateTimeFormat("id-ID", options).format(parsed) + (options.timeStyle ? " WIB" : "");
};
const statusLabel = (report: any) => getReportStatusLabel(getStatus(report));
const PETUGAS_PER_PAGE = 6;

const getApiRows = (payload: any) => {
  const candidates = [payload?.data?.data, payload?.data, payload?.survei, payload];
  return candidates.find(Array.isArray) || [];
};

const getSurveyReportId = (survey: any) => String(
  survey?.id_laporan ?? survey?.laporan_id ?? survey?.id_laporan_geolistrik ?? survey?.laporan_id_geolistrik
    ?? survey?.report_id ?? survey?.laporan?.id ?? "",
);

const getSurveyReportType = (survey: any, fallbackType: string) => {
  const type = String(survey?.jenis_survei ?? survey?.jenis_laporan ?? survey?.jenis ?? survey?.tipe ?? survey?.laporan?.jenis_laporan ?? "").toLowerCase();
  if (type.includes("geo")) return "geolistrik";
  if (type.includes("drop") || type.includes("air")) return "droping";
  return fallbackType;
};

const collectHistoryRows = (value: any): any[] => {
  if (Array.isArray(value)) return value.flatMap(collectHistoryRows);
  if (!value || typeof value !== "object") return [];
  const nested = value.data ?? value.items ?? value.riwayat ?? value.history;
  return nested && nested !== value ? collectHistoryRows(nested) : [value];
};

const getAssignmentHistory = (reports: any[]) => reports.flatMap((report) => {
  const explicitRows = [report.riwayat_penugasan_petugas, report.riwayat_penugasan, report.assignment_history]
    .flatMap(collectHistoryRows);
  const feedbackRows = Array.isArray(report.feedbacks) ? report.feedbacks : [];
  const candidateRows = explicitRows.length ? explicitRows : feedbackRows;
  const assignedRows = candidateRows.filter((entry: any) => getAssignedPetugasIds(entry).length || getTeamPetugasNames(entry).length);
  const fallbackRows = assignedRows.length ? assignedRows : (() => {
    const latest = report.feedback_terakhir ?? report.latest_feedback ?? report.feedback;
    if (latest && (getAssignedPetugasIds(latest).length || getTeamPetugasNames(latest).length)) return [latest];
    return getAssignedPetugasIds(report).length || getTeamPetugasNames(report).length ? [report] : [];
  })();

  return fallbackRows.map((entry: any, index: number) => ({ report, entry, index }));
});

const getAssignmentDate = (entry: any, report: any) => {
  const value = entry?.tanggal_pengiriman ?? entry?.waktu_pengiriman ?? entry?.tanggal_penugasan
    ?? entry?.tanggal_dikirim ?? entry?.waktu_dikirim ?? entry?.assigned_at ?? entry?.created_at
    ?? entry?.tanggal_feedback ?? entry?.updated_at ?? report?.updated_at ?? report?.created_at;
  if (!value) return "Waktu penugasan tidak tersedia";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : `${new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(date)} WIB`;
};

const getAssignmentDocument = (entry: any) => {
  const roots = [entry, entry?.feedback_terakhir, entry?.latest_feedback, entry?.feedback].filter(Boolean);
  const direct = roots.flatMap((root) => [root.surat_tugas_url, root.url_surat_tugas, root.file_surat_tugas, root.surat_tugas, root.lampiran, root.attachments]);
  const getPath = (value: any) => value?.url_file ?? value?.file_url ?? value?.url ?? value?.file_path ?? value?.path ?? value?.nama_file;
  for (const value of direct) {
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value)) {
      const first = value.find((item) => typeof item === "string" && item.trim()) ?? value.find((item) => getPath(item));
      if (typeof first === "string") return first;
      if (first) return getPath(first);
    }
    if (value && typeof value === "object" && getPath(value)) return getPath(value);
  }
  return "";
};

function Info({ label, value }: { label: string; value: string }) {
  return <div style={{ minWidth: 0, padding: "10px 12px", borderRadius: 10, background: "#f8fafc" }}><div style={{ marginBottom: 4, color: "#64748b", fontSize: 11 }}>{label}</div><div style={{ color: "#0f172a", fontSize: 13, fontWeight: 650, overflowWrap: "anywhere" }}>{value}</div></div>;
}

export default function AdminLaporanPage() {
  const [laporanList, setLaporanList] = useState<any[]>([]);
  const [petugasList, setPetugasList] = useState<Petugas[]>([]);
  const [selectedLaporan, setSelectedLaporan] = useState<any | null>(null);
  const [selectedAssignmentEntry, setSelectedAssignmentEntry] = useState<any | null>(null);
  const [targetLocation, setTargetLocation] = useState<[number, number] | null>(null);
  const [selectedPetugas, setSelectedPetugas] = useState<string[]>([]);
  const [searchPetugas, setSearchPetugas] = useState("");
  const [pesanFeedback, setPesanFeedback] = useState("");
  const [volumeKirim, setVolumeKirim] = useState(0);
  const [fileSurat, setFileSurat] = useState<File | null>(null);
  const [suratPreviewUrl, setSuratPreviewUrl] = useState("");
  const [petugasPage, setPetugasPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const notificationContainerRef = useRef<HTMLDivElement>(null);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationTypeFilter, setNotificationTypeFilter] = useState("semua");
  const [notificationStatusFilter, setNotificationStatusFilter] = useState<"baru" | "tervalidasi" | "penugasan">("baru");
  const [dismissedNotificationKeys, setDismissedNotificationKeys] = useState<string[]>([]);
  const [surveyPhotoIndexes, setSurveyPhotoIndexes] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("admin-dismissed-report-notifications");
      if (stored) setDismissedNotificationKeys(JSON.parse(stored));
    } catch { /* abaikan data notifikasi lokal yang tidak valid */ }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [reportsResponse, staffResponse, fieldSurveyResponse, geolistrikSurveyResponse] = await Promise.all([
        fetch("/api/admin-laporan", { cache: "no-store" }),
        fetch("/api/users?role=ptg", { cache: "no-store" }),
        fetch("/api/admin-survei-lapangan", { cache: "no-store" }).catch(() => null),
        fetch("/api/admin-survei-geolistrik", { cache: "no-store" }).catch(() => null),
      ]);
      const [reportData, staffData, fieldSurveyData, geolistrikSurveyData] = await Promise.all([
        reportsResponse.json(), staffResponse.json(),
        fieldSurveyResponse?.ok ? fieldSurveyResponse.json().catch(() => null) : null,
        geolistrikSurveyResponse?.ok ? geolistrikSurveyResponse.json().catch(() => null) : null,
      ]);
      if (!reportsResponse.ok) throw new Error(reportData?.message || "Gagal mengambil data laporan.");

      const mapData = (source: any, jenis: string) => {
        const reports = source?.data || source;
        if (!Array.isArray(reports)) return [];
        return reports.map((report: any) => {
          const coordinates = parseReportCoordinates(report);
          return { ...report, id: report.id ?? report.id_laporan ?? report.laporan_id, jenis_laporan: jenis, koordinat: coordinates };
        });
      };

      const reports = [
        ...mapData(reportData.kekeringan, "kekeringan"),
        ...mapData(reportData.droping, "droping"),
        ...mapData(reportData.geolistrik, "geolistrik"),
      ];
      const surveyByReport = new Map<string, any[]>();
      [
        ...getApiRows(fieldSurveyData).map((survey: any) => ({ survey, fallbackType: "kekeringan" })),
        ...getApiRows(geolistrikSurveyData).map((survey: any) => ({ survey, fallbackType: "geolistrik" })),
      ].forEach(({ survey, fallbackType }) => {
        const id = getSurveyReportId(survey);
        if (!id) return;
        const type = getSurveyReportType(survey, fallbackType);
        const key = `${type}:${id}`;
        surveyByReport.set(key, [...(surveyByReport.get(key) || []), survey]);
      });
      setLaporanList(reports.map((report) => {
        const existing = report.survei_lapangan ?? report.surveiLapangan;
        const currentSurveys = Array.isArray(existing) ? existing : existing ? [existing] : [];
        const reportId = String(report.id ?? report.id_laporan ?? report.laporan_id ?? "");
        const fetchedSurveys = surveyByReport.get(`${report.jenis_laporan}:${reportId}`) || [];
        const surveys = new Map<string, any>();
        [...currentSurveys, ...fetchedSurveys].forEach((survey: any, index) => {
          surveys.set(String(survey.id ?? `${survey.tanggal_survei ?? ""}:${index}`), survey);
        });
        return { ...report, survei_lapangan: Array.from(surveys.values()) };
      }));
      const users = Array.isArray(staffData?.data) ? staffData.data : [];
      setPetugasList(users.filter((user: Petugas) => (user.id_role === "ptg" || user.role === "petugas") && user.is_active !== false));
      setErrorMsg(staffResponse.ok ? null : staffData?.message || "Titik laporan dimuat, tetapi daftar petugas gagal diambil.");
    } catch (error) {
    const apiError = toApiErrorInfo(error);
      setErrorMsg(apiError.message || "Gagal memuat data admin.");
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
  const assignmentHistory = useMemo(() => getAssignmentHistory(laporanList).sort((first, second) => {
    const firstDate = new Date(first.entry.created_at || first.entry.tanggal_penugasan || first.entry.assigned_at || first.report.updated_at || 0).getTime();
    const secondDate = new Date(second.entry.created_at || second.entry.tanggal_penugasan || second.entry.assigned_at || second.report.updated_at || 0).getTime();
    return secondDate - firstDate;
  }), [laporanList]);
  const notificationAssignments = useMemo(() => assignmentHistory.filter(({ report }) =>
    notificationTypeFilter === "semua" || report.jenis_laporan === notificationTypeFilter,
  ), [assignmentHistory, notificationTypeFilter]);
  const notificationReports = useMemo(() => laporanList.filter((report) => {
    if (notificationStatusFilter === "penugasan") return false;
    const statusMatches = notificationStatusFilter === "baru" ? isPending(report) : !isPending(report);
    const key = `${report.jenis_laporan}:${report.id}`;
    return statusMatches && !dismissedNotificationKeys.includes(key)
      && (notificationTypeFilter === "semua" || report.jenis_laporan === notificationTypeFilter);
  }).sort((first, second) => {
    const firstDate = new Date(first.created_at || first.tanggal_pelaporan || 0).getTime();
    const secondDate = new Date(second.created_at || second.tanggal_pelaporan || 0).getTime();
    return secondDate - firstDate;
  }), [laporanList, notificationTypeFilter, notificationStatusFilter, dismissedNotificationKeys]);
  const filteredPetugas = useMemo(() => {
    const query = searchPetugas.trim().toLowerCase();
    return petugasList.filter((person) => !query || `${person.nama_panjang || person.nama || ""} ${person.email || ""}`.toLowerCase().includes(query));
  }, [petugasList, searchPetugas]);
  const totalPetugasPages = Math.max(1, Math.ceil(filteredPetugas.length / PETUGAS_PER_PAGE));
  const currentPetugasPage = Math.min(petugasPage, totalPetugasPages - 1);
  const visiblePetugas = filteredPetugas.slice(currentPetugasPage * PETUGAS_PER_PAGE, (currentPetugasPage + 1) * PETUGAS_PER_PAGE);
  const assignedPetugasNames = selectedLaporan ? (getTeamPetugasNames(selectedLaporan).length ? getTeamPetugasNames(selectedLaporan) : getAssignedPetugasIds(selectedLaporan).map((id) => {
    const person = petugasList.find((item) => String(item.id) === id);
    return person?.nama_panjang || person?.nama || id;
  })) : [];

  useEffect(() => {
    if (!fileSurat) {
      setSuratPreviewUrl("");
      return;
    }
    const previewUrl = URL.createObjectURL(fileSurat);
    setSuratPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [fileSurat]);

  const getFotoUrl = (url?: string) => resolveReportPhotoUrl(url);

  const selectedReportPhotos = selectedLaporan ? collectReportPhotos(selectedLaporan) : [];
  const selectedAssignmentNames = selectedAssignmentEntry
    ? getTeamPetugasNames(selectedAssignmentEntry).length
      ? getTeamPetugasNames(selectedAssignmentEntry)
      : getAssignedPetugasIds(selectedAssignmentEntry).map((id) => {
        const person = petugasList.find((item) => String(item.id) === id);
        return person?.nama_panjang || person?.nama || id;
      })
    : [];
  const selectedAssignmentDocument = selectedAssignmentEntry
    ? getAssignmentDocument(selectedAssignmentEntry) || getAssignmentDocument(selectedLaporan)
    : "";
  const selectedAssignmentDocumentUrl = selectedAssignmentDocument ? resolveReportPhotoUrl(selectedAssignmentDocument) : "";
  const selectedAssignmentIsPdf = /\.pdf(?:[?#]|$)/i.test(selectedAssignmentDocumentUrl);
  const selectedAssignmentIsImage = /\.(?:png|jpe?g|gif|webp)(?:[?#]|$)/i.test(selectedAssignmentDocumentUrl);
  const surveySource = selectedLaporan?.survei_lapangan ?? selectedLaporan?.surveiLapangan
    ?? selectedLaporan?.surveis ?? selectedLaporan?.latest_survei ?? selectedLaporan?.latestSurvei;
  const directSurveyResult = [selectedLaporan, selectedAssignmentEntry].find((record) =>
    record && (record.hasil_survei || record.hasil || record.catatan_petugas || record.rekomendasi || record.kondisi_kekeringan),
  );
  const selectedSurveyResults = (Array.isArray(surveySource) ? surveySource : surveySource ? [surveySource] : directSurveyResult ? [directSurveyResult] : [])
    .slice()
    .sort((a: any, b: any) => new Date(b.created_at || b.tanggal_survei || 0).getTime() - new Date(a.created_at || a.tanggal_survei || 0).getTime());

  const openReport = (report: any, assignmentEntry: any | null = null) => {
    setNotificationOpen(false);
    setSelectedAssignmentEntry(assignmentEntry);
    const coordinates = report?.koordinat;
    if (Array.isArray(coordinates) && coordinates.length >= 2) {
      const latitude = Number(coordinates[1]);
      const longitude = Number(coordinates[0]);
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
        setTargetLocation([latitude, longitude]);
      }
    }
    setSelectedLaporan(report);
    setSelectedPetugas([]);
    setPetugasPage(0);
    setPesanFeedback("");
    setVolumeKirim(Number(report?.volume_air || 0));
    setFileSurat(null);
    setErrorMsg(null);
    setSuccessMsg(null);
    setSearchPetugas("");
  };

  const dismissNotification = (report: any) => {
    const key = `${report.jenis_laporan}:${report.id}`;
    setDismissedNotificationKeys((current) => {
      const next = current.includes(key) ? current : [...current, key];
      try { window.localStorage.setItem("admin-dismissed-report-notifications", JSON.stringify(next)); } catch { /* tetap hapus dari daftar selama sesi aktif */ }
      return next;
    });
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
    const tahapFeedback = isFinalReview(selectedLaporan) ? "keputusan_akhir" : "screening_awal";
    const perluPenugasan = tahapFeedback === "screening_awal" && decision === "diterima";
    if (perluPenugasan && (selectedPetugas.length < 2 || selectedPetugas.length > 5)) {
      setErrorMsg("Pilih 2 sampai 5 petugas sebelum menyetujui laporan.");
      return;
    }
    if (perluPenugasan && !fileSurat) {
      setErrorMsg("Unggah surat tugas sebelum menyetujui laporan.");
      return;
    }
    if (perluPenugasan && selectedLaporan.jenis_laporan === "droping" && (!Number.isSafeInteger(volumeKirim) || volumeKirim <= 0)) {
      setErrorMsg("Masukkan volume air yang akan dikirim dalam liter, lebih dari 0.");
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
      formData.append("laporan_id", String(selectedLaporan.id ?? selectedLaporan.id_laporan ?? selectedLaporan.laporan_id));
      formData.append("jenis_feedback", decision);
      formData.append("tahap_feedback", tahapFeedback);
      formData.append("pesan_feedback", pesanFeedback.trim() || (tahapFeedback === "keputusan_akhir" ? "Hasil survei telah diperiksa dan disetujui admin." : "Laporan lolos validasi awal dan petugas ditugaskan."));
      if (perluPenugasan && selectedLaporan.jenis_laporan === "droping") formData.append("volume_air", String(volumeKirim));
      if (perluPenugasan && fileSurat) formData.append("surat_tugas", fileSurat);
      if (perluPenugasan) formData.append("petugas_ids", JSON.stringify(selectedPetugas));

      const response = await fetch("/api/admin-validasi", { method: "POST", body: formData });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Gagal menyimpan validasi.");

      const successMessage = tahapFeedback === "keputusan_akhir"
        ? decision === "diterima" ? "Hasil survei disetujui dan sekarang dapat dilihat warga serta pengunjung." : "Hasil survei ditolak dan feedback dikirim kepada pelapor."
        : decision === "diterima" ? "Laporan lolos validasi awal. Surat tugas dan penugasan petugas telah dikirim." : "Laporan ditolak dan feedback dikirim kepada pelapor.";
      setSuccessMsg(successMessage);
      showPopupNotification('success', successMessage);
      setSelectedLaporan(null);
      setSelectedPetugas([]);
      setPesanFeedback("");
      setFileSurat(null);
      await fetchData();
    } catch (error) {
    const apiError = toApiErrorInfo(error);
      const message = apiError.message || "Terjadi kesalahan saat memvalidasi laporan."; setErrorMsg(message); showPopupNotification('error', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div style={{ minHeight: "70vh", display: "grid", placeItems: "center" }}><Loader2 className="animate-spin text-blue-600" size={38} /></div>;

  return (
    <div style={{ position: "relative", height: "100vh", minHeight: 600, overflow: "hidden", background: "#f1f5f9" }}>
      <PetaInteraktif role="admin" targetLocation={targetLocation} showTargetMarker={false} laporanList={laporanList.filter((report) => report.koordinat)} onMarkerClick={openReport} isModeLapor={false} />

      <div ref={notificationContainerRef} style={{ position: "absolute", zIndex: 1200, top: 96, left: 16 }}>
        <button type="button" aria-label={`${pendingCount} laporan menunggu validasi`} aria-expanded={notificationOpen} onClick={() => setNotificationOpen((open) => !open)} style={{ position: "relative", display: "grid", placeItems: "center", width: 48, height: 48, border: "1px solid #e2e8f0", borderRadius: 15, background: "white", color: "#334155", boxShadow: "0 8px 24px #0f172a25", cursor: "pointer" }}>
          <Bell size={21} />
          <span style={{ position: "absolute", top: -7, right: -7, minWidth: 21, height: 21, display: "grid", placeItems: "center", padding: "0 4px", border: "2px solid white", borderRadius: 999, background: "#b91c1c", color: "white", fontSize: 10, fontWeight: 800 }}>{pendingCount > 99 ? "99+" : pendingCount}</span>
        </button>

        {notificationOpen && <section aria-label="Daftar laporan masuk" style={{ position: "absolute", top: 58, left: 0, width: "min(370px, calc(100vw - 32px))", maxHeight: "min(66vh, 560px)", display: "flex", flexDirection: "column", overflow: "hidden", border: "1px solid #e2e8f0", borderRadius: 15, background: "white", boxShadow: "0 16px 40px #0f172a30" }}>
          <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "14px 16px", borderBottom: "1px solid #e2e8f0" }}>
            <div><strong style={{ color: "#0f172a", fontSize: 14 }}>Notifikasi admin</strong><div style={{ marginTop: 3, color: "#64748b", fontSize: 11 }}>{notificationStatusFilter === "baru" ? `${pendingCount} laporan baru` : notificationStatusFilter === "tervalidasi" ? `${laporanList.length - pendingCount} sudah divalidasi` : `${notificationAssignments.length} riwayat penugasan`}</div></div>
            <button type="button" aria-label="Tutup notifikasi" onClick={() => setNotificationOpen(false)} style={{ display: "grid", placeItems: "center", width: 30, height: 30, border: 0, borderRadius: 8, background: "#f1f5f9", color: "#475569", cursor: "pointer" }}><X size={17} /></button>
          </header>
          <div style={{ display: "flex", flexShrink: 0, gap: 6, padding: "10px 10px 4px" }}>
            {[{ id: "baru" as const, label: `Baru (${pendingCount})` }, { id: "tervalidasi" as const, label: `Tervalidasi (${laporanList.length - pendingCount})` }, { id: "penugasan" as const, label: `Riwayat tugas (${assignmentHistory.length})` }].map((filter) => <button key={filter.id} type="button" onClick={() => setNotificationStatusFilter(filter.id)} style={{ flex: 1, minWidth: 0, minHeight: 32, padding: "6px 6px", border: `1px solid ${notificationStatusFilter === filter.id ? "#b91c1c" : "#e2e8f0"}`, borderRadius: 8, background: notificationStatusFilter === filter.id ? "#b91c1c" : "#fff", color: notificationStatusFilter === filter.id ? "#fff" : "#64748b", fontSize: 10, fontWeight: 750, lineHeight: 1.2, cursor: "pointer" }}>{filter.label}</button>)}
          </div>
          <div style={{ display: "flex", flexShrink: 0, gap: 6, overflowX: "auto", overflowY: "hidden", padding: "8px 10px 10px", scrollbarWidth: "none" }}>
            {[{ id: "semua", label: "Semua" }, { id: "kekeringan", label: "Kekeringan" }, { id: "droping", label: "Dropping" }, { id: "geolistrik", label: "Geolistrik" }].map((filter) => <button key={filter.id} type="button" onClick={() => setNotificationTypeFilter(filter.id)} style={{ flexShrink: 0, minHeight: 28, padding: "5px 10px", border: `1px solid ${notificationTypeFilter === filter.id ? "#b91c1c" : "#e2e8f0"}`, borderRadius: 999, background: notificationTypeFilter === filter.id ? "#b91c1c" : "white", color: notificationTypeFilter === filter.id ? "white" : "#475569", fontSize: 10, fontWeight: 750, lineHeight: 1.2, cursor: "pointer" }}>{filter.label}</button>)}
          </div>
          <div style={{ overflowY: "auto", padding: 8 }}>
            {notificationStatusFilter === "penugasan" ? notificationAssignments.length ? notificationAssignments.map(({ report, entry }, index) => {
              const names = getTeamPetugasNames(entry);
              const ids = getAssignedPetugasIds(entry);
              const staffNames = names.length ? names : ids.map((id) => {
                const person = petugasList.find((item) => String(item.id) === id);
                return person?.nama_panjang || person?.nama || id;
              });
              const ticket = report.nomor_tiket || report.no_tiket || report.id || "-";
              const jenis = report.jenis_laporan === "droping" ? "Dropping air" : report.jenis_laporan === "geolistrik" ? "Geolistrik" : "Kekeringan";
              const sender = entry.admin?.nama_panjang || entry.admin?.nama || entry.nama_admin || entry.dikirim_oleh?.nama_panjang || entry.dikirim_oleh?.nama;
              const documentUrl = getAssignmentDocument(entry);
              const documentHref = documentUrl ? resolveReportPhotoUrl(documentUrl) : "";
              return <article key={`${report.jenis_laporan}-${ticket}-${entry.id || index}`} style={{ padding: "10px 9px", borderBottom: "1px solid #f1f5f9" }}>
                <button type="button" onClick={() => openReport(report, entry)} style={{ display: "block", width: "100%", padding: 0, border: 0, background: "transparent", color: "inherit", textAlign: "left", cursor: "pointer" }}>
                  <strong style={{ display: "block", color: "#0f172a", fontSize: 12 }}>{report.alamat_lokasi?.split(",")[0] || placeLabel(report.nama_desa || report.desa) || "Lokasi laporan"}</strong>
                  <span style={{ display: "block", marginTop: 4, color: "#64748b", fontSize: 11 }}>Tiket {ticket} · {jenis}</span>
                  <span style={{ display: "block", marginTop: 5, color: "#0f766e", fontSize: 11 }}>Petugas: {staffNames.join(", ") || "Nama petugas belum tercatat"}</span>
                  {sender && <span style={{ display: "block", marginTop: 3, color: "#64748b", fontSize: 10 }}>Diproses oleh: {sender}</span>}
                  <span style={{ display: "block", marginTop: 3, color: "#94a3b8", fontSize: 10 }}>{getAssignmentDate(entry, report)}</span>
                  {entry.pesan_feedback && <span style={{ display: "block", marginTop: 5, color: "#475569", fontSize: 11, lineHeight: 1.45 }}>Catatan: {entry.pesan_feedback}</span>}
                </button>
                {documentHref && <a href={documentHref} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()} style={{ display: "inline-flex", marginTop: 6, color: "#b91c1c", fontSize: 11, fontWeight: 700, textDecoration: "none" }}>Lihat surat tugas</a>}
              </article>;
            }) : <div style={{ padding: "24px 12px", color: "#64748b", fontSize: 12, textAlign: "center" }}>Belum ada riwayat penugasan pada data laporan.</div> : notificationReports.length ? notificationReports.map((report, index) => {
              const validated = !isPending(report);
              const jenis = report.jenis_laporan === "droping" ? "Dropping air" : report.jenis_laporan === "geolistrik" ? "Geolistrik" : "Kekeringan";
              return <div key={`${report.jenis_laporan}-${report.id}`} style={{ display: "flex", alignItems: "stretch", gap: 5, padding: 4, borderBottom: "1px solid #f1f5f9" }}>
                <button type="button" onClick={() => openReport(report)} style={{ display: "block", flex: 1, minWidth: 0, padding: "9px 7px", border: 0, borderRadius: 9, background: "white", textAlign: "left", cursor: "pointer" }} onMouseEnter={(event) => { event.currentTarget.style.background = "#f8fafc" }} onMouseLeave={(event) => { event.currentTarget.style.background = "white" }}>
                  <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}><span style={{ display: "grid", placeItems: "center", width: 21, height: 21, flexShrink: 0, borderRadius: 7, background: "#f1f5f9", color: "#475569", fontSize: 10, fontWeight: 800 }}>{index + 1}</span><strong style={{ color: "#0f172a", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{report.alamat_lokasi?.split(",")[0] || placeLabel(report.nama_desa || report.desa) || "Lokasi laporan"}</strong></span>
                    <span style={{ flexShrink: 0, padding: "3px 7px", borderRadius: 999, background: validated ? (getStatus(report).includes("tolak") || getStatus(report) === "sp04" ? "#fef2f2" : "#ecfdf5") : "#fff7ed", color: validated ? (getStatus(report).includes("tolak") || getStatus(report) === "sp04" ? "#b91c1c" : "#047857") : "#c2410c", fontSize: 9, fontWeight: 800 }}>{validated ? statusLabel(report).toUpperCase() : "BARU"}</span>
                  </span>
                  <span style={{ display: "block", margin: "5px 0 0 28px", color: "#475569", fontSize: 11 }}>{getReporterName(report) === "-" ? "Pelapor" : getReporterName(report)} · {jenis}</span>
                  <span style={{ display: "block", margin: "3px 0 0 28px", color: "#94a3b8", fontSize: 10 }}>{[placeLabel(report.desa || report.nama_desa), getDistrictName(report) === "-" ? "" : getDistrictName(report)].filter(Boolean).join(", ") || "Wilayah tidak tersedia"}</span>
                </button>
                {validated && <button type="button" aria-label={`Hapus notifikasi laporan ${report.id}`} title="Hapus dari notifikasi" onClick={() => dismissNotification(report)} style={{ alignSelf: "center", display: "grid", placeItems: "center", width: 32, height: 32, flexShrink: 0, border: 0, borderRadius: 8, background: "#fff1f2", color: "#be123c", cursor: "pointer" }}><Trash2 size={15} /></button>}
              </div>;
            }) : <div style={{ padding: "24px 12px", color: "#64748b", fontSize: 12, textAlign: "center" }}>{notificationStatusFilter === "baru" ? "Tidak ada laporan baru yang menunggu validasi." : "Tidak ada laporan tervalidasi pada filter ini."}</div>}
          </div>
        </section>}
      </div>

      {(errorMsg || successMsg) && !selectedLaporan && <div role="status" style={{ position: "absolute", zIndex: 1100, left: 16, bottom: 20, maxWidth: 420, padding: "12px 16px", borderRadius: 12, background: "white", color: errorMsg ? "#b91c1c" : "#047857", boxShadow: "0 8px 24px #0f172a20", fontSize: 13 }}>{errorMsg || successMsg}</div>}

      {selectedLaporan && (
        <div style={{ position: "absolute", zIndex: 1300, inset: 0, display: "grid", placeItems: "center", padding: 16, background: "#0f172a66" }}>
        <style>{`@media (max-width: 860px) { .admin-report-modal { width: calc(100vw - 20px) !important; height: calc(100vh - 20px) !important; } .admin-report-modal-body { grid-template-columns: minmax(0, 1fr) !important; } }`}</style>
        <aside className="admin-report-modal" style={{ display: "flex", flexDirection: "column", width: "min(1040px, calc(100vw - 32px))", height: "min(88vh, 900px)", overflow: "hidden", border: "1px solid #e2e8f0", borderRadius: 18, background: "white", boxShadow: "0 24px 70px #0f172a55" }}>
          <header style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, padding: "18px 20px", borderBottom: "1px solid #e2e8f0" }}>
            <div>
              <div style={{ color: "#64748b", fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase" }}>{selectedAssignmentEntry ? "Riwayat pengajuan & penugasan" : "Detail & validasi"}</div>
              <h2 style={{ margin: "5px 0 0", color: "#0f172a", fontSize: 20 }}>{selectedLaporan.alamat_lokasi?.split(",")[0] || "Lokasi laporan"}</h2>
              <div style={{ marginTop: 4, color: "#64748b", fontSize: 12 }}>Nomor Tiket: {selectedLaporan.nomor_tiket || selectedLaporan.no_tiket || `#${selectedLaporan.id || "-"}`}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ padding: "6px 9px", borderRadius: 999, background: selectedAssignmentEntry ? "#ecfdf5" : isPending(selectedLaporan) ? "#fff7ed" : getStatus(selectedLaporan).includes("tolak") || getStatus(selectedLaporan) === "sp04" ? "#fef2f2" : "#ecfdf5", color: selectedAssignmentEntry ? "#047857" : isPending(selectedLaporan) ? "#c2410c" : getStatus(selectedLaporan).includes("tolak") || getStatus(selectedLaporan) === "sp04" ? "#b91c1c" : "#047857", fontSize: 10, fontWeight: 800, whiteSpace: "nowrap" }}>{selectedAssignmentEntry ? String(selectedAssignmentEntry.jenis_feedback || selectedAssignmentEntry.status_efektif || selectedAssignmentEntry.status || "Ditugaskan").replaceAll("_", " ") : statusLabel(selectedLaporan)}</span>
              <button type="button" aria-label="Tutup detail laporan" title="Tutup detail" onClick={() => setSelectedLaporan(null)} style={{ display: "grid", placeItems: "center", width: 34, height: 34, flexShrink: 0, border: "1px solid #fecaca", borderRadius: 9, background: "#fee2e2", color: "#b91c1c", cursor: "pointer" }}><X size={19} /></button>
            </div>
          </header>

          <div className="admin-report-modal-body" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: 20, display: "grid", gridTemplateColumns: "minmax(0, 1.1fr) minmax(360px, .9fr)", alignContent: "start", gap: 20 }}>
            <div>
            {selectedReportPhotos.length > 0 ? (
              <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto" }}>
                {selectedReportPhotos.map((photo, index) => <img key={`${photo}-${index}`} src={getFotoUrl(photo)} alt={`Foto laporan ${index + 1}`} style={{ flex: "0 0 auto", width: 160, height: 116, objectFit: "cover", borderRadius: 12, background: "#f1f5f9" }} />)}
              </div>
            ) : <div style={{ display: "grid", placeItems: "center", height: 92, marginBottom: 16, border: "1px dashed #cbd5e1", borderRadius: 12, color: "#94a3b8", fontSize: 13 }}>Tidak ada foto terlampir</div>}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
              <Info label="Pelapor" value={getReporterName(selectedLaporan)} />
              <Info label="Kontak" value={getReporterContact(selectedLaporan)} />
              <Info label="Desa" value={placeLabel(selectedLaporan.desa || selectedLaporan.nama_desa) || "-"} />
              <Info label="Kecamatan" value={getDistrictName(selectedLaporan)} />
              <Info label="Jenis laporan" value={selectedLaporan.jenis_laporan === "droping" ? "Dropping air" : selectedLaporan.jenis_laporan === "geolistrik" ? "Geolistrik" : "Kekeringan"} />
              <Info label="Tanggal laporan" value={formatReportInputDate(selectedLaporan)} />
              {selectedLaporan.volume_air != null && <Info label="Volume yang dimohon" value={`${Number(selectedLaporan.volume_air).toLocaleString("id-ID")} liter`} />}
            </div>
            <section style={{ marginBottom: 16 }}>
              <div style={fieldLabel}>Alamat</div>
              <div style={{ color: "#334155", fontSize: 13, lineHeight: 1.55 }}>{selectedLaporan.alamat_lokasi || "Alamat tidak tersedia"}</div>
            </section>
            <section style={{ marginBottom: 18, padding: 12, borderRadius: 12, background: "#f8fafc" }}>
              <div style={{ ...fieldLabel, marginBottom: 6 }}>Keterangan Pengaduan</div>
              <div style={{ color: "#334155", fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{getComplaintDescription(selectedLaporan)}</div>
            </section>
            </div>
            <div>
            {selectedAssignmentEntry ? (
              <>
                <section style={{ marginBottom: 14, padding: 13, border: "1px solid #e2e8f0", borderRadius: 12, background: "#f8fafc" }}>
                  <div style={{ marginBottom: 9, color: "#0f172a", fontSize: 14, fontWeight: 750 }}>Data penugasan</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <Info label="Petugas yang ditugaskan" value={selectedAssignmentNames.join(", ") || assignedPetugasNames.join(", ") || "Nama petugas tidak tersedia"} />
                    <Info label="Waktu penugasan" value={getAssignmentDate(selectedAssignmentEntry, selectedLaporan)} />
                  </div>
                  {(selectedAssignmentEntry.pesan_feedback || selectedAssignmentEntry.catatan || selectedAssignmentEntry.instruksi) && <p style={{ margin: "10px 0 0", color: "#475569", fontSize: 12, lineHeight: 1.55, whiteSpace: "pre-wrap" }}><strong>Catatan/instruksi:</strong> {selectedAssignmentEntry.pesan_feedback || selectedAssignmentEntry.catatan || selectedAssignmentEntry.instruksi}</p>}
                  {(selectedAssignmentEntry.admin?.nama_panjang || selectedAssignmentEntry.admin?.nama || selectedAssignmentEntry.nama_admin) && <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 11 }}>Diproses oleh {selectedAssignmentEntry.admin?.nama_panjang || selectedAssignmentEntry.admin?.nama || selectedAssignmentEntry.nama_admin}</p>}
                </section>

                <section style={{ marginBottom: 14, padding: 13, border: "1px solid #e2e8f0", borderRadius: 12, background: "white" }}>
                  <div style={{ marginBottom: 9, color: "#0f172a", fontSize: 14, fontWeight: 750 }}>Surat tugas</div>
                  {selectedAssignmentDocumentUrl ? <>
                    <a href={selectedAssignmentDocumentUrl} target="_blank" rel="noreferrer" style={{ display: "inline-flex", marginBottom: 9, color: "#b91c1c", fontSize: 12, fontWeight: 700 }}>Buka/unduh surat tugas</a>
                    {selectedAssignmentIsPdf && <iframe src={selectedAssignmentDocumentUrl} title="Pratinjau surat tugas" style={{ display: "block", width: "100%", height: 270, border: "1px solid #e2e8f0", borderRadius: 8, background: "white" }} />}
                    {selectedAssignmentIsImage && <img src={selectedAssignmentDocumentUrl} alt="Surat tugas" style={{ display: "block", width: "100%", maxHeight: 300, objectFit: "contain", border: "1px solid #e2e8f0", borderRadius: 8, background: "#f8fafc" }} />}
                  </> : <div style={{ color: "#64748b", fontSize: 12 }}>Lampiran surat tugas tidak tersedia pada catatan penugasan ini.</div>}
                </section>

                <section style={{ marginBottom: 14, padding: 13, border: "1px solid #bae6fd", borderRadius: 12, background: "#f0f9ff" }}>
                  <div style={{ marginBottom: 9, color: "#0c4a6e", fontSize: 14, fontWeight: 750 }}>Hasil petugas</div>
                  {selectedSurveyResults.length ? selectedSurveyResults.map((survey: any, surveyIndex: number) => {
                    const documentation = collectSurveyDocumentationUrls(survey);
                    return <article key={survey.id ?? `${survey.tanggal_survei}-${surveyIndex}`} style={{ marginTop: 9, padding: 11, border: "1px solid #e0f2fe", borderRadius: 10, background: "white" }}>
                      <div style={{ color: "#64748b", fontSize: 11 }}>{survey.tanggal_survei ? new Date(survey.tanggal_survei).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" }) : "Tanggal survei tidak tersedia"}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6 }}>{(getTeamPetugasNames(survey).length ? getTeamPetugasNames(survey) : [survey.nama_petugas || "Petugas lapangan"]).map((name, index) => <span key={`${name}-${index}`} style={{ padding: "3px 8px", borderRadius: 999, background: "#ecfeff", color: "#0e7490", fontSize: 10, fontWeight: 700 }}>{name}</span>)}</div>
                      {(survey.kondisi_temuan_lapangan || survey.kondisi_kekeringan) && <div style={{ marginTop: 7, color: "#0f172a", fontSize: 12, fontWeight: 700 }}>Kondisi / temuan lapangan: {survey.kondisi_temuan_lapangan || survey.kondisi_kekeringan}</div>}
                      {(survey.hasil_geolistrik || survey.penjelasan_hasil_geolistrik) && <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.55, whiteSpace: "pre-wrap" }}><strong>Penjelasan hasil geolistrik:</strong> {survey.hasil_geolistrik || survey.penjelasan_hasil_geolistrik}</p>}
                      <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.55, whiteSpace: "pre-wrap" }}><strong>Catatan hasil survei:</strong> {survey.catatan_hasil_survei || survey.hasil_survei || survey.hasil || survey.catatan_petugas || "Petugas belum mengisi catatan hasil survei."}</p>
                      {selectedLaporan.jenis_laporan !== "geolistrik" && survey.rekomendasi && <p style={{ margin: "6px 0 0", color: "#475569", fontSize: 12, lineHeight: 1.55, whiteSpace: "pre-wrap" }}><strong>Rekomendasi:</strong> {survey.rekomendasi}</p>}
                      {documentation.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 7, marginTop: 9 }}>{documentation.map((url, index) => <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Dokumentasi hasil petugas ${index + 1}`} style={{ display: "block", width: "100%", height: 105, objectFit: "cover", borderRadius: 7, background: "#f1f5f9" }} /></a>)}</div>}
                    </article>;
                  }) : <div style={{ color: "#64748b", fontSize: 12 }}>Belum ada hasil survei petugas pada laporan ini.</div>}
                </section>

                <Link href={`/dashboard/admin/rekap-survey/lapangan?jenis=${encodeURIComponent(selectedLaporan.jenis_laporan === "droping" ? "droping" : selectedLaporan.jenis_laporan === "geolistrik" ? "geolistrik" : "kekeringan")}&laporan_id=${encodeURIComponent(String(selectedLaporan.id ?? selectedLaporan.id_laporan ?? ""))}`} style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 12, padding: 10, borderRadius: 9, background: "#2563eb", color: "white", textDecoration: "none", fontSize: 12, fontWeight: 700 }}><ClipboardList size={16} /> Buka seluruh riwayat hasil survei</Link>
              </>
            ) : isPending(selectedLaporan) ? (
              <>
                {isFinalReview(selectedLaporan) ? (
                  <section style={{ marginBottom: 16, padding: 13, border: "1px solid #bae6fd", borderRadius: 12, background: "#f0f9ff" }}>
                    <div style={{ marginBottom: 10, color: "#0c4a6e", fontSize: 14, fontWeight: 750 }}>Hasil survei petugas · menunggu keputusan admin</div>
                    {selectedSurveyResults.length ? selectedSurveyResults.map((survey: any) => (
                      <article key={survey.id} style={{ marginTop: 9, padding: 11, border: "1px solid #e0f2fe", borderRadius: 10, background: "white" }}>
                        {(() => {
                          const photoUrls = collectSurveyDocumentationUrls(survey);
                          const photoIndex = surveyPhotoIndexes[String(survey.id)] || 0;
                          const photoUrl = photoUrls[photoIndex];
                          return photoUrl ? <img
                            src={photoUrl}
                            alt="Dokumentasi hasil survei"
                            onError={() => setSurveyPhotoIndexes((current) => ({ ...current, [String(survey.id)]: photoIndex + 1 }))}
                            style={{ display: "block", width: "100%", maxHeight: 220, marginBottom: 9, borderRadius: 8, background: "#f1f5f9", objectFit: "contain" }}
                          /> : photoUrls.length ? <div style={{ marginBottom: 9, color: "#b91c1c", fontSize: 12 }}>Foto dokumentasi tidak dapat dimuat dari lokasi file yang tersedia.</div> : null;
                        })()}
                        <div style={{ color: "#64748b", fontSize: 11 }}>{survey.tanggal_survei ? new Date(survey.tanggal_survei).toLocaleDateString("id-ID") : "Tanggal survei tidak tersedia"}</div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6 }}>{(getTeamPetugasNames(survey).length ? getTeamPetugasNames(survey) : [survey.nama_petugas || "Petugas lapangan"]).map((name, index) => <span key={`${name}-${index}`} style={{ padding: "3px 8px", borderRadius: 999, background: "#ecfeff", color: "#0e7490", fontSize: 10, fontWeight: 700 }}>{name}</span>)}</div>
                        <div style={{ marginTop: 7, color: "#0f172a", fontSize: 12, fontWeight: 700 }}>Kondisi: {survey.kondisi_kekeringan || "-"}</div>
                        <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{survey.hasil_survei || "Tidak ada ringkasan hasil survei."}</p>
                        {survey.rekomendasi && <p style={{ margin: "6px 0 0", color: "#475569", fontSize: 12, lineHeight: 1.55, whiteSpace: "pre-wrap" }}><strong>Rekomendasi:</strong> {survey.rekomendasi}</p>}
                      </article>
                    )) : <div style={{ color: "#64748b", fontSize: 12 }}>Data survei belum tersedia untuk ditinjau.</div>}
                  </section>
                ) : (
                <section style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7, color: "#0f172a", fontSize: 14, fontWeight: 750 }}><Users size={17} /> Petugas lapangan</div>
                    <span style={{ color: selectedPetugas.length >= 2 ? "#047857" : "#b45309", fontSize: 11, fontWeight: 700 }}>{selectedPetugas.length}/5 · pilih 2–5</span>
                  </div>
                  <div style={{ position: "relative", marginBottom: 8 }}>
                    <Search size={15} color="#94a3b8" style={{ position: "absolute", top: 10, left: 10 }} />
                    <input value={searchPetugas} onChange={(event) => { setSearchPetugas(event.target.value); setPetugasPage(0); }} placeholder="Cari nama petugas" style={{ ...inputStyle, paddingLeft: 32 }} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 7 }}>
                    {visiblePetugas.map((person) => {
                      const id = String(person.id);
                      const checked = selectedPetugas.includes(id);
                      return <label key={id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", border: `1px solid ${checked ? "#0d9488" : "#e2e8f0"}`, borderRadius: 10, background: checked ? "#f0fdfa" : "white", cursor: "pointer" }}>
                        <input type="checkbox" checked={checked} disabled={!checked && selectedPetugas.length >= 5} onChange={() => togglePetugas(id)} />
                        <span style={{ minWidth: 0, flex: 1 }}><span style={{ display: "block", color: "#1e293b", fontSize: 13, fontWeight: 650 }}>{person.nama_panjang || person.nama || person.email || `Petugas ${id}`}</span>{person.email && <span style={{ display: "block", color: "#94a3b8", fontSize: 11 }}>{person.email}</span>}</span>
                        {checked && <CheckCircle2 size={16} color="#0d9488" />}
                      </label>;
                    })}
                    {!filteredPetugas.length && <div style={{ gridColumn: "1 / -1", padding: 12, borderRadius: 10, background: "#f8fafc", color: "#64748b", fontSize: 12 }}>{petugasList.length ? "Petugas tidak ditemukan." : "Daftar petugas aktif tidak tersedia."}</div>}
                  </div>
                  {filteredPetugas.length > 0 && <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 9 }}>
                    <button type="button" onClick={() => setPetugasPage((page) => Math.max(0, page - 1))} disabled={currentPetugasPage === 0} aria-label="Halaman petugas sebelumnya" style={{ ...pagerButtonStyle, opacity: currentPetugasPage === 0 ? .45 : 1, cursor: currentPetugasPage === 0 ? "default" : "pointer" }}><ChevronLeft size={16} /> Sebelumnya</button>
                    <span style={{ color: "#64748b", fontSize: 11 }}>Halaman {currentPetugasPage + 1} dari {totalPetugasPages} · {filteredPetugas.length} petugas</span>
                    <button type="button" onClick={() => setPetugasPage((page) => Math.min(totalPetugasPages - 1, page + 1))} disabled={currentPetugasPage >= totalPetugasPages - 1} aria-label="Halaman petugas berikutnya" style={{ ...pagerButtonStyle, opacity: currentPetugasPage >= totalPetugasPages - 1 ? .45 : 1, cursor: currentPetugasPage >= totalPetugasPages - 1 ? "default" : "pointer" }}>Berikutnya <ChevronRight size={16} /></button>
                  </div>}
                </section>
                )}

                {!isFinalReview(selectedLaporan) && isPending(selectedLaporan) && selectedLaporan.jenis_laporan === "droping" && (
                  <section style={{ marginBottom: 14 }}>
                    <label htmlFor="volume-dropping-validasi" style={{ ...fieldLabel, display: "block", marginBottom: 6 }}>Volume air yang akan dikirim (liter)</label>
                    <input id="volume-dropping-validasi" type="text" inputMode="numeric" value={Number(volumeKirim || 0).toLocaleString("id-ID")} onChange={(event) => { setVolumeKirim(Number(event.target.value.replace(/\D/g, ""))); setErrorMsg(null); }} style={inputStyle} />
                    <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 11 }}>Masukkan volume sesuai kapasitas armada/perusahaan. Nilai ini dikirim sebagai jumlah air untuk warga dan menjadi acuan petugas.</p>
                  </section>
                )}

                <section style={{ marginBottom: 14 }}>
                  <label htmlFor="catatan-validasi" style={{ ...fieldLabel, display: "block", marginBottom: 6 }}>{isFinalReview(selectedLaporan) ? "Catatan untuk pelapor / alasan penolakan hasil" : "Instruksi untuk petugas / alasan penolakan"}</label>
                  <textarea id="catatan-validasi" value={pesanFeedback} onChange={(event) => setPesanFeedback(event.target.value)} rows={3} placeholder={isFinalReview(selectedLaporan) ? "Catatan ini akan terlihat setelah keputusan akhir; alasan wajib diisi jika hasil ditolak." : "Contoh: lakukan pengecekan kondisi sumber air di lokasi"} style={{ ...inputStyle, resize: "vertical" }} />
                </section>

                {!isFinalReview(selectedLaporan) && (
                <section style={{ marginBottom: 16 }}>
                  <div style={{ ...fieldLabel, marginBottom: 6 }}>Surat tugas <span style={{ color: "#dc2626" }}>* wajib saat menyetujui</span></div>
                  <input ref={fileInputRef} type="file" accept=".pdf,image/*" onChange={(event) => { setFileSurat(event.target.files?.[0] || null); event.currentTarget.value = ""; setErrorMsg(null); }} style={{ display: "none" }} />
                  <button type="button" onClick={() => fileInputRef.current?.click()} style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "center", gap: 8, padding: 12, border: `1px dashed ${fileSurat ? "#0d9488" : "#94a3b8"}`, borderRadius: 10, background: fileSurat ? "#f0fdfa" : "#f8fafc", color: fileSurat ? "#0f766e" : "#475569", fontSize: 12, fontWeight: 650, cursor: "pointer" }}><UploadCloud size={17} />{fileSurat?.name || "Pilih surat tugas (PDF atau gambar)"}</button>
                  {fileSurat && suratPreviewUrl && <div style={{ marginTop: 9, overflow: "hidden", border: "1px solid #e2e8f0", borderRadius: 10, background: "#f8fafc" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "8px 10px", color: "#475569", fontSize: 11 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}><FileText size={15} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fileSurat.name}</span></span>
                      <button type="button" onClick={() => { setFileSurat(null); setErrorMsg(null); if (fileInputRef.current) fileInputRef.current.value = ""; }} aria-label="Hapus surat tugas yang dipilih" title="Hapus file yang dipilih" style={{ display: "grid", placeItems: "center", width: 26, height: 26, flexShrink: 0, border: 0, borderRadius: 7, background: "#fee2e2", color: "#b91c1c", cursor: "pointer" }}><X size={15} /></button>
                    </div>
                    {fileSurat.type === "application/pdf" ? <iframe src={suratPreviewUrl} title="Pratinjau surat tugas" style={{ display: "block", width: "100%", height: 230, border: 0, borderTop: "1px solid #e2e8f0", background: "white" }} /> : fileSurat.type.startsWith("image/") ? <img src={suratPreviewUrl} alt="Pratinjau foto surat tugas" style={{ display: "block", width: "100%", height: 230, objectFit: "contain", borderTop: "1px solid #e2e8f0", background: "white" }} /> : null}
                  </div>}
                </section>
                )}

                {errorMsg && <div role="alert" style={{ marginBottom: 12, padding: "10px 12px", borderRadius: 10, background: "#fef2f2", color: "#b91c1c", fontSize: 12 }}>{errorMsg}</div>}
                <div style={{ display: "grid", gridTemplateColumns: "0.8fr 1.2fr", gap: 9 }}>
                  <button type="button" disabled={isSubmitting} onClick={() => void handleValidasi("ditolak")} style={{ ...buttonStyle, background: "#fff", color: "#b91c1c", border: "1px solid #fecaca" }}>{isFinalReview(selectedLaporan) ? "Tolak hasil survei" : "Tolak laporan"}</button>
                  <button type="button" disabled={isSubmitting} onClick={() => void handleValidasi("diterima")} style={{ ...buttonStyle, background: "#0d9488", color: "white", border: "1px solid #0d9488" }}>{isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />} {isFinalReview(selectedLaporan) ? "Setujui & tampilkan hasil" : "Setujui & kirim tugas"}</button>
                </div>
              </>
            ) : (
              <div style={{ padding: 14, borderRadius: 12, background: getStatus(selectedLaporan).includes("tolak") || getStatus(selectedLaporan) === "sp04" ? "#fef2f2" : "#ecfdf5", color: "#334155" }}>
                <strong style={{ fontSize: 14 }}>{statusLabel(selectedLaporan)}</strong>
                {selectedLaporan.feedback?.pesan_feedback && <p style={{ margin: "7px 0 0", fontSize: 12, lineHeight: 1.5 }}>{selectedLaporan.feedback.pesan_feedback}</p>}
                {assignedPetugasNames.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 9 }} aria-label="Tim petugas yang ditugaskan">{assignedPetugasNames.map((name, index) => <span key={`${name}-${index}`} style={{ padding: "4px 9px", borderRadius: 999, background: "#ecfeff", color: "#0e7490", fontSize: 11, fontWeight: 700 }}>{name}</span>)}</div>}
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #bbf7d0" }}>
                  <strong style={{ display: "block", marginBottom: 8, fontSize: 13 }}>Hasil petugas</strong>
                  {selectedSurveyResults.length ? selectedSurveyResults.map((survey: any, index: number) => {
                    const documents = collectSurveyDocumentationUrls(survey);
                    return <article key={survey.id ?? `${survey.tanggal_survei}-${index}`} style={{ marginTop: 8, padding: 10, borderRadius: 9, background: "#fff", border: "1px solid #dbeafe" }}>
                      <div style={{ color: "#64748b", fontSize: 11 }}>{survey.tanggal_survei ? new Date(survey.tanggal_survei).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" }) : "Tanggal survei tidak tersedia"}</div>
                      {(survey.kondisi_kekeringan || survey.kondisi_droping || survey.kondisi || survey.status) && <div style={{ marginTop: 6, color: "#0f172a", fontSize: 12, fontWeight: 700 }}>Kondisi: {survey.kondisi_kekeringan || survey.kondisi_droping || survey.kondisi || survey.status}</div>}
                      <p style={{ margin: "6px 0 0", color: "#334155", fontSize: 12, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{survey.hasil_survei || survey.hasil || survey.deskripsi || survey.catatan_petugas || "Petugas belum mengisi ringkasan hasil."}</p>
                      {survey.rekomendasi && <p style={{ margin: "6px 0 0", color: "#475569", fontSize: 12, lineHeight: 1.5, whiteSpace: "pre-wrap" }}><strong>Rekomendasi:</strong> {survey.rekomendasi}</p>}
                      {documents.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(80px, 1fr))", gap: 6, marginTop: 8 }}>{documents.map((url, documentIndex) => <a key={`${url}-${documentIndex}`} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Dokumentasi hasil survei ${documentIndex + 1}`} style={{ display: "block", width: "100%", height: 78, objectFit: "cover", borderRadius: 6, background: "#f1f5f9" }} /></a>)}</div>}
                    </article>;
                  }) : <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 12 }}>Hasil survei petugas belum tersedia untuk laporan ini.</p>}
                </div>
                <Link href={`/dashboard/admin/rekap-survey/lapangan?jenis=${encodeURIComponent(selectedLaporan.jenis_laporan === "droping" ? "droping" : selectedLaporan.jenis_laporan === "geolistrik" ? "geolistrik" : "kekeringan")}&laporan_id=${encodeURIComponent(String(selectedLaporan.id ?? selectedLaporan.id_laporan ?? ""))}`} style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 12, padding: 10, borderRadius: 9, background: "#2563eb", color: "white", textDecoration: "none", fontSize: 12, fontWeight: 700 }}><ClipboardList size={16} /> Lihat hasil survei titik ini</Link>
              </div>
            )}
          </div>
          </div>
        </aside>
        </div>
      )}
    </div>
  );
}

const fieldLabel: React.CSSProperties = { color: "#64748b", fontSize: 11, fontWeight: 700 };
const inputStyle: React.CSSProperties = { boxSizing: "border-box", width: "100%", border: "1px solid #cbd5e1", borderRadius: 9, padding: "9px 10px", background: "#fff", color: "#1e293b", fontSize: 12, outline: "none" };
const pagerButtonStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 3, padding: "6px 8px", border: "1px solid #e2e8f0", borderRadius: 8, background: "white", color: "#475569", fontSize: 10, fontWeight: 700 };
const buttonStyle: React.CSSProperties = { display: "flex", minHeight: 42, alignItems: "center", justifyContent: "center", gap: 7, padding: "9px 10px", borderRadius: 10, fontSize: 12, fontWeight: 750, cursor: "pointer" };
