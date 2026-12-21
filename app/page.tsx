"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { reelsViews } from "./reels-views";
import { SeasonWindow, type WeatherState } from "./season-window";
import { WeatherLayer } from "./weather-layer";
import { currentSeason, seasonDetails, type Season } from "./seasons";

type MediaKind = "mobile" | "web" | "responsive" | "desktop-app";
type Project = {
  id: string;
  number: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  detail: string;
  tags: string[];
  href?: string;
  notionUrl?: string;
  downloads?: { label: string; href: string; filename?: string }[];
  download?: {
    primary: string;
    zip?: string;
    filename: string;
  };
  mediaKind: MediaKind;
  media: {
    cover?: string;
    desktop?: string;
    mobile?: string;
    app?: string;
  };
};

const projects: Project[] = [
  {
    id: "infinity-castle",
    number: "01",
    title: "귀멸의 칼날 · Infinity Castle Launcher",
    category: "WINDOWS DESKTOP APP",
    summary: "내 바탕화면을 무한성으로 바꾸고 싶어서 만들었어요.",
    description: "무한성 배경에 창호 모양 런처를 띄우고, 자주 쓰는 앱을 비파 소리와 함께 열 수 있어요.",
    detail: "ZIP을 풀고 폴더 안의 Infinity Castle launcher.exe를 실행해 주세요.",
    tags: ["Windows", "귀멸의 칼날", "바탕화면 런처"],
    downloads: [{
      label: "Windows 무설치 ZIP 다운로드",
      href: "https://github.com/Ahnjunghyeon/Hyeonbit/releases/download/infinitycastle/Infinity.Castle.launcher.zip",
    }],
    mediaKind: "desktop-app",
    media: { cover: "/projects/covers/infinity-castle.webp" },
  },
  {
    id: "usagi-volume",
    number: "02",
    title: "우사기 귀 볼륨 조절",
    category: "WINDOWS DESKTOP APP",
    summary: "우사기 귀를 위아래로 움직여 Windows 볼륨을 조절해 보세요.",
    description: "바탕화면의 우사기 귀를 끌어 볼륨을 조절하는 Windows 64비트 앱입니다. 키보드 볼륨 키를 누르면 귀도 함께 움직이고, 볼륨이 100%에 도달하면 짧은 ‘뿌릿’ 동작을 볼 수 있습니다.",
    detail: "ZIP을 모두 압축 해제한 뒤 폴더 안의 EXE를 실행해 주세요.",
    tags: ["Windows", "볼륨 조절", "바탕화면 위젯"],
    downloads: [
      {
        label: "무설치판 다운로드",
        href: "https://github.com/Ahnjunghyeon/Hyeonbit/releases/download/usagi_volume/Usagi-Volume-exe.zip",
        filename: "usagi-volume-exe-V2.zip",
      },
    ],
    mediaKind: "desktop-app",
    media: { cover: "/projects/covers/usagi-volume.webp" },
  },
  {
    id: "kurimanju-beer",
    number: "03",
    title: "쿠리만쥬의 생맥주 한 잔",
    category: "WEB GAME",
    summary: "쿠리만쥬에게 생맥주 한 잔을 따라주세요.",
    description: "맥주를 따르고 거품을 올린 뒤 쿠리만쥬에게 잔을 건네는 웹 미니게임입니다.",
    detail: "맥주와 거품 버튼을 누르는 동안 잔이 차오릅니다. 쿠리만쥬의 반응과 점수를 확인하고, 330cc부터 500cc와 1000cc에 도전해 보세요.",
    tags: ["미니게임", "생맥주"],
    href: "https://kurimanjubeer.vercel.app/",
    mediaKind: "web",
    media: { cover: "/projects/covers/kurimanju-beer.webp", desktop: "/projects/kurimanju-beer.webp" },
  },
  {
    id: "whitechrismas",
    number: "04",


    title: "WhiteChrismas",
    category: "WINDOWS DESKTOP APP",
    summary: "바탕화면과 창가에 내려앉는 포근한 겨울",
    description: "눈이 내리고 창 위에 쌓이는 Windows 데스크톱 앱입니다. 눈덩이와 눈사람, 겨울 장식으로 나만의 겨울을 꾸며보세요.",
    detail: "ZIP을 모두 압축 해제한 뒤 폴더 안의 EXE를 실행해 주세요. EXE와 함께 제공되는 파일 및 폴더를 함께 보관해 주세요. 치이카와_겨울버전을 함께 실행하면 눈사람과 장식 줄에 캐릭터가 매달리는 상호작용을 즐길 수 있습니다. Wintermas 기반의 수정 버전입니다.",
    tags: ["Windows", "겨울", "눈", "Chiikawa 호환"],
    downloads: [{ label: "WhiteChrismas ZIP 다운로드", href: "https://github.com/Ahnjunghyeon/Hyeonbit/releases/download/whitechrismas-v0.2.24/WhiteChrismas.zip", filename: "WhiteChrismas.zip" }],
    mediaKind: "desktop-app",
    media: { cover: "/projects/covers/whitechrismas.webp", app: "/projects/whitechrismas-logo.png" },
  },
  {
    id: "chiikawa-winter-v3",
    number: "05",
    title: "치이카와_겨울버전(WhiteChrismas 호환)",
    category: "WINDOWS DESKTOP APP",
    summary: "WhiteChrismas와 함께 즐기는 치이카와의 겨울",
    description: "바탕화면에서 움직이는 치이카와 친구들의 겨울버전입니다. WhiteChrismas를 함께 실행하면 겨울 장식과 상호작용합니다.",
    detail: "기존 치이카와 앱을 종료하고 ZIP을 모두 압축 해제한 뒤 Chiikawa_winter_v3.exe를 실행해 주세요. EXE와 함께 제공되는 파일 및 폴더를 함께 보관해 주세요. WhiteChrismas v0.2.24와 함께 사용하면 눈사람 및 장식 줄에 매달리고 줄의 흔들림에 반응하는 동작을 즐길 수 있습니다. 두 앱은 각각 실행해 주세요.",
    tags: ["Windows", "Chiikawa", "겨울버전", "WhiteChrismas 호환"],
    downloads: [{ label: "치이카와 겨울버전 ZIP 다운로드", href: "https://github.com/Ahnjunghyeon/Hyeonbit/releases/download/chiikawa-winter-v3-v0.6.8/Chiikawa_winter_v3.zip", filename: "Chiikawa_winter_v3.zip" }],
    mediaKind: "desktop-app",
    media: { app: "/projects/chiikawa-logo.png" },
  },
  {
    id: "hyeonbit-rug",
    number: "06",
    title: "현빗러그",
    category: "WINDOWS DESKTOP APP",
    summary: "바탕화면 위에서 펼치는 나만의 검술",
    description: "러그를 잡아 옮기고, 다양한 호흡의 검기로 잘라보는 Windows 무설치 앱입니다.",
    detail: "ZIP을 모두 압축 해제한 뒤 HyeonbitRug.exe를 실행해 주세요. Node.js 설치는 필요하지 않습니다. EXE와 DLL, resources 폴더를 함께 보관해 주세요. 좌클릭 이동 · 우클릭 베기 · Ctrl+휠 크기 · Ctrl+Shift+휠 검술 변경 · Ctrl+Shift+R 원위치. Windows 64비트 테스트 배포본입니다.",
    tags: ["Windows", "무설치", "귀멸의 칼날", "바탕화면 러그"],
    downloads: [{ label: "Windows 무설치 ZIP 다운로드 · 약 171MB", href: "https://github.com/Ahnjunghyeon/Hyeonbitsub/releases/download/rug-v0.1.0/Hyeonbit-Rug.zip", filename: "Hyeonbit-Rug.zip" }],
    mediaKind: "desktop-app",
    media: { app: "/projects/hyeonbit-rug.webp" },
  },
  {
    id: "chiikawa-license",
    number: "07",
    title: "치이카와 자격증 시험",
    category: "CHIIKAWA CERTIFICATE EXAM",
    summary: "치이카와 친구들과 함께하는 자격증 시험",
    description: "치이카와 세계관으로 즐기는 제초 자격증 시험 웹앱입니다.",
    detail: "문제를 풀고 시험 결과와 취득한 자격증을 확인할 수 있습니다. 카드를 누르거나 실행 버튼을 선택하면 시험장으로 바로 이동합니다.",
    tags: ["Chiikawa", "Certificate Exam", "Web App"],
    href: "https://ckwl.vercel.app/",
    mediaKind: "web",
    media: { desktop: "/projects/chiikawa-license-logo.png" },
  },
  {
    id: "chiikawa-windows",
    number: "08",
    title: "치이카와 Windows 다운로드",
    category: "WINDOWS DESKTOP APP",
    summary: "WINDOWS용 바탕화면 치이카와 굿즈",
    description: "치이카와·하치와레·우사기·모몽가가 캐릭터로 구성되어있습니다.",
    detail: "압축을 푼 뒤 Chiikawa.exe를 실행하면 됩니다. 창 옆에 매달린 캐릭터는 약 1초 뒤 벽을 타고 올라가고, 꼭대기에서 산책과 휴식 동작을 이어갑니다. 설치 방법과 단축키, 주의사항은 Notion 가이드에서 확인할 수 있습니다.",
    tags: ["Windows", "Desktop App", "Chiikawa"],
    notionUrl: "https://app.notion.com/p/Windows-3feb927d091c81079696fd0a07485589?source=copy_link",
    downloads: [{
      label: "Windows 앱 ZIP 다운로드",
      href: "https://github.com/Ahnjunghyeon/Hyeonbit/releases/download/Chiikawa/Chiikawa.v2.zip",
      filename: "Chiikawa.v2.zip"
    }],
    mediaKind: "desktop-app",
    media: { app: "/projects/chiikawa-logo.png" },
  },
  {
    id: "chiikawa-assets",
    number: "09",
    title: "치이카와 프롬프트",
    category: "AI APP BUILD GUIDE",
    summary: "Assets와 프롬프트로 바탕화면 캐릭터 앱 만들기",
    description: "이미지 assets를 준비하고 GPT-ASTRA에 구현 프롬프트를 입력해 Windows 캐릭터 앱을 만드는 가이드입니다.",
    detail: "Node.js와 편집기 설치부터 assets 배치, Electron 앱 구조, 캐릭터의 걷기·매달리기·벽타기 상태, 빌드 및 실제 Windows 검증까지 안내합니다. 전체 설명과 복사용 프롬프트는 Notion 페이지에서 확인할 수 있습니다.",
    tags: ["GPT-ASTRA", "Assets", "Prompt"],
    notionUrl: "https://app.notion.com/p/GPT-ASTRA-Assets-3feb927d091c81ae926cd1e7b7d6deec?source=copy_link",
    downloads: [{ label: "Assets ZIP 다운로드", href: "/downloads/Chiikawa_Assets.zip", filename: "Chiikawa_Assets.zip" }],
    mediaKind: "desktop-app",
    media: { app: "/projects/chiikawa-logo.png" },
  },
  {
    id: "chiikawa-mac",
    number: "10",
    title: "치이카와 Mac 다운로드(임시)",
    category: "MAC DESKTOP APP",
    summary: "Apple Silicon 맥에서 실행하는 치이카와 데스크톱 앱",
    description: "Apple Silicon(arm64) Mac용 Chiikawa 앱입니다. macOS 13 이상에서 사용할 수 있습니다.",
    detail: "ZIP 파일을 다운로드한 뒤 압축을 풀고 Chiikawa.app을 실행하세요. 앱을 자주 사용할 경우 응용 프로그램 폴더로 옮겨두면 편리합니다.",
    tags: ["macOS", "Apple Silicon", "Desktop App", "Chiikawa"],
    downloads: [{ label: "Mac 앱 ZIP 다운로드", href: "/downloads/Chiikawa_Mac.zip", filename: "Chiikawa_Mac.zip" }],
    mediaKind: "desktop-app",
    media: { app: "/projects/chiikawa-logo.png" },
  },
  {
    id: "flowmark",
    number: "11",
    title: "Flowmark",
    category: "WEB + MOBILE",
    summary: "중요한 시장 흐름을 빠르게 확인하는 경제 뉴스 서비스",
    description:
      "기존 NEWDAM을 리디자인해, 쏟아지는 경제 뉴스 속에서 지금 먼저 봐야 할 이슈와 관련 종목을 더 빠르게 파악할 수 있도록 만든 서비스입니다.",
    detail:
      "뉴스를 많이 보여주는 것보다 사용자가 시장의 흐름을 놓치지 않도록 우선순위와 맥락을 정리하는 데 집중했습니다. 웹과 모바일 모두에서 핵심 이슈와 신호를 빠르게 읽을 수 있도록 설계했습니다.",
    tags: ["Next.js", "Responsive", "Market", "News"],
    href: "https://j-flowmark.vercel.app/",
    mediaKind: "responsive",
    media: {
      cover: "/projects/covers/flowmark.webp",
      desktop: "/projects/flowmark.jpg",
      mobile: "/projects/flowmark-mobile.png",
    },
  },
  {
    id: "bap",
    number: "12",
    title: "BAP.P",
    category: "MOBILE FIRST",
    summary: "밥 프레지던트 — 식사 선택을 더 재미있게 만드는 모바일 중심 서비스",
    description:
      "매번 반복되는 메뉴 고민을 조금 더 가볍고 재미있게 해결하기 위해 만든 서비스입니다.",
    detail:
      "손에 들고 바로 사용하는 상황을 중심으로 설계한 모바일 퍼스트 제품입니다. 카드와 선택 흐름이 작은 화면에서도 빠르고 자연스럽게 이어지도록 구성했습니다.",
    tags: ["Next.js", "Mobile First", "Interaction", "Utility"],
    href: "https://bap-p.vercel.app/",
    mediaKind: "mobile",
    media: { cover: "/projects/covers/bapp.webp", mobile: "/projects/bap-mobile.jpg" },
  },
  {
    id: "usagi",
    number: "13",
    title: "USAGI",
    category: "MOBILE FIRST",
    summary: "우리 사이의 기류를 해석하는 AI 관계 분석 서비스",
    description:
      "대화 데이터를 바탕으로 커뮤니케이션 패턴과 관계의 흐름을 리포트 형태로 보여주는 AI 기반 서비스입니다.",
    detail:
      "사용자가 실제 대화를 가져오고 결과를 읽는 흐름을 모바일 화면에 맞춰 설계했습니다. 분석 결과를 복잡한 수치보다 친근하고 읽기 쉬운 리포트로 전달하는 데 집중했습니다.",
    tags: ["AI", "Mobile First", "Next.js", "Analysis"],
    href: "https://usagivico.vercel.app/",
    mediaKind: "mobile",
    media: { cover: "/projects/covers/usagi.webp", mobile: "/projects/usagi-mobile.jpg" },
  },
  {
    id: "folder-tree",
    number: "14",
    title: "Folder Tree",
    category: "WEB ONLY",
    summary: "폴더의 구조만 빠르게 복제하는 웹 전용 도구",
    description:
      "기존 폴더 안의 파일은 제외하고 디렉터리 구조만 분석해 새로운 빈 폴더 구조로 만들어주는 서비스입니다.",
    detail:
      "폴더 선택과 구조 확인이 중요한 도구라 넓은 화면의 웹 사용성을 중심으로 설계했습니다. 학교·회사·반복 업무에서 동일한 빈 폴더 트리를 빠르게 다시 만들 수 있습니다.",
    tags: ["Next.js", "TypeScript", "Desktop Web", "Utility"],
    href: "https://foldertree99.vercel.app/",
    mediaKind: "web",
    media: { desktop: "/projects/folder-tree.jpg" },
  },
  {
    id: "file-bowling",
    number: "15",
    title: "File Bowling",
    category: "DESKTOP APP",
    summary: "바탕화면의 파일을 볼링처럼 날리는 Windows 설치형 프로그램",
    description:
      "실제 파일 위치는 건드리지 않고, 데스크톱 위 아이콘을 물리 오브젝트처럼 굴려 잠깐의 재미를 주는 Windows용 인터랙티브 프로그램입니다.",
    detail:
      "웹이 아니라 실제 데스크톱 환경에서 동작하는 설치형 제품입니다. 트레이, 단축키, 멀티모니터, 아이콘 충돌과 복귀 같은 데스크톱 전용 경험을 중심으로 설계했습니다.",
    tags: ["Desktop App", "Windows", "Tauri", "Interaction"],
    download: {
      primary: "/downloads/File-Bowling-0.1.0-x64-setup.exe",
      zip: "/downloads/File-Bowling-0.1.0-x64-setup.zip",
      filename: "File Bowling_0.1.0_x64-setup.exe",
    },
    mediaKind: "desktop-app",
    media: { app: "/projects/file-bowling.png" },
  },
];

