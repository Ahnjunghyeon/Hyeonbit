"use client";

import { useState } from "react";

export type SnowState = {
  mode: "ready" | "falling" | "paused";
  revision: number;
  hasCover: boolean;
};

type SnowWindowProps = {
  snow: SnowState;
  onToggle: () => void;
  onClear: () => void;
};

export function SnowWindow({ snow, onToggle, onClear }: SnowWindowProps) {
  const [closed, setClosed] = useState(false);
  const hasStarted = snow.mode !== "ready";

  return (
    <div className="intro-snow" role="group" aria-label="WhiteChrismas 웹 체험">
      <div className="intro-snow-scene">
        <div
          className="intro-snow-window"
          id="snow-preview-window"
          data-snow-surface="frame"
          data-closed={closed}
          aria-hidden="true"
        >❄</div>
        {hasStarted && (
          <button
            className="intro-snow-close"
            type="button"
            aria-label={closed ? "체험 창 다시 열기" : "체험 창 닫기"}
            onClick={() => setClosed((value) => !value)}
          >
            <span aria-hidden="true">{closed ? "+" : "×"}</span>
          </button>
        )}
      </div>
      <div className="intro-snow-controls">
        <button className="intro-snow-action intro-snow-primary" type="button" onClick={onToggle}>
          {snow.mode === "falling" ? "눈 멈추기" : snow.mode === "paused" ? "다시 눈 내리기" : "전체에 눈 내리기"}
        </button>
        {hasStarted && (
          <button className="intro-snow-action" type="button" onClick={onClear} disabled={!snow.hasCover}>
            눈 치우기
          </button>
        )}
      </div>
      <div className="intro-snow-result">
        {snow.hasCover && <span className="intro-snow-hint">마우스로 쌓인 눈을 쓸어 보세요.</span>}
        {hasStarted && <a href="#project-whitechrismas">내 바탕화면에도 눈 내리기 ↓</a>}
      </div>
    </div>
  );
}
