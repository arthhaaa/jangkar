import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import PopupNotificationHost from "@/components/PopupNotificationHost";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "JANGKAR | Jember Antisipasi dan Mitigasi Kekeringan berbasis Geospasial Portal",
  description: "JANGKAR merupakan singkatan dari Jember Antisipasi dan Mitigasi Kekeringan berbasis Geospasial Portal, platform WebGIS untuk pemantauan dan mitigasi kekeringan di Kabupaten Jember.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>{children}<PopupNotificationHost /></body>
    </html>
  );
}