// Keep the full project registry for existing shared ?project= links.
const chiikawaVersions = [
  { id: "chiikawa-windows", label: "V1" },
  { id: "chiikawa-assets", label: "치이카와 프롬프트" },
  { id: "chiikawa-mac", label: "(임시) 맥[mac]" },
  { id: "chiikawa-winter-v3", label: "치이카와 최종 Ver." },
];
const miscIds = ["file-bowling", "folder-tree", "bap", "usagi", "flowmark"];
const miscProjects = miscIds.map((id) => projects.find((project) => project.id === id)!);
const homeProjects = projects.filter((project) =>
  !miscIds.includes(project.id) &&
  !chiikawaVersions.some((version) => version.id === project.id && version.id !== "chiikawa-winter-v3")
);

function ReelsViews({ id }: { id: string }) {
  if (!Object.prototype.hasOwnProperty.call(reelsViews, id)) return null;
  const views = reelsViews[id as keyof typeof reelsViews];
  const exact = views === null ? "미입력" : new Intl.NumberFormat("ko-KR").format(views) + "회";
  const display = views === null ? "—" : new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 }).format(views) + " 회";
  return (
    <span className="reels-views" id={`reels-views-${id}`} title={`릴스 조회수 ${exact}`} aria-label={`릴스 조회수 ${exact}`}>
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <path d="M3 9h18M8 3l4 6m3-6 4 6m-8 3 5 3-5 3z" />
      </svg>
      <span className="reels-label">릴스<span className="reels-label-long"> 조회수</span></span>
      <strong>{display}</strong>
    </span>
  );
}

