import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next"
import "./globals.css";
import "./play.css";
import "./snow.css";

export const metadata: Metadata = {
  title: "hyeon-bit | 헤이현이 만든 게임과 앱",
  description: "헤이현이 퇴근하고 만든 게임과 앱입니다.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf7f1",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>
        {children}
        <Analytics />  
      </body>
    </html>
  );
}
