import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "آدَابُ دُخُولِ المَسْجِدِ وَالخُرُوجِ مِنْهُ | الدرس التفاعلي ولوحة المعلم",
  description:
    "رحلة تعليمية تفاعلية من 10 شرائح لدرس آداب دخول المسجد والخروج منه (الدرس التاسع ص 72–76) — الدراسات الإسلامية (الفقه والسلوك)، مع لوحة تحكم ومتابعة للمعلم وشهادة بطل آداب المسجد.",
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Cairo:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-cairo text-slate-800 antialiased">
        {children}
      </body>
    </html>
  );
}
