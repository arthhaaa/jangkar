export default function DevLoginPage() {
  const roles = [
    { key: 'warga', label: 'Warga', desc: 'Nayla Lisabrina Salsabella' },
    { key: 'admin', label: 'Admin', desc: 'Admin J-GIS' },
    { key: 'petugas', label: 'Petugas', desc: 'Petugas Lapangan' },
  ]

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f0f0f0',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          background: '#fff',
          padding: 40,
          borderRadius: 12,
          border: '2px solid #000',
          width: 400,
        }}
      >
        <h1 style={{ textAlign: 'center', marginBottom: 8 }}>J-GIS</h1>
        <p
          style={{
            textAlign: 'center',
            color: '#888',
            fontSize: 13,
            marginBottom: 24,
          }}
        >
          🛠 Halaman Login Sementara (Development)
        </p>

        {roles.map((r) => (
          <a
            key={r.key}
            href={`/api/mock-login?role=${r.key}`}
            style={{
              display: 'block',
              padding: 16,
              marginBottom: 12,
              background: '#0d6e6e',
              color: '#fff',
              textDecoration: 'none',
              borderRadius: 8,
              textAlign: 'center',
            }}
          >
            <div style={{ fontWeight: 'bold', fontSize: 16 }}>
              Login sebagai {r.label}
            </div>
            <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>
              {r.desc}
            </div>
          </a>
        ))}

        <p
          style={{
            textAlign: 'center',
            fontSize: 11,
            color: '#aaa',
            marginTop: 24,
          }}
        >
          Halaman ini hanya untuk testing. Nanti akan diganti dengan login
          sungguhan dari Laravel.
        </p>
      </div>
    </div>
  )
}