const instagramHandle = "@hey.hyeonnn";
const instagramUrl = "https://www.instagram.com/hey.hyeonnn?utm_source=ig_web_button_share_sheet&evlk=ZDNlZDc0MzIxNw==";

function ArrowUpRight() {
  return <span aria-hidden="true">↗</span>;
}

function ProjectMedia({ project, modal = false }: { project: Project; modal?: boolean }) {
  const isInfinityCastle = project.id === "infinity-castle";
  if (project.media.cover && (!modal || project.id === "usagi-volume" || project.id === "kurimanju-beer" || isInfinityCastle)) {
    return (
      <div className="project-media">
        <img
          src={project.media.cover}
          alt={`${project.title} 썸네일`}
          width={1280}
          height={isInfinityCastle ? 720 : 800}
          loading={isInfinityCastle ? "eager" : "lazy"}
          decoding="async"
        />
      </div>
    );
  }

  const desktop = project.media.desktop;
  const mobile = project.media.mobile;
  const app = project.media.app;
  const cls = `project-media media-${project.mediaKind} media-project-${project.id}${modal ? " is-modal" : ""}`;

  if (project.id === "kurimanju-beer") {
    return (
      <div className={cls}>
        <img src={desktop} alt="포장마차 카운터 앞 쿠리만쥬와 옆에 놓인 생맥주 탭" loading="lazy" decoding="async" />
      </div>
    );
  }

  if (project.id === "hyeonbit-rug") {
    return <div className={cls}><img className="rug-card-art" src={app} alt="현빗러그 · 귀멸의 칼날" loading="lazy" decoding="async" /><span className="media-label">WINDOWS · 무설치</span></div>;
  }

  if (project.mediaKind === "mobile") {
    return (
      <div className={cls}>
        <div className="phone-frame">
          <span className="phone-notch" aria-hidden="true" />
          {mobile && <img src={mobile} alt={`${project.title} 모바일 화면`} loading="lazy" decoding="async" />}
        </div>
        <span className="media-label">MOBILE EXPERIENCE</span>
      </div>
    );
  }

  if (project.mediaKind === "responsive") {
    return (
      <div className={cls}>
        <div className="browser-frame responsive-browser">
          <div className="browser-chrome" aria-hidden="true"><i /><i /><i /></div>
          {desktop && <img src={desktop} alt={`${project.title} 웹 화면`} loading="lazy" decoding="async" />}
        </div>
        <div className="phone-frame responsive-phone">
          <span className="phone-notch" aria-hidden="true" />
          {mobile && <img src={mobile} alt={`${project.title} 모바일 화면`} loading="lazy" decoding="async" />}
        </div>
        <span className="media-label">WEB + MOBILE</span>
      </div>
    );
  }

  if (project.mediaKind === "desktop-app") {
    return (
      <div className={cls}>
        <div className="desktop-app-frame">
          <div className="desktop-app-bar">
            <span>{!modal && project.id === "chiikawa-winter-v3" ? "치이카와" : project.title}</span>
            <span aria-hidden="true">— □ ×</span>
          </div>
          {app && <img src={app} alt={`${project.title} 데스크톱 프로그램 화면`} loading="lazy" decoding="async" />}
        </div>
        <span className="media-label">WINDOWS DESKTOP APP</span>
      </div>
    );
  }

  return (
    <div className={cls}>
      <div className="browser-frame">
        <div className="browser-chrome" aria-hidden="true"><i /><i /><i /></div>
        {desktop && <img src={desktop} alt={`${project.title} 웹 화면`} loading="lazy" decoding="async" />}
      </div>
      <span className="media-label">DESKTOP WEB</span>
    </div>
  );
}

