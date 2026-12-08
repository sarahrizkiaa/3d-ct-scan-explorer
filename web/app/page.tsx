'use client';

import { useEffect } from 'react';
import { useCTStore } from './store/useCTStore';
import Viewer3D from './components/Viewer3D';
import SliceViewer from './components/SliceViewer';

export default function Home() {
  const { meta, setMeta, selectedOrgan, setSelectedOrgan, visibleOrgans, toggleOrganVisibility, setCrosshair } = useCTStore();

  useEffect(() => {
    fetch('/data/meta.json')
      .then((res) => res.json())
      .then((data) => setMeta(data));
  }, [setMeta]);

  if (!meta) {
    return (
      <div className="min-h-screen bg-[#1A0D14] flex items-center justify-center text-[#FCE4EC]">
        Loading CT Scan Metadata...
      </div>
    );
  }

  const organs = Object.keys(meta.centroids);

  return (
    <div className="min-h-screen bg-[#1A0D14] text-[#FCE4EC] flex flex-col font-sans p-4">
      <header className="mb-4 border-b border-[#3A1C2B] pb-2 flex justify-between items-center">
        <h1 className="text-xl font-bold tracking-wide text-[#E8447A]">3D CT Scan Explorer</h1>
        <span className="text-xs text-[#C9A9B4]">Subject ID: {meta.subject_id}</span>
      </header>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Sidebar Organ List */}
        <div className="bg-[#2A1520] p-4 rounded-lg border border-[#3A1C2B] flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-[#C9A9B4] mb-2">Abdominal Organs</h2>
          {organs.map((org) => {
            const isSelected = selectedOrgan === org;
            return (
              <button
                key={org}
                onClick={() => {
                  setSelectedOrgan(org);
                  const [i, j, k] = meta.centroids[org];
                  setCrosshair({ i: Math.round(i), j: Math.round(j), k: Math.round(k) });
                }}
                className={`flex items-center justify-between p-2 rounded text-sm transition-all ${
                  isSelected ? 'bg-[#E8447A] text-white font-medium' : 'hover:bg-[#3A1C2B] text-[#FCE4EC]'
                }`}
              >
                <span className="capitalize">{org.replace('_', ' ')}</span>
                <input
                  type="checkbox"
                  checked={visibleOrgans[org]}
                  onChange={(e) => {
                    e.stopPropagation();
                    toggleOrganVisibility(org);
                  }}
                  className="accent-[#E8447A]"
                />
              </button>
            );
          })}
        </div>

        {/* 2x2 Grid Viewers */}
        <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4 h-[75vh]">
          <Viewer3D />
          <SliceViewer type="axial" title="Axial View" subtitle="Viewed from feet" />
          <SliceViewer type="coronal" title="Coronal View" subtitle="Facing patient" />
          <SliceViewer type="sagittal" title="Sagittal View" subtitle="Viewed from left" />
        </div>
      </div>

      <footer className="mt-4 pt-2 border-t border-[#3A1C2B] text-center text-xs text-[#C9A9B4]">
        For learning only, not for diagnosis | CT Data: TotalSegmentator (CC BY 4.0)
      </footer>
    </div>
  );
}