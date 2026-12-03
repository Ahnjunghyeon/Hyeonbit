"use client";

import { useState, type CSSProperties } from "react";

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

const flakes = Array.from({ length: 48 }, (_, index) => ({
  "--flake-x": `${(index * 37 + 7) % 100}%`,
  "--flake-size": `${2 + (index * 7) % 6}px`,
  "--flake-delay": `-${(index * 0.61) % 14}s`,
  "--flake-duration": `${8 + (index * 11) % 8}s`,
  "--flake-drift": `${(index % 2 ? 1 : -1) * (13 + (index * 7) % 31)}px`,
  opacity: 0.45 + (index % 4) * 0.13,
}) as CSSProperties);

export function Snowfall() {
  return (
    <div className="play-snowfall" aria-hidden="true">
      {flakes.map((style, index) => <span key={index} style={style} />)}
    </div>
  );
}

export function SnowWindow({ snow, onToggle, onClear }: SnowWindowProps) {
  const [preview, setPreview] = useState<{ closed: boolean; droppedAt: number | null }>({
    closed: false,
    droppedAt: null,
  });
  const hasStarted = snow.mode !== "ready";
  const showDrop = preview.closed && preview.droppedAt === snow.revision;

  function toggleWindow() {
    setPreview({
      closed: !preview.closed,
      droppedAt: !preview.closed && snow.hasCover ? snow.revision : null,
    });
  }

  return (
    <div className="intro-snow" role="group" aria-label="WhiteChrismas 웹 체험">
      <div className="intro-snow-scene">
        <div className="intro-snow-window" data-closed={preview.closed} aria-hidden="true">❄</div>
        {!preview.closed && snow.hasCover && (
          <span key={snow.revision} className="play-snow-cap intro-snow-drift" aria-hidden="true" />
        )}
        {showDrop && <span className="play-snow-cap intro-snow-drift intro-snow-drop" aria-hidden="true" />}
        {hasStarted && (
          <button
            className="intro-snow-close"
            type="button"
            aria-label={preview.closed ? "체험 창 다시 열기" : "체험 창 닫기"}
            onClick={toggleWindow}
          >
            <span aria-hidden="true">{preview.closed ? "+" : "×"}</span>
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
        {hasStarted && <a href="#project-whitechrismas">내 바탕화면에도 눈 내리기 ↓</a>}
      </div>
    </div>
  );
}
