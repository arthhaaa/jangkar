import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import { ArrowLeft, AtSign, BriefcaseBusiness, Code2, Compass, Database, LayoutTemplate, Mail, Map, Network, ShieldCheck, Users } from "lucide-react";

const team = [
  {
    name: "Atsilah Fakihatul Jannah",
    displayName: "Atsila",
    role: "Project Manager",
    icon: Compass,
    tone: "rose",
    description: "Mengatur arah dan prioritas pengembangan JANGKAR, menyusun rencana kerja, serta memastikan koordinasi antaranggota berjalan baik hingga setiap bagian sistem terintegrasi.",
    contacts: [{ label: "Instagram · @atsilaah", href: "https://www.instagram.com/atsilaah?jplx=MWIzbTJhaGFqejY3MA%3D%3D&utm_source=qr", type: "instagram" }, { label: "LinkedIn · Atsilah Fakihatul Jannah", href: "https://www.linkedin.com/in/atsilah", type: "linkedin" }, { label: "attsilah@gmail.con", href: "mailto:attsilah@gmail.con", type: "email" }],
  },
  {
    name: "Intan Muliawati Rayhana",
    displayName: "Intan",
    role: "System Analyst",
    icon: Network,
    tone: "blue",
    description: "Menggali kebutuhan pengguna dan menerjemahkannya menjadi alur proses, kebutuhan fitur, serta rancangan sistem yang menjadi acuan tim dalam membangun JANGKAR.",
    contacts: [{ label: "Instagram · @ntn_mlwtr", href: "https://www.instagram.com/ntn_mlwtr?dmpr=cDZwcTM2ZmhsMWZl", type: "instagram" }, { label: "LinkedIn · Intan Rayhana", href: "https://www.linkedin.com/in/intan-rayhana-473a14330?utm_source=share_via&utm_content=profile&utm_medium=member_android", type: "linkedin" }, { label: "intanrayhana428@gmail.com", href: "mailto:intanrayhana428@gmail.com", type: "email" }],
  },
  {
    name: "Nayla Lisabrina Salsabella",
    displayName: "Sabrina",
    role: "UI/UX Designer",
    icon: LayoutTemplate,
    tone: "violet",
    description: "Merancang struktur tampilan dan pengalaman penggunaan agar informasi, peta, dan fitur JANGKAR mudah dipahami serta nyaman digunakan di berbagai ukuran layar.",
    contacts: [{ label: "Instagram · @aylaslsbll", href: "https://www.instagram.com/aylaslsbll?knvt=czByeTV3YTZ1Mm8=", type: "instagram" }, { label: "LinkedIn · Nayla Lisabrina Salsabella", href: "https://www.linkedin.com/in/naylalisabrina?utm_source=share_via&utm_content=profile&utm_medium=member_android", type: "linkedin" }, { label: "sabrinanaila65@gmail.com", href: "mailto:sabrinanaila65@gmail.com", type: "email" }],
  },
  {
    name: "Quartha Yudha",
    displayName: "Yudha",
    role: "Frontend Developer",
    icon: Code2,
    tone: "cyan",
    description: "Membangun antarmuka JANGKAR menjadi halaman web yang interaktif dan responsif, serta menghubungkan komponen tampilan dengan layanan data sistem.",
    contacts: [{ label: "Instagram · @artthhaaa_", href: "https://www.instagram.com/artthhaaa_/", type: "instagram" }, { label: "LinkedIn · quartha-yudha", href: "https://www.linkedin.com/in/quartha-yudha-60749b310/", type: "linkedin" }, { label: "quarthayudha@gmail.com", href: "mailto:quarthayudha@gmail.com", type: "email" }],
  },
  {
    name: "Muhammad Radhitya Arifiansyah",
    displayName: "Radit",
    role: "Backend Developer",
    icon: Database,
    tone: "amber",
    description: "Mengembangkan layanan sisi server, mengelola alur data dan proses aplikasi, serta mendukung integrasi API yang dibutuhkan oleh fitur JANGKAR.",
    contacts: [{ label: "Instagram · @ff.radhitya_a", href: "https://www.instagram.com/ff.radhitya_a/", type: "instagram" }, { label: "LinkedIn · Muhammad Radhitya Arifiansyah", href: "https://www.linkedin.com/in/muhammad-radhitya-arifiansyah-416855279/", type: "linkedin" }, { label: "raditya.bwi15@gmail.com", href: "mailto:raditya.bwi15@gmail.com", type: "email" }],
  },
  {
    name: "Muhammad Habib Ar-Rasyid Ashar",
    displayName: "Habib",
    role: "Backend Developer",
    icon: ShieldCheck,
    tone: "green",
    description: "Mendukung pengembangan backend, termasuk pengelolaan data, logika fitur, dan integrasi layanan agar proses aplikasi berjalan terstruktur dan andal.",
    contacts: [{ label: "Instagram · @habibarrasyid17", href: "https://www.instagram.com/habibarrasyid17/", type: "instagram" }, { label: "LinkedIn · muhammad-habib-ar-rasyid-ashar", href: "https://www.linkedin.com/in/muhammad-habib-ar-rasyid-ashar-94447a330/", type: "linkedin" }, { label: "mhabibarrasyid03@gmail.com", href: "mailto:mhabibarrasyid03@gmail.com", type: "email" }],
  },
  {
    name: "Randy Putranto",
    displayName: "Randy",
    role: "GIS Specialist",
    icon: Map,
    tone: "teal",
    description: "Mengolah dan menyiapkan data geospasial, menyusun informasi berbasis lokasi, serta mendukung penyajian peta dan analisis spasial untuk mitigasi kekeringan.",
    contacts: [{ label: "Instagram · @randy.hit", href: "https://www.instagram.com/randy.hit/", type: "instagram" }, { label: "LinkedIn · Randy Putranto", href: "https://www.linkedin.com/in/randy-putranto/", type: "linkedin" }, { label: "randy.putra.ant@gmail.com", href: "mailto:randy.putra.ant@gmail.com", type: "email" }],
  },
];

