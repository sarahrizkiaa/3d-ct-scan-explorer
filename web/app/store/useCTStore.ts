import { create } from 'zustand';

interface CTState {
  crosshair: { i: number; j: number; k: number };
  selectedOrgan: string | null;
  visibleOrgans: Record<string, boolean>;
  meta: any;
  setMeta: (meta: any) => void;
  setCrosshair: (coords: { i: number; j: number; k: number }) => void;
  setSelectedOrgan: (organ: string | null) => void;
  toggleOrganVisibility: (organ: string) => void;
}

export const useCTStore = create<CTState>((set) => ({
  crosshair: { i: 0, j: 0, k: 0 },
  selectedOrgan: null,
  visibleOrgans: {
    liver: true,
    spleen: true,
    stomach: true,
    kidney_right: true,
    kidney_left: true,
    aorta: true,
    inferior_vena_cava: true,
    spine: true,
  },
  meta: null,
  setMeta: (meta) => set({ meta, crosshair: { i: Math.floor(meta.shape[0]/2), j: Math.floor(meta.shape[1]/2), k: Math.floor(meta.shape[2]/2) } }),
  setCrosshair: (coords) => set({ crosshair: coords }),
  setSelectedOrgan: (organ) => set({ selectedOrgan: organ }),
  toggleOrganVisibility: (organ) =>
    set((state) => ({
      visibleOrgans: { ...state.visibleOrgans, [organ]: !state.visibleOrgans[organ] },
    })),
}));