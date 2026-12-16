# Heyhyeon Poster V10

Next.js 프로젝트입니다. Node.js 22 환경에서 다음 명령으로 실행할 수 있습니다.

```bash
npm ci
npm run dev
```

기본 접속 주소는 http://localhost:3000 입니다. `npm run build`로 배포용 빌드를 만들 수 있습니다. `npm run demo`는 이미지가 내장된 단일 HTML을 내보냅니다.

| 수정할 내용 | 파일 |
| --- | --- |
| PC·모바일 투명 카드 이미지 | `public/media/design.webp`, `app.webp`, `vibe-coding.webp` |
| 계절별 페이지 배경과 UI 색상 | `src/style.css`의 `--page`, `--page-ink`, `--page-accent` |
| 메인 글자색과 카드 배치 | `src/style.css`의 `--poster-ink`, `.design-card`, `.app-card` |
| 확대 위치와 스크롤 속도 | `src/app.js`의 `draw`, `src/style.css`의 `.sequence` |
| 프로젝트 정보와 링크 | `src/projects.json` |
| 제목, 메뉴, 인스타그램 주소 | `src/template.html` |
| 사계절 낙하 및 쌓임 효과 | `src/weather/` |

개발 서버 시작과 빌드 시 `public/preview.html`을 자동으로 생성합니다. 소스를 수정한 뒤 변경 사항을 확인하려면 개발 서버를 다시 시작하세요. 카드 위치와 크기는 CSS에서 조절합니다.

배포용 다운로드 파일은 `public/downloads/`에 있습니다. 치이카와 Mac ZIP은 원본 주소를 데이터에 유지하고 파일을 확보할 때까지 준비 중으로 표시합니다.