export default function TimPengembangPage() {
  return (
    <main className="team-page">
      <Navbar />
      <div className="team-page-content">
        <section className="team-hero" aria-labelledby="team-title">
          <div className="team-hero-orb team-hero-orb-one" />
          <div className="team-hero-orb team-hero-orb-two" />
          <div className="team-hero-copy">
            <Link href="/" className="team-back-link"><ArrowLeft size={16} /> Kembali ke Beranda</Link>
            <span className="team-eyebrow"><Users size={15} /> ORANG-ORANG DI BALIK JANGKAR</span>
            <h1 id="team-title">Satu tim, satu tujuan:<br /><span>Jember tangguh kekeringan.</span></h1>
            <p>Kenali tujuh anggota tim yang merancang dan mengembangkan JANGKAR, portal geospasial untuk mendukung informasi dan mitigasi kekeringan di Kabupaten Jember.</p>
            <div className="team-count"><strong>07</strong><span>anggota<br />pengembang</span><i aria-hidden="true" /></div>
          </div>
          <div className="team-hero-visual" aria-hidden="true">
            <div className="team-orbit team-orbit-outer" />
            <div className="team-orbit team-orbit-inner" />
            <div className="team-visual-center"><Image src="/icon.png" alt="Logo JANGKAR" width={82} height={82} className="team-center-logo" /></div>
            {team.map((member, index) => <div key={member.displayName} className={`team-orbit-dot team-dot-${index + 1}`}><span>{member.displayName.slice(0, 1)}</span></div>)}
            <span className="team-visual-label">BERGERAK BERSAMA</span>
          </div>
        </section>

        <section className="team-members-section" aria-labelledby="team-members-title">
          <div className="team-section-heading">
            <div><span className="team-eyebrow">PERAN & KONTRIBUSI</span><h2 id="team-members-title">Kenali tim pengembang</h2></div>
            <p>Setiap peran saling melengkapi dalam menghadirkan JANGKAR, dari perencanaan hingga informasi spasial.</p>
          </div>
          <div className="team-member-grid">
            {team.map((member, index) => {
              const Icon = member.icon;
              return (
                <article className={`team-member-card tone-${member.tone}`} key={member.displayName}>
                  <div className="team-card-top"><span className="team-card-index">0{index + 1} / 07</span><div className="team-card-icon"><Icon size={21} strokeWidth={1.8} /></div></div>
                  <div className="team-avatar" aria-hidden="true">{member.displayName.slice(0, 1)}</div>
                  <span className="team-role">{member.role}</span>
                  <h3>{member.displayName}</h3>
                  <p className="team-full-name">{member.name}</p>
                  <p className="team-description">{member.description}</p>
                  {member.contacts.length > 0 && <div className="team-contact-list" aria-label={`Kontak ${member.displayName}`}>
                    {member.contacts.map((contact) => {
                      const ContactIcon = contact.type === "instagram" ? AtSign : contact.type === "linkedin" ? BriefcaseBusiness : Mail;
                      return <a key={contact.type} href={contact.href} target={contact.type === "email" ? undefined : "_blank"} rel={contact.type === "email" ? undefined : "noreferrer"} aria-label={contact.label}><ContactIcon size={15} /><span>{contact.label}</span></a>;
                    })}
                  </div>}
                  <div className="team-card-line" />
                </article>
              );
            })}
          </div>
        </section>

        <section className="team-closing"><div className="team-closing-icon"><Users size={22} /></div><div><span>BERSAMA UNTUK JEMBER</span><h2>Informasi yang lebih baik dimulai dari kolaborasi.</h2></div><Link href="/peta">Jelajahi peta <ArrowLeft size={16} /></Link></section>
        <footer className="team-page-footer"><span>JANGKAR · Jember Antisipasi dan Mitigasi Kekeringan berbasis Geospasial Portal</span><span>Dikembangkan bersama untuk Kabupaten Jember</span></footer>
      </div>
    </main>
  );
}
