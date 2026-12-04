export const seasonNames = { spring: "봄", summer: "여름", autumn: "가을", winter: "겨울" } as const;
export type Season = keyof typeof seasonNames;

export const seasonsByMonth: readonly Season[] = [
  "winter", "winter", "spring", "spring", "spring", "summer",
  "summer", "summer", "autumn", "autumn", "autumn", "winter",
];

export function currentSeason(date = new Date()): Season {
  const month = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric" }).format(date));
  return seasonsByMonth[month - 1];
}

export const seasonDetails = {
  spring: { icon: "❀", stop: "벚꽃 멈추기", start: "벚꽃 날리기", clear: "벚꽃 치우기", hint: "마우스로 쌓인 꽃잎을 날려 보세요.", background: "#faf3e9" },
  summer: { icon: "☀", stop: "비 멈추기", start: "다시 비 내리기", clear: "빗물 흘려보내기", hint: "마우스로 고인 빗물을 쓸어 아래로 흘려보세요.", background: "#f2f9fd" },
  autumn: { icon: "🍁", stop: "낙엽 멈추기", start: "낙엽 날리기", clear: "낙엽 쓸기", hint: "마우스로 쌓인 낙엽을 쓸어 보세요.", background: "#f7f2f3" },
  winter: { icon: "❄", stop: "눈 멈추기", start: "다시 눈 내리기", clear: "눈 치우기", hint: "마우스로 쌓인 눈을 쓸어 보세요.", background: "#191d20" },
};