function ProjectActions({ project, onSelect }: { project: Project; onSelect: (project: Project) => void }) {
  return (
    <div className="play-actions">
      {project.notionUrl ? (
        <a href={project.notionUrl} target="_blank" rel="noreferrer">설명·다운로드 <ArrowUpRight /></a>
      ) : project.downloads?.length ? (
        <a href={project.downloads[0].href} download={project.downloads[0].filename}>
          {(project.id === "usagi-volume" || project.id === "infinity-castle") ? project.downloads[0].label : "앱 ZIP 다운로드"} ↓
        </a>
      ) : project.href ? (
        <a href={project.href} target="_blank" rel="noreferrer">{project.id === "kurimanju-beer" ? "게임 하기" : "웹에서 열기"} <ArrowUpRight /></a>
      ) : project.download ? (
        <a href={project.download.primary} download={project.download.filename}>다운로드 ↓</a>
      ) : (
        <span className="coming-soon">Windows app</span>
      )}
      <button type="button" onClick={() => onSelect(project)}>상세 보기</button>
    </div>
  );
}

function MiscCard({ onSelect }: { onSelect: (project: Project) => void }) {
  const [slide, setSlide] = useState({ index: 0, direction: 1 });
  const project = miscProjects[slide.index];
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const move = (direction: number) => setSlide((prev) => ({
    index: (prev.index + direction + miscProjects.length) % miscProjects.length,
    direction,
  }));
  return (
    <article className="play-card play-card-misc" id="project-misc" data-weather-surface="frame" aria-label="잡동사니 프로젝트">
      <div className="misc-heading">
        <h2>잡동사니</h2>
        <div className="misc-controls" aria-label="프로젝트 슬라이드 조작">
          <button type="button" onClick={() => move(-1)} aria-label="이전 프로젝트">‹</button>
          <span className="misc-position" aria-live="polite">{slide.index + 1} / {miscProjects.length}</span>
          <button type="button" onClick={() => move(1)} aria-label="다음 프로젝트">›</button>
        </div>
      </div>
      <div className="misc-content" data-direction={slide.direction}>
        <div className="misc-visual-wrap"
          onTouchStart={(event) => { suppressClick.current = false; touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
          onTouchEnd={(event) => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start) return;
            const dx = event.changedTouches[0].clientX - start.x;
            const dy = event.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { suppressClick.current = true; move(dx < 0 ? 1 : -1); }
          }}
          onTouchCancel={() => { touchStart.current = null; }}>
          <button key={project.id} className="project-visual misc-slide" type="button" onClick={() => {
            if (!suppressClick.current) onSelect(project);
            suppressClick.current = false;
          }} aria-label={project.title + " 상세 보기"}>
            <ProjectMedia project={project} />
          </button>
        </div>
        <div className="play-card-copy misc-slide" key={project.id} aria-live="polite">
          <h3>{project.title}</h3>
          <p>{project.summary}</p>
          <ProjectActions project={project} onSelect={onSelect} />
        </div>
      </div>
    </article>
  );
}

