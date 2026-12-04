"use client";

import { useState } from "react";
import { seasonDetails, seasonNames, type Season } from "./seasons";

const seasons = Object.keys(seasonNames) as Season[];

export type WeatherState = {
  mode: "falling" | "paused";
  revision: number;
  hasCover: boolean;
};

type SeasonWindowProps = {
  weather: WeatherState;
  season: Season | null;
  onSeason: (season: Season) => void;
  onToggle: () => void;
  onClear: () => void;
};

export function SeasonWindow({ weather, season, onSeason, onToggle, onClear }: SeasonWindowProps) {
  const [closed, setClosed] = useState(false);
  const details = seasonDetails[season ?? "winter"];

  return (
    <div className="intro-snow" role="group" aria-label="계절 체험">
      <div className="intro-snow-scene">
        <div
          className="intro-snow-window"
          id="weather-preview-window"
          data-closed={closed}
          aria-hidden="true"
        />
        {season && (
          <button
            className="intro-snow-close"
            type="button"
            aria-label={closed ? "체험 창 다시 열기" : "체험 창 닫기"}
            aria-controls="weather-preview-window"
            aria-expanded={!closed}
            onClick={() => setClosed((value) => !value)}
          >
            <span aria-hidden="true">{closed ? "+" : "×"}</span>
          </button>
        )}
      </div>
      <div className="season-picker" role="group" aria-label="계절 선택">
        {season && (
          <span
            className="season-picker-indicator"
            style={{ transform: `translateX(calc(${seasons.indexOf(season)} * (100% + var(--season-picker-gap))))` }}
            aria-hidden="true"
          />
        )}
        {seasons.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={season === value}
            onClick={() => {
              setClosed(false);
              onSeason(value);
            }}
          >
            {seasonNames[value]}
          </button>
        ))}
      </div>
      <div className="intro-snow-controls">
        <button className="intro-snow-action intro-snow-primary" type="button" onClick={onToggle}>
          {weather.mode === "falling" ? details.stop : details.start}
        </button>
        {season && (
          <button className="intro-snow-action" type="button" onClick={onClear} disabled={!weather.hasCover}>
            {details.clear}
          </button>
        )}
      </div>
      <div className="intro-snow-result">
        {season && weather.hasCover && <span className="intro-snow-hint">{details.hint}</span>}
        {season === "winter" && <a href="#project-whitechrismas">내 바탕화면에도 눈 내리기 ↓</a>}
      </div>
    </div>
  );
}
