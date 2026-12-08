'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useCTStore } from '../store/useCTStore';

interface Props {
  type: 'axial' | 'coronal' | 'sagittal';
  title: string;
  subtitle: string;
}

export default function SliceViewer({ type, title, subtitle }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { meta, crosshair, setCrosshair } = useCTStore();
  const [ctData, setCtData] = useState<Uint8Array | null>(null);

  useEffect(() => {
    fetch('/data/ct.bin')
      .then((res) => res.arrayBuffer())
      .then((buf) => setCtData(new Uint8Array(buf)));
  }, []);

  // Hitung batas maksimum slice
  const maxSlice = meta ? (type === 'axial' ? meta.shape[2] - 1 : type === 'coronal' ? meta.shape[1] - 1 : meta.shape[0] - 1) : 0;
  const currentSlice = meta ? (type === 'axial' ? crosshair.k : type === 'coronal' ? crosshair.j : crosshair.i) : 0;

  useEffect(() => {
    if (!ctData || !meta || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const [ni, nj, nk] = meta.shape;
    let width = 0, height = 0;

    if (type === 'axial') { width = ni; height = nj; }
    else if (type === 'coronal') { width = ni; height = nk; }
    else if (type === 'sagittal') { width = nj; height = nk; }

    canvas.width = width;
    canvas.height = height;

    const imgData = ctx.createImageData(width, height);
    const { i: ci, j: cj, k: ck } = crosshair;

    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        let i = 0, j = 0, k = 0;

        if (type === 'axial') {
          i = ni - 1 - col;
          j = nj - 1 - row;
          k = ck;
        } else if (type === 'coronal') {
          i = ni - 1 - col;
          j = cj;
          k = nk - 1 - row;
        } else if (type === 'sagittal') {
          i = ci;
          j = nj - 1 - col;
          k = nk - 1 - row;
        }

        i = Math.max(0, Math.min(ni - 1, i));
        j = Math.max(0, Math.min(nj - 1, j));
        k = Math.max(0, Math.min(nk - 1, k));

        const idx = i * nj * nk + j * nk + k;
        const val = ctData[idx] || 0;

        const pixelIdx = (row * width + col) * 4;
        imgData.data[pixelIdx] = val;
        imgData.data[pixelIdx + 1] = val;
        imgData.data[pixelIdx + 2] = val;
        imgData.data[pixelIdx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // Crosshair Lines
    ctx.strokeStyle = '#E8447A';
    ctx.lineWidth = 1;

    let cx = 0, cy = 0;
    if (type === 'axial') { cx = ni - 1 - ci; cy = nj - 1 - cj; }
    else if (type === 'coronal') { cx = ni - 1 - ci; cy = nk - 1 - ck; }
    else if (type === 'sagittal') { cx = nj - 1 - cj; cy = nk - 1 - ck; }

    ctx.beginPath();
    ctx.moveTo(cx, 0); ctx.lineTo(cx, height);
    ctx.moveTo(0, cy); ctx.lineTo(width, cy);
    ctx.stroke();

  }, [ctData, meta, crosshair, type]);

  // Klik langsung di canvas untuk memindahkan crosshair
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!meta || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) * (canvasRef.current.width / rect.width));
    const row = Math.floor((e.clientY - rect.top) * (canvasRef.current.height / rect.height));

    const [ni, nj, nk] = meta.shape;
    let { i, j, k } = crosshair;

    if (type === 'axial') { i = ni - 1 - col; j = nj - 1 - row; }
    else if (type === 'coronal') { i = ni - 1 - col; k = nk - 1 - row; }
    else if (type === 'sagittal') { j = nj - 1 - col; k = nk - 1 - row; }

    setCrosshair({ i, j, k });
  };

  // Mengubah irisan via slider
  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (type === 'axial') setCrosshair({ ...crosshair, k: val });
    else if (type === 'coronal') setCrosshair({ ...crosshair, j: val });
    else if (type === 'sagittal') setCrosshair({ ...crosshair, i: val });
  };

  // Scroll wheel untuk maju/mundur irisan
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -1 : 1;
    if (type === 'axial') {
      const nextK = Math.max(0, Math.min(maxSlice, crosshair.k + delta));
      setCrosshair({ ...crosshair, k: nextK });
    } else if (type === 'coronal') {
      const nextJ = Math.max(0, Math.min(maxSlice, crosshair.j + delta));
      setCrosshair({ ...crosshair, j: nextJ });
    } else if (type === 'sagittal') {
      const nextI = Math.max(0, Math.min(maxSlice, crosshair.i + delta));
      setCrosshair({ ...crosshair, i: nextI });
    }
  };

  return (
    <div className="relative w-full h-full bg-[#2A1520] rounded-lg p-3 flex flex-col border border-[#3A1C2B]">
      <div className="flex justify-between items-center text-xs text-[#C9A9B4] mb-1">
        <span className="font-bold text-[#FCE4EC]">{title}</span>
        <span>{subtitle}</span>
      </div>
      <div 
        className="relative flex-1 flex items-center justify-center overflow-hidden my-1"
        onWheel={handleWheel}
      >
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="max-w-full max-h-full object-contain cursor-crosshair border border-[#3A1C2B] rounded"
        />
      </div>

      {/* Slider Kontrol Maju Mundur Slice */}
      <div className="mt-1 flex items-center gap-2 text-xs text-[#C9A9B4]">
        <span className="w-12 text-right font-mono">
          {currentSlice}/{maxSlice}
        </span>
        <input
          type="range"
          min={0}
          max={maxSlice}
          value={currentSlice}
          onChange={handleSliderChange}
          className="w-full accent-[#E8447A] h-1.5 bg-[#3A1C2B] rounded-lg cursor-pointer"
        />
      </div>
    </div>
  );
}