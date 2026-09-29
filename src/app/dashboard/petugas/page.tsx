"use client";

import { useEffect, useState } from "react";

export default function PetugasDashboard() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const data = localStorage.getItem("jgis_user");

    if (data) {
      setUser(JSON.parse(data));
    }
  }, []);

  return (
    <div>
      <h1>Dashboard Petugas</h1>

      <p>
        Selamat datang,
        {" "}
        <strong>
          {user?.nama || "Petugas"}
        </strong>
      </p>

      <div className="dashboard-cards">

        <div className="dashboard-card">
          <h3>Total Survei</h3>
          <strong>0</strong>
        </div>

        <div className="dashboard-card">
          <h3>Laporan Masuk</h3>
          <strong>0</strong>
        </div>

        <div className="dashboard-card">
          <h3>Pengajuan</h3>
          <strong>0</strong>
        </div>

      </div>
    </div>
  );
}