export default function Home() {
  const [selected, setSelected] = useState<Project | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [weather, setWeather] = useState<WeatherState>({ mode: "falling", revision: 0, hasCover: true });
  const seasonTransition = useRef<{ target: Season; view: ViewTransition } | null>(null);

  useEffect(() => {
    setSeason(currentSeason());
  }, []);

  useEffect(() => {
    if (season) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", seasonDetails[season].background);
  }, [season]);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Open old deep links on load. Keep all query parameters besides project intact.
  useEffect(() => {
    const syncRoute = () => {
      const projectId = new URL(window.location.href).searchParams.get("project");
      setSelected(projects.find((project) => project.id === projectId) ?? null);
    };
    syncRoute();
    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, []);

  const selectProject = useCallback((project: Project | null) => {
    const url = new URL(window.location.href);
    if (project) url.searchParams.set("project", project.id);
    else url.searchParams.delete("project");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    setSelected(project);
  }, []);

  useEffect(() => {
    if (!selected) return;
    const previousOverflow = document.body.style.overflow;
    previouslyFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") selectProject(null);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previouslyFocusedRef.current?.focus();
    };
  }, [selected, selectProject]);

  function selectSeason(value: Season) {
    const pending = seasonTransition.current;
    if (value === (pending?.target ?? season)) return;

    pending?.view.skipTransition();
    seasonTransition.current = null;
    const root = document.documentElement;
    if (value === season) {
      root.classList.remove("season-transition");
      return;
    }

    const applySeason = () => {
      setSeason(value);
      setWeather({ mode: "falling", revision: 0, hasCover: true });
    };

    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.remove("season-transition");
      applySeason();
      return;
    }

    root.classList.add("season-transition");
    const view = document.startViewTransition(() => {
      if (seasonTransition.current?.view === view) flushSync(applySeason);
    });
    seasonTransition.current = { target: value, view };

    function finishTransition() {
      if (seasonTransition.current?.view !== view) return;
      seasonTransition.current = null;
      root.classList.remove("season-transition");
    }
    // Skipping to a newer selection can reject ready while still reaching the final view.
    void view.ready.catch(() => {});
    void view.finished.then(finishTransition, finishTransition);
  }

  function toggleWeather() {
    setWeather((current) => ({
      ...current,
      mode: current.mode === "falling" ? "paused" : "falling",
      hasCover: true,
    }));
  }

  function clearWeather() {
    setWeather((current) => ({
      ...current,
      revision: current.revision + 1,
      hasCover: current.mode === "falling",
    }));
  }

  return (
    <main className="play-site" data-season={season ?? "auto"} data-weather={weather.mode}>
      {season && (
        <WeatherLayer key={season} season={season} revision={weather.revision} running={weather.mode === "falling"} suspended={Boolean(selected)} />
      )}
      <header className="play-header play-shell" id="top">
        <a className="play-brand" href="#top">hyeon-bit</a>
        <nav aria-label="주요 메뉴">
          <a className="play-nav-current" href="#projects">앱</a>
          <a href="#contact">문의</a>
          <a href={instagramUrl} target="_blank" rel="noreferrer">{instagramHandle}</a>
        </nav>
      </header>

      <section className="play-intro play-shell" aria-labelledby="play-title">
        <SeasonWindow season={season} weather={weather} onSeason={selectSeason} onToggle={toggleWeather} onClear={clearWeather} />
        <a className="play-intro-handle" data-weather-surface="text" href={instagramUrl} target="_blank" rel="noreferrer">{instagramHandle}</a>
        <h1 id="play-title" data-weather-surface="text">안녕하세요, 헤이현입니다.</h1>
        <p data-weather-surface="text">해보고싶은 아이디어로 개발합니다!</p>
      </section>

      <section className="play-projects play-shell" id="projects" aria-label="만든 앱">
        <div className="play-grid">
          {homeProjects.map((project, index) => (
              <article className={`play-card play-card-${project.id}${index === 0 ? " play-card-featured" : ""}`} id={`project-${project.id}`} data-weather-surface="frame" key={project.id}>
                {index === 0 && (
                  <div className="play-window-tab" data-weather-surface="frame" aria-hidden="true"><i /><i /><i /></div>
                )}
                <button className="project-visual" type="button" onClick={() => selectProject(project)} aria-label={project.id === "chiikawa-winter-v3" ? "치이카와 최종 버전 상세 보기" : `${project.title} 상세 보기`}
                  aria-describedby={Object.prototype.hasOwnProperty.call(reelsViews, project.id) ? `reels-views-${project.id}` : undefined}>
                  <ProjectMedia project={project} />
                  <ReelsViews id={project.id} />
                </button>
                <div className="play-card-copy">
                  {project.id === "chiikawa-winter-v3" ? (
                    <>
                      <h2>치이카와</h2>
                      <p>바탕화면에서 만나는 치이카와 친구들</p>
                      <div className="chiikawa-version-links" aria-label="치이카와 버전 선택">
                        {chiikawaVersions.map((version) => (
                          <a key={version.id} className={version.id === project.id ? "version-final" : ""} href={`?project=${version.id}`}
                            onClick={(event) => {
                              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                              event.preventDefault();
                              selectProject(projects.find((item) => item.id === version.id)!);
                            }}>
                            {version.label}
                          </a>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <h2>{project.title}</h2>
                      <p>{project.summary}</p>
                      <ProjectActions project={project} onSelect={selectProject} />
                    </>
                  )}
                </div>
              </article>
          ))}
          <MiscCard onSelect={selectProject} />
        </div>
      </section>

      <section className="play-contact play-shell" id="contact" aria-labelledby="contact-title">
        <h2 id="contact-title">Contact</h2>
        <a className="play-contact-primary" href={instagramUrl} target="_blank" rel="noreferrer">
          Instagram {instagramHandle} <ArrowUpRight />
        </a>
        <p>문의 혹은 제안은 인스타그램 DM으로 편하게 보내 주세요.</p>
        <a className="play-contact-email" href="mailto:heyhyeon1271@gmail.com">heyhyeon1271@gmail.com</a>
      </section>

      <footer className="play-footer">
        <div className="play-shell play-footer-inner">
          <div>
            <a className="play-footer-brand" href="#top">hyeon-bit</a>
            <small>© 2026 <a href={instagramUrl} target="_blank" rel="noreferrer">{instagramHandle}</a></small>
          </div>
          <a href="#top">맨 위로 ↑</a>
        </div>
      </footer>

      {selected && (
        <div className="modal-backdrop" role="presentation" onClick={() => selectProject(null)}>
          <section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-topbar">
              <div><span>{selected.number}</span><span className="category-pill active">{selected.category}</span></div>
              <button ref={closeButtonRef} type="button" onClick={() => selectProject(null)} aria-label="모달 닫기">✕</button>
            </div>
            <div className={`modal-image-wrap modal-media-${selected.mediaKind} modal-project-${selected.id}`}><ProjectMedia project={selected} modal /></div>
            <div className="modal-content">
              <div className="modal-title-block"><h2 id="modal-title">{selected.title}</h2><p>{selected.summary}</p></div>
              <div className="modal-description">
                <p>{selected.description}</p><p>{selected.detail}</p>
                <div className="tag-row">{selected.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
                {selected.downloads ? (
                  <div className="modal-download-actions">
                    {selected.notionUrl && (
                      <a className="modal-cta" href={selected.notionUrl} target="_blank" rel="noreferrer">Notion에서 설치·제작 설명 보기 <ArrowUpRight /></a>
                    )}
                    {selected.downloads.map((item) => (
                      <a className="modal-download-secondary" key={item.href} href={item.href} download={item.filename}>{item.label} ↓</a>
                    ))}
                  </div>
                ) : selected.href ? (
                  <a className="modal-cta" href={selected.href} target="_blank" rel="noreferrer">{selected.id === "kurimanju-beer" ? "게임 하기" : "서비스 실행하기"} <ArrowUpRight /></a>
                ) : selected.download ? (
                  <div className="modal-download-actions">
                    <a className="modal-cta" href={selected.download.primary} download={selected.download.filename}>Windows 설치파일 다운로드 ↓</a>
                    {selected.download.zip && (
                      <a className="modal-download-secondary" href={selected.download.zip} download>ZIP으로 받기</a>
                    )}
                  </div>
                ) : (
                  <div className="modal-cta disabled">WINDOWS INSTALLER</div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
