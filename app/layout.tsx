import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next"
import "./globals.css";
import "./play.css";
import "./weather.css";
import { seasonsByMonth } from "./seasons";

export const metadata: Metadata = {
  title: "hyeon-bit | 헤이현이 만든 게임과 앱",
  description: "헤이현이 퇴근하고 만든 게임과 앱입니다.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#191d20",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          document.documentElement.dataset.initialSeason = ${JSON.stringify(seasonsByMonth)}[
            Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric" }).format(new Date())) - 1
          ];
        ` }} />
      </head>
      <body>
        {children}
        <Analytics />  
      </body>
    </html>
  );
}
