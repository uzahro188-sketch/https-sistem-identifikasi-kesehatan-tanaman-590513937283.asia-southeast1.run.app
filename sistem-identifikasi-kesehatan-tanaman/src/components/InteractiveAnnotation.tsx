import React, { useState } from "react";
import { Annotation } from "../types";

interface InteractiveAnnotationProps {
  imageUrl: string;
  annotations: Annotation[];
  status: "SEHAT" | "SAKIT";
}

export default function InteractiveAnnotation({
  imageUrl,
  annotations,
  status,
}: InteractiveAnnotationProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-inner group/container" id="interactive-annotator">
      {/* Background Grid Accent */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:24px_24px] opacity-25"></div>

      <div className="relative mx-auto flex items-center justify-center max-h-[480px]">
        {/* Main Plant Leaf Image */}
        <img
          src={imageUrl}
          alt="Visual Analisis Tanaman"
          className="object-contain max-w-full max-h-[480px] select-none rounded-lg"
          referrerPolicy="no-referrer"
        />

        {/* Bounding Box Overlays mapped via CSS percentage */}
        <div className="absolute inset-0 pointer-events-none">
          {annotations.map((ann, idx) => {
            const [ymin, xmin, ymax, xmax] = ann.box_2d;
            
            // Convert [0, 1000] scale to percentage [0, 100]
            const top = ymin / 10;
            const left = xmin / 10;
            const width = (xmax - xmin) / 10;
            const height = (ymax - ymin) / 10;

            const isHovered = hoveredIndex === idx;
            const colorClass = status === "SAKIT" 
              ? "border-rose-500 bg-rose-500/10 text-rose-700"
              : "border-emerald-500 bg-emerald-500/10 text-emerald-700";

            return (
              <div
                key={idx}
                className={`absolute border-2 border-dashed rounded transition-all duration-300 pointer-events-auto cursor-help ${colorClass} ${
                  isHovered ? "border-solid scale-[1.01] ring-4 ring-offset-1 ring-rose-300 z-10" : ""
                }`}
                style={{
                  top: `${top}%`,
                  left: `${left}%`,
                  width: `${width}%`,
                  height: `${height}%`,
                }}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                id={`annotation-box-${idx}`}
              >
                {/* Micro badge always visible on hover or permanently in small text */}
                <div 
                  className={`absolute -top-6 left-0 px-2 py-0.5 text-[10px] font-mono font-semibold rounded shadow-md select-none transition-all duration-300 ${
                    status === "SAKIT" ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"
                  } ${isHovered ? "scale-105" : "opacity-80"}`}
                >
                  {ann.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Info Legend Overlay */}
      {annotations.length > 0 && (
        <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-sm border border-slate-200/80 px-3 py-2 rounded-lg flex flex-wrap gap-2 items-center justify-between shadow-sm text-xs text-slate-600 select-none">
          <div className="flex items-center gap-1.5">
            <span className="flex h-2.5 w-2.5 relative">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${status === "SAKIT" ? "bg-rose-400" : "bg-emerald-400"}`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${status === "SAKIT" ? "bg-rose-500" : "bg-emerald-500"}`}></span>
            </span>
            <span className="font-medium">Area Anomali & Ciri Visual Terdeteksi:</span>
          </div>
          <div className="flex gap-3">
            {annotations.map((ann, idx) => (
              <button
                key={idx}
                className={`px-2 py-0.5 rounded border text-[10px] font-medium transition-all ${
                  hoveredIndex === idx
                    ? "bg-slate-100 border-slate-400 text-slate-800"
                    : "bg-white border-slate-200 text-slate-600"
                }`}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {ann.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
