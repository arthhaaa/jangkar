"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { X, Loader2, CheckCircle2, Bell } from "lucide-react";
import { getAssignedPetugasIds } from "@/lib/petugas-assignments";
import { getTeamPetugasNames } from "@/lib/team-petugas";
import { collectReportPhotos, resolveReportPhotoUrl } from "@/lib/report-photos";
import { hasSurveyResult } from "@/lib/has-survey-result";

type TaskFilter = "semua" | "belum" | "selesai";
type TaskTypeFilter = "semua" | "kekeringan" | "droping" | "geolistrik";

const PetaInteraktif = dynamic(() => import("@/components/PetaInteraktif"), { 
  ssr: false,
  loading: () => <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin text-blue-600" size={40} /></div>
});

function toPublicFileUrl(value: any): string | null {
  const url = resolveReportPhotoUrl(value)
  return url || null
}

function getAssignmentPdf(report: any): string | null {
  const feedbacks = Array.isArray(report?.feedbacks) ? report.feedbacks : []
  const roots = [report, report?.feedback, ...feedbacks, report?.feedback_terakhir, report?.latest_feedback, report?.validasi, report?.status_terakhir, report?.penugasan, report?.assignment].filter(Boolean)
  for (const root of roots) {
    const direct = [root.surat_tugas_url, root.url_surat_tugas, root.file_surat_tugas, root.surat_tugas]
      .map(toPublicFileUrl).find(Boolean)
    if (direct) return direct

    let attachments = root.lampiran ?? root.lampirans ?? root.attachments ?? root.media
    if (typeof attachments === 'string' && /^[\[{]/.test(attachments.trim())) {
      try { attachments = JSON.parse(attachments) } catch { attachments = [attachments] }
    }
    const list = Array.isArray(attachments) ? attachments : attachments ? [attachments] : []
    const pdf = list.find((file: any) => {
      const url = typeof file === 'string' ? file : file?.url_file ?? file?.url ?? file?.file_url ?? file?.path ?? file?.file_path ?? file?.nama_file
      const mime = String(file?.mime_type ?? file?.mime ?? file?.type ?? '').toLowerCase()
      return mime.includes('pdf') || String(url ?? '').toLowerCase().split('?')[0].endsWith('.pdf')
    })
    const pdfUrl = toPublicFileUrl(pdf)
    if (pdfUrl) return pdfUrl
  }
  return null
}

export default function PetugasLapanganPage() {
  const [laporanList, setLaporanList] = useState<any[]>([]);
  const [surveiList, setSurveiList] = useState<any[]>([]); // ✅ State untuk daftar survei
  const [selectedLaporan, setSelectedLaporan] = useState<any | null>(null);
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
  const [targetLocation, setTargetLocation] = useState<[number, number] | null>(null);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("semua");
  const [taskTypeFilter, setTaskTypeFilter] = useState<TaskTypeFilter>("semua");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Ambil data laporan (titik peta)
        const [resLaporan, resSurvei] = await Promise.all([
          fetch('/api/petugas-laporan', { cache: 'no-store' }),
          fetch('/api/petugas-laporan?cek_survei=true', { cache: 'no-store' }),
        ]);
        if (!resLaporan.ok) {
          const errorData = await resLaporan.json().catch(() => null);
          throw new Error(errorData?.message || `Gagal mengambil data laporan (${resLaporan.status})`);
        }
        const dataLaporan = await resLaporan.json();

        // 2. Ambil data survei yang sudah diinput
        let dataSurvei = [];
        if (resSurvei.ok) {
          const jsonSurvei = await resSurvei.json();
          dataSurvei = jsonSurvei.data?.data || jsonSurvei.data || jsonSurvei;
        }



        // 3. Proses data laporan
        const mapData = (obj: any, jenis: string) => {
          const arr = obj?.data || obj;
          if (!Array.isArray(arr)) return [];
          return arr.map((item: any) => {
            let coords = item.lokasi_parsed?.coordinates || item.koordinat || item.lokasi?.coordinates || item.lokasi;
            if (coords && typeof coords === 'object' && !Array.isArray(coords) && coords.coordinates) {
              coords = coords.coordinates;
            }
            return {
              ...item,
              jenis_laporan: jenis,
              is_tugas_petugas: (Boolean(item.is_tugas_petugas) || getAssignedPetugasIds(item).length > 0) && !['sp04', 'ditolak', 'rejected'].includes(String(item.status_efektif || item.status_laporan || item.status_pengaduan || item.status || '').toLowerCase()),
              koordinat: Array.isArray(coords) && coords.length >= 2 ? coords : null
            };
          }).filter((i: any) => i.koordinat !== null);
        };

        setLaporanList([
          ...mapData(dataLaporan.kekeringan, 'kekeringan'),
          ...mapData(dataLaporan.droping, 'droping'),
          ...mapData(dataLaporan.geolistrik, 'geolistrik')
        ]);

        setSurveiList(Array.isArray(dataSurvei) ? dataSurvei : []);

      } catch (error) {
        console.error("Gagal mengambil data:", error);
      } finally {
        setLoading(false);
      }
    };

    void fetchData();
    const refreshAssignedReports = () => {
      if (document.visibilityState === 'visible') void fetchData();
    };
    const refreshTimer = window.setInterval(refreshAssignedReports, 10000);
    window.addEventListener('focus', refreshAssignedReports);
    return () => {
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', refreshAssignedReports);
    };
  }, []);

  useEffect(() => {
    if (!selectedLaporan) return;
    const latestReport = laporanList.find((report) => String(report.id) === String(selectedLaporan.id) && report.jenis_laporan === selectedLaporan.jenis_laporan);
    if (latestReport) setSelectedLaporan((current: any) => current?.detailLoaded ? { ...latestReport, ...current } : latestReport);
  }, [laporanList]);

  const fotoLaporan = selectedLaporan ? collectReportPhotos(selectedLaporan) : [];
  const suratTugasUrl = selectedLaporan ? getAssignmentPdf(selectedLaporan) : null;
  const alasanPenolakan = selectedLaporan?.latest_feedback?.pesan_feedback
    || selectedLaporan?.feedback_terakhir?.pesan_feedback
    || selectedLaporan?.feedbacks?.[0]?.pesan_feedback
    || '';

  const selectedStatus = String(
    selectedLaporan?.status_efektif || selectedLaporan?.status_laporan || selectedLaporan?.status_pengaduan || selectedLaporan?.status || '',
  ).toLowerCase();
  const isLaporanDitolak = ['sp04', 'ditolak', 'rejected'].includes(selectedStatus);
  const isSurveyCompleted = hasSurveyResult(selectedLaporan);
  const isStatusDisetujui = isSurveyCompleted
    && ['sp03', 'diterima', 'disetujui', 'approved', 'selesai'].includes(selectedStatus);
  const isLaporanDisetujui = Boolean(selectedLaporan?.is_tugas_petugas) && !isLaporanDitolak;
  const selectedStatusLabel = isLaporanDitolak
    ? 'Ditolak'
    : isStatusDisetujui
      ? 'Hasil survei disetujui'
      : isSurveyCompleted
        ? 'Menunggu validasi hasil survei'
        : isLaporanDisetujui
          ? 'Ditugaskan kepada Anda'
          : ['sp02', 'diproses', 'proses'].includes(selectedStatus)
            ? 'Sedang diproses'
            : 'Menunggu verifikasi admin';

  // ✅ Fungsi untuk mengecek apakah laporan ini sudah disurvei
  const sudahDisurvei = (laporanId: string, jenisLaporan?: string) => {
    const normalizeJenis = (jenis: unknown) => {
      const text = String(jenis || '').toLowerCase();
      return text.includes('geo') ? 'geolistrik' : text.includes('drop') ? 'droping' : 'kekeringan';
    };
    return surveiList.some((s: any) => {
      const surveyReportId = s.id_laporan_geolistrik ?? s.laporan_id_geolistrik ?? s.id_laporan ?? s.laporan_id ?? s.laporan?.id;
      const sameReport = String(surveyReportId ?? '') === String(laporanId);
      return sameReport && (!jenisLaporan || normalizeJenis(s.jenis_laporan ?? s.jenis_survei ?? s.laporan?.jenis_laporan) === normalizeJenis(jenisLaporan));
    });
  };
  const assignedReports = laporanList.filter((report) => report.is_tugas_petugas);
  const hasSurveySubmission = (report: any) => hasSurveyResult(report)
    || sudahDisurvei(String(report.id ?? report.id_laporan ?? report.id_laporan_geolistrik ?? ""), report.jenis_laporan);
  const isStatusDisetujuiForReport = (report: any) => hasSurveySubmission(report) && ['sp03', 'diterima', 'disetujui', 'approved', 'selesai'].includes(
    String(report.status_efektif || report.status_laporan || report.status_pengaduan || report.status || '').trim().toLowerCase(),
  );
  const isTaskComplete = hasSurveySubmission;
  const matchesTaskType = (report: any, filter: TaskTypeFilter) => {
    if (filter === 'semua') return true;
    const type = String(report.jenis_laporan || '').toLowerCase();
    return filter === 'droping' ? type.includes('drop') : type.includes(filter);
  };
  const typeFilteredReports = assignedReports.filter((report) => matchesTaskType(report, taskTypeFilter));
  const jumlahTugasSelesai = typeFilteredReports.filter(isTaskComplete).length;
  const jumlahTugasBelumDiisi = typeFilteredReports.length - jumlahTugasSelesai;
  const filteredAssignedReports = typeFilteredReports.filter((report) => taskFilter === "semua"
    || (taskFilter === "selesai" ? isTaskComplete(report) : !isTaskComplete(report)));

  const openAssignedReport = (report: any) => {
    const coordinates = report?.koordinat;
    if (Array.isArray(coordinates) && coordinates.length >= 2) {
      const latitude = Number(coordinates[1]);
      const longitude = Number(coordinates[0]);
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) setTargetLocation([latitude, longitude]);
    }
    setNotificationOpen(false);
    setSelectedLaporan(report);
    if (report?.jenis_laporan === 'geolistrik') {
      const isSurveyPoint = Boolean(report?.is_hasil_survei_geolistrik);
      const markerId = String(report.id);
      const reportId = String(isSurveyPoint ? report.id_laporan_geolistrik ?? '' : report.id);
      if (!reportId) return;
      setDetailLoadingId(reportId);
      void fetch(`/api/petugas-laporan?id=${encodeURIComponent(reportId)}&jenis_laporan=geolistrik`, { cache: 'no-store' })
        .then(async (response) => {
          if (!response.ok) throw new Error('Detail laporan Geolistrik tidak berhasil dimuat.');
          const payload = await response.json();
          const detail = payload?.data ?? payload;
          setSelectedLaporan((current: any) => {
            if (!current || String(current.id) !== markerId || current.jenis_laporan !== 'geolistrik') return current;
            const pelapor = detail?.pelapor ?? {};
            const desa = detail?.desa ?? {};
            const surveiList = Array.isArray(detail?.surveis) ? detail.surveis : [];
            const selectedSurvei = isSurveyPoint
              ? surveiList.find((survei: any) => String(survei.id) === String(current.id_survei_geolistrik)) ?? surveiList[0]
              : null;
            const selectedTitik = selectedSurvei
              ? (selectedSurvei.titik_mata_air ?? selectedSurvei.titikMataAir ?? []).find((titik: any) => String(titik.id) === markerId)
              : null;
            return {
              ...detail,
              ...current,
              detailLoaded: true,
              id: markerId,
              id_laporan_geolistrik: reportId,
              jenis_laporan: 'geolistrik',
              koordinat: current.koordinat,
              is_tugas_petugas: current.is_tugas_petugas,
              is_hasil_survei_geolistrik: isSurveyPoint,
              is_sudah_disurvei: isSurveyPoint || Boolean(surveiList.length),
              alamat_lokasi: detail?.alamat_lokasi ?? current.alamat_lokasi,
              deskripsi: detail?.deskripsi ?? current.deskripsi,
              foto: detail?.foto ?? current.foto,
              fotos: detail?.fotos ?? current.fotos,
              surveis: surveiList,
              survei_terpilih: selectedSurvei,
              titik_survei_terpilih: selectedTitik,
              nama_pelapor: pelapor.nama_panjang ?? current.nama_pelapor,
              kontak_pelapor: pelapor.no_hp ?? pelapor.email ?? current.kontak_pelapor,
              nama_desa: desa.nama_desa ?? current.desa,
              nama_kecamatan: desa.kecamatan?.nama_kecamatan ?? current.kecamatan,
            };
          });
        })
        .catch((error) => console.error(error))
        .finally(() => setDetailLoadingId((current) => current === reportId ? null : current));
    }
  };

  if (loading) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Loader2 className="animate-spin text-blue-600" size={40} /></div>;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden', backgroundColor: '#f3f4f6' }}>
      <div style={{ position: 'absolute', zIndex: 1200, top: 96, left: 16 }}>
        <button type="button" aria-expanded={notificationOpen} onClick={() => setNotificationOpen((open) => !open)} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '10px 13px', border: '1px solid #e2e8f0', borderRadius: 11, background: '#fff', boxShadow: '0 4px 14px rgba(15,23,42,.16)', color: '#334155', fontSize: 12, fontWeight: 650, cursor: 'pointer' }}>
          <Bell size={17} color={jumlahTugasBelumDiisi > 0 ? '#b91c1c' : '#64748b'} />
          <span>Notifikasi tugas</span>
          <span style={{ display: 'grid', placeItems: 'center', minWidth: 21, height: 21, padding: '0 5px', borderRadius: 999, background: jumlahTugasBelumDiisi > 0 ? '#b91c1c' : '#e2e8f0', color: jumlahTugasBelumDiisi > 0 ? 'white' : '#475569', fontSize: 10, fontWeight: 800 }}>{assignedReports.length}</span>
        </button>
        {notificationOpen && <section aria-label="Notifikasi penugasan" style={{ position: 'absolute', top: 54, left: 0, width: 'min(380px, calc(100vw - 32px))', maxHeight: 'min(62vh, 520px)', display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: 14, background: 'white', boxShadow: '0 16px 40px #0f172a30' }}>
          <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '13px 15px', borderBottom: '1px solid #e2e8f0' }}>
            <div><strong style={{ color: '#0f172a', fontSize: 13 }}>Tugas yang ditugaskan kepada saya</strong><div style={{ marginTop: 3, color: '#64748b', fontSize: 10 }}>{jumlahTugasBelumDiisi} belum selesai · {jumlahTugasSelesai} selesai · diperbarui otomatis</div></div>
            <button type="button" aria-label="Tutup notifikasi tugas" onClick={() => setNotificationOpen(false)} style={{ display: 'grid', placeItems: 'center', width: 28, height: 28, border: 0, borderRadius: 7, background: '#f1f5f9', color: '#475569', cursor: 'pointer' }}><X size={16} /></button>
          </header>
          <div aria-label="Filter jenis tugas" style={{ display: 'flex', gap: 5, overflowX: 'auto', padding: '8px 8px 4px', borderBottom: '1px solid #e2e8f0' }}>
            {([
              ["semua", "Semua", assignedReports.length],
              ["kekeringan", "Pengaduan Kekeringan", assignedReports.filter((report) => matchesTaskType(report, "kekeringan")).length],
              ["droping", "Laporan Dropping Air", assignedReports.filter((report) => matchesTaskType(report, "droping")).length],
              ["geolistrik", "Laporan Geolistrik", assignedReports.filter((report) => matchesTaskType(report, "geolistrik")).length],
            ] as const).map(([key, label, count]) => (
              <button key={key} type="button" aria-pressed={taskTypeFilter === key} onClick={() => setTaskTypeFilter(key)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0, minHeight: 32, padding: '5px 9px', border: 0, borderRadius: 999, background: taskTypeFilter === key ? '#fee2e2' : '#f8fafc', color: taskTypeFilter === key ? '#991b1b' : '#64748b', fontSize: 10, fontWeight: 750, cursor: 'pointer' }}>
                {label}<span>{count}</span>
              </button>
            ))}
          </div>
          <div role="tablist" aria-label="Filter status tugas" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 5, padding: 8, borderBottom: '1px solid #e2e8f0' }}>
            {([
              ["semua", "Semua", typeFilteredReports.length],
              ["belum", "Belum selesai", jumlahTugasBelumDiisi],
              ["selesai", "Selesai", jumlahTugasSelesai],
            ] as const).map(([key, label, count]) => (
              <button key={key} type="button" role="tab" aria-selected={taskFilter === key} onClick={() => setTaskFilter(key)} style={{ minHeight: 36, padding: '6px 4px', border: 0, borderRadius: 8, background: taskFilter === key ? '#fee2e2' : 'transparent', color: taskFilter === key ? '#991b1b' : '#64748b', fontSize: 10, fontWeight: 750, cursor: 'pointer' }}>
                {label} <span style={{ marginLeft: 2 }}>{count}</span>
              </button>
            ))}
          </div>
          <div style={{ overflowY: 'auto', padding: 7 }}>
            {filteredAssignedReports.length ? filteredAssignedReports.map((report, index) => {
              const complete = isTaskComplete(report);
              const acceptedByAdmin = isStatusDisetujuiForReport(report);
              const ticketNumber = report.nomor_tiket ?? report.no_tiket ?? report.nomor_referensi ?? report.nomor_tiket_laporan;
              const typeLabel = report.jenis_laporan === 'droping' || report.jenis_laporan === 'droping_air'
                ? 'Dropping air'
                : report.jenis_laporan === 'geolistrik' ? 'Geolistrik' : 'Kekeringan';
              return <button key={`${report.jenis_laporan}-${report.id}`} type="button" onClick={() => openAssignedReport(report)} style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '10px 9px', border: 0, borderRadius: 9, background: 'white', textAlign: 'left', cursor: 'pointer' }} onMouseEnter={(event) => { event.currentTarget.style.background = '#f8fafc'; }} onMouseLeave={(event) => { event.currentTarget.style.background = 'white'; }}>
                <span style={{ display: 'grid', placeItems: 'center', width: 24, height: 24, flexShrink: 0, borderRadius: 8, background: '#f1f5f9', color: '#475569', fontSize: 10, fontWeight: 800 }}>{index + 1}</span>
                <span style={{ minWidth: 0, flex: 1 }}><strong style={{ display: 'block', overflow: 'hidden', color: '#0f172a', fontSize: 12, textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{report.alamat_lokasi?.split(',')[0] || report.nama_desa || 'Lokasi tugas'}</strong><span style={{ display: 'block', marginTop: 3, color: '#64748b', fontSize: 10 }}>{typeLabel} · No. tiket: {ticketNumber ? String(ticketNumber) : 'belum tersedia'}</span></span>
                <span style={{ flexShrink: 0, padding: '4px 6px', borderRadius: 999, background: acceptedByAdmin ? '#ecfdf5' : '#fff7ed', color: acceptedByAdmin ? '#047857' : '#c2410c', fontSize: 9, fontWeight: 800 }}>{complete ? acceptedByAdmin ? 'DITERIMA ADMIN' : 'MENUNGGU ADMIN' : 'BELUM SELESAI'}</span>
              </button>;
            }) : <div style={{ padding: '22px 12px', color: '#64748b', fontSize: 12, textAlign: 'center' }}>{typeFilteredReports.length === 0 ? 'Belum ada tugas untuk jenis laporan ini.' : taskFilter === 'selesai' ? 'Belum ada tugas yang selesai dikerjakan.' : taskFilter === 'belum' ? 'Semua tugas sudah selesai dikerjakan.' : 'Tidak ada tugas untuk ditampilkan.'}</div>}
          </div>
          <Link href="/dashboard/petugas/survei" onClick={() => setNotificationOpen(false)} style={{ padding: '10px 12px', borderTop: '1px solid #e2e8f0', color: '#b91c1c', fontSize: 11, fontWeight: 750, textAlign: 'center', textDecoration: 'none' }}>Buka daftar survei</Link>
        </section>}
      </div>
      <PetaInteraktif 
        role="petugas" 
        targetLocation={targetLocation}
        showTargetMarker={false}
        laporanList={laporanList} 
        onMarkerClick={openAssignedReport}
        isModeLapor={false}
      />

      {/* PANEL DETAIL PETUGAS */}
      {selectedLaporan && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 3000, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(15,23,42,.52)' }}>
        <style>{`.petugas-report-dialog{width:min(94vw,900px);max-height:88vh;border-radius:14px!important;animation:petugasModalIn .2s ease-out}@keyframes petugasModalIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}.petugas-report-body{padding:18px 24px 22px!important}.petugas-report-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;padding:14px 0;border-bottom:1px dashed #cbd5e1}.petugas-report-actions{display:flex;gap:12px;margin-top:8px;align-items:stretch}.petugas-report-actions>a{min-height:54px}@media(max-width:640px){.petugas-report-dialog{width:calc(100vw - 24px)!important;max-height:92vh!important}.petugas-report-body{padding:16px!important}.petugas-report-facts{grid-template-columns:1fr}.petugas-report-actions{flex-direction:column}.petugas-report-actions>a{width:100%;box-sizing:border-box}.petugas-report-photo{height:clamp(150px,38vh,260px)!important}}`}</style>
        <div role="dialog" aria-modal="true" aria-label="Detail laporan lapangan" className="petugas-report-dialog" style={{ width: 'min(94vw, 900px)', maxHeight: '88vh', backgroundColor: '#ffffff', borderRadius: 14, boxShadow: '0 10px 25px rgba(0,0,0,.22)', display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
          
          <div style={{ backgroundColor: '#f8fafc', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 'bold', color: '#0f172a' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ef4444' }}></div>
              Nomor Tiket: {selectedLaporan.nomor_tiket || selectedLaporan.no_tiket || selectedLaporan.nomor_referensi || selectedLaporan.nomor_tiket_laporan || 'Belum tersedia'}
            </div>
            <div style={{ 
              backgroundColor: isLaporanDitolak ? '#fef2f2' : isStatusDisetujui ? '#ecfdf5' : '#fef3c7',
              color: isLaporanDitolak ? '#b91c1c' : isStatusDisetujui ? '#047857' : '#b45309',
              padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase'
            }}>
              {selectedStatusLabel.toUpperCase()}
            </div>
            <button aria-label="Tutup detail laporan" onClick={() => setSelectedLaporan(null)} style={{ background: 'rgba(255,255,255,0.8)', border: 'none', cursor: 'pointer', padding: '4px', borderRadius: '50%', zIndex: 10 }}>
              <X size={20} color="#64748b" />
            </button>
          </div>
          
          <div className="petugas-report-body" style={{ padding: '18px 24px 22px', display: 'flex', flexDirection: 'column', gap: '16px', minHeight: 0, overflowY: 'auto' }}>
            
            <div style={{ borderBottom: '1px dashed #cbd5e1', paddingBottom: '12px' }}>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', color: '#0f172a', fontWeight: 500 }}>
                {selectedLaporan.alamat_lokasi ? selectedLaporan.alamat_lokasi.split(',')[0] : "Lokasi Tidak Diketahui"}
              </h2>
              <p style={{ margin: 0, fontSize: '14px', color: '#2563eb', fontWeight: 500 }}>
                {selectedLaporan.alamat_lokasi || "Alamat tidak tersedia"}
              </p>
            </div>

            <section style={{ padding: 12, border: '1px solid #e2e8f0', borderRadius: 10, background: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                <strong style={{ color: '#0f172a', fontSize: 13 }}>Dokumentasi laporan</strong>
                <span style={{ color: '#64748b', fontSize: 11 }}>{fotoLaporan.length} foto</span>
              </div>
              {fotoLaporan.length ? (
                <div style={{ display: 'grid', gridTemplateColumns: fotoLaporan.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr', gap: 8 }}>
                  {fotoLaporan.map((url, index) => (
                    <a key={`${url}-${index}`} href={url} target="_blank" rel="noopener noreferrer" title="Buka foto ukuran penuh" style={{ display: 'block', overflow: 'hidden', borderRadius: 8, border: '1px solid #cbd5e1', background: '#e2e8f0' }}>
                    <img className="petugas-report-photo" src={url} alt={`Foto laporan ${index + 1}`} loading="lazy" style={{ display: 'block', width: '100%', height: fotoLaporan.length > 1 ? 132 : 210, objectFit: 'cover' }} />
                    </a>
                  ))}
                </div>
              ) : (
                <div style={{ minHeight: 110, display: 'grid', placeItems: 'center', border: '1px dashed #cbd5e1', borderRadius: 8, color: '#94a3b8', fontSize: 13 }}>
                  Belum ada foto dokumentasi pada laporan ini.
                </div>
              )}
              {selectedLaporan.deskripsi && <p style={{ margin: '9px 0 0', color: '#64748b', fontSize: 12, lineHeight: 1.5 }}>{selectedLaporan.deskripsi}</p>}
            </section>

            <div className="petugas-report-facts">
              <div>
                <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Pelapor:</div>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#0f172a' }}>{selectedLaporan.nama_pelapor || "-"}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Kontak:</div>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#2563eb' }}>{selectedLaporan.kontak_pelapor || "-"}</div>
              </div>
            </div>
            {getTeamPetugasNames(selectedLaporan).length > 0 && <section aria-label="Tim petugas yang ditugaskan" style={{ padding: 11, border: '1px solid #cffafe', borderRadius: 9, background: '#ecfeff' }}>
              <strong style={{ display: 'block', marginBottom: 7, color: '#155e75', fontSize: 11 }}>Tim petugas</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{getTeamPetugasNames(selectedLaporan).map((name, index) => <span key={`${name}-${index}`} style={{ padding: '4px 8px', borderRadius: 999, background: 'white', color: '#0e7490', fontSize: 10, fontWeight: 700 }}>{name}</span>)}</div>
            </section>}

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#475569' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
              {selectedLaporan.koordinat ? `Jl. ${selectedLaporan.alamat_lokasi?.split(',')[0] || ''} (${selectedLaporan.koordinat[1].toFixed(4)}, ${selectedLaporan.koordinat[0].toFixed(4)})` : "Koordinat tidak tersedia"}
            </div>

            {detailLoadingId === String(selectedLaporan.id) && <div role="status" style={{ padding: '9px 12px', borderRadius: 8, background: '#eff6ff', color: '#1d4ed8', fontSize: 12 }}>Memuat detail lengkap pengajuan…</div>}
            {selectedLaporan.jenis_laporan === 'geolistrik' && (selectedLaporan.nama_desa || selectedLaporan.nama_kecamatan || selectedLaporan.tanggal_pelaporan) && (
              <div className="petugas-report-facts">
                <div><div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Desa / Kecamatan</div><div style={{ fontSize: 13, color: '#0f172a', fontWeight: 650 }}>{[selectedLaporan.nama_desa, selectedLaporan.nama_kecamatan].filter(Boolean).join(' · ') || '-'}</div></div>
                <div><div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Tanggal pengajuan</div><div style={{ fontSize: 13, color: '#0f172a', fontWeight: 650 }}>{selectedLaporan.tanggal_pelaporan || selectedLaporan.created_at || '-'}</div></div>
              </div>
            )}

            {selectedLaporan.jenis_laporan === 'geolistrik' && Array.isArray(selectedLaporan.surveis) && selectedLaporan.surveis.length > 0 && (
              <section style={{ padding: 14, border: '1px solid #bbf7d0', borderRadius: 10, background: '#f0fdf4' }}>
                <strong style={{ display: 'block', marginBottom: 8, color: '#166534', fontSize: 13 }}>Riwayat survei Geolistrik</strong>
                {selectedLaporan.surveis.map((survei: any, index: number) => <div key={survei.id || index} style={{ padding: '9px 0', borderTop: index ? '1px solid #dcfce7' : 0, color: '#334155', fontSize: 12, lineHeight: 1.55 }}>
                  <div style={{ color: '#64748b', fontSize: 11 }}>{survei.tanggal_survei || '-'} · {getTeamPetugasNames(survei).join(', ') || 'Petugas lapangan'}</div>
                  <div style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>{survei.catatan_hasil || 'Tidak ada catatan hasil.'}</div>
                </div>)}
              </section>
            )}

            {selectedLaporan.is_hasil_survei_geolistrik && (
              <section style={{ padding: 14, border: '1px solid #99f6e4', borderRadius: 10, background: '#f0fdfa' }}>
                <strong style={{ display: 'block', marginBottom: 8, color: '#0f766e', fontSize: 14 }}>Form hasil survei pada titik ini</strong>
                {selectedLaporan.survei_terpilih ? <>
                  <div style={{ marginBottom: 8, color: '#64748b', fontSize: 11 }}>{selectedLaporan.survei_terpilih.tanggal_survei || '-'} · {getTeamPetugasNames(selectedLaporan.survei_terpilih).join(', ') || selectedLaporan.nama_petugas_survei || 'Petugas lapangan'}</div>
                  <p style={{ margin: '0 0 10px', color: '#334155', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{selectedLaporan.survei_terpilih.catatan_hasil || 'Tidak ada catatan hasil survei.'}</p>
                  {selectedLaporan.titik_survei_terpilih?.keterangan && <div style={{ marginBottom: 10, color: '#334155', fontSize: 12, lineHeight: 1.55 }}><strong>Keterangan titik:</strong> {selectedLaporan.titik_survei_terpilih.keterangan}</div>}
                  {toPublicFileUrl(selectedLaporan.survei_terpilih.dokumentasi_url || selectedLaporan.survei_terpilih.dokumentasi) && <img src={toPublicFileUrl(selectedLaporan.survei_terpilih.dokumentasi_url || selectedLaporan.survei_terpilih.dokumentasi) || ''} alt="Dokumentasi hasil survei Geolistrik" style={{ display: 'block', width: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 8, background: '#e2e8f0' }} />}
                </> : <div role="status" style={{ color: '#64748b', fontSize: 12 }}>{detailLoadingId ? 'Memuat hasil survei…' : 'Rincian hasil survei belum tersedia.'}</div>}
              </section>
            )}

            {isLaporanDisetujui ? (
              <>
              <div className="petugas-report-actions">
                {suratTugasUrl ? <a href={suratTugasUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 16px', textDecoration: 'none', color: '#991b1b', boxShadow: '0 1px 3px rgba(0,0,0,.1)', minWidth: 100 }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                  <span style={{ marginTop: 4, fontSize: 11, fontWeight: 750 }}>Buka Surat Tugas</span>
                  <span style={{ marginTop: 2, fontSize: 10, color: '#64748b' }}>PDF / dokumen</span>
                </a> : <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minWidth: 110, padding: 10, border: '1px dashed #cbd5e1', borderRadius: 8, color: '#64748b', fontSize: 11, textAlign: 'center' }}>Surat tugas belum tersedia</div>}

                {/* ✅ TOMBOL DINAMIS: Cek apakah sudah disurvei */}
                {isSurveyCompleted || sudahDisurvei(selectedLaporan.id, selectedLaporan.jenis_laporan) ? (
                  <div role="status" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 12, border: '1px solid #bfdbfe', borderRadius: 8, background: '#eff6ff', color: '#1d4ed8', fontSize: 13, fontWeight: 700, textAlign: 'center' }}>
                    <CheckCircle2 size={18} /> Survei sudah dikirim oleh tim
                  </div>
                ) : (
                  <Link 
                    href={`/dashboard/petugas/survei/laporan?laporan_id=${encodeURIComponent(selectedLaporan.id)}&jenis_laporan=${encodeURIComponent(selectedLaporan.jenis_laporan)}`}
                    style={{ 
                      flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', 
                      backgroundColor: '#0f172a', color: '#ffffff', padding: '12px', 
                      borderRadius: '8px', textDecoration: 'none', fontSize: '14px', 
                      fontWeight: 'bold', boxShadow: '0 4px 6px rgba(15, 23, 42, 0.3)'
                    }}
                  >
                    BUAT HASIL SURVEI
                  </Link>
                )}
              </div>
              {suratTugasUrl && (
                <details style={{ marginTop: 10, border: '1px solid #e2e8f0', borderRadius: 9, background: '#fff' }}>
                  <summary style={{ padding: '11px 13px', color: '#334155', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Pratinjau surat tugas</summary>
                  <iframe src={suratTugasUrl} title="Pratinjau surat tugas admin" style={{ display: 'block', width: '100%', height: 380, border: 0, borderTop: '1px solid #e2e8f0' }} />
                </details>
              )}
              </>
            ) : (
              <div style={{ 
                marginTop: '10px', display: isLaporanDitolak ? 'block' : 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                padding: isLaporanDitolak ? '0' : '12px', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold',
                backgroundColor: isLaporanDitolak ? 'transparent' : isStatusDisetujui ? '#ecfdf5' : '#fef3c7', color: isLaporanDitolak ? '#b91c1c' : isStatusDisetujui ? '#047857' : '#b45309'
              }}>
                {isLaporanDitolak ? (
                  <>
                    <strong>Laporan ditolak oleh admin.</strong>
                    {alasanPenolakan && <div style={{ marginTop: 5, padding: '10px 12px', border: '1px solid #fecaca', borderRadius: 8, background: '#fef2f2', color: '#7f1d1d', fontSize: 12, fontWeight: 500, lineHeight: 1.5 }}>{alasanPenolakan}</div>}
                  </>
                ) : isSurveyCompleted ? `Titik ini sudah disurvei${selectedLaporan.nama_petugas_survei || selectedLaporan.nama_petugas ? ` oleh ${selectedLaporan.nama_petugas_survei || selectedLaporan.nama_petugas}` : ' oleh petugas lain'}. Titik tetap ditampilkan sebagai informasi.` : selectedStatus === 'diproses' ? 'Laporan ini sedang ditangani petugas lain.' : isStatusDisetujui ? 'Laporan sudah divalidasi admin dan akan ditampilkan sebagai informasi.' : 'Menunggu verifikasi dari Admin.'}
              </div>
            )}
          </div>
        </div>
        </div>
      )}
    </div>
  );
}
