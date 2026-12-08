# 3d-ct-scan-explorer
Interactive web-based 3D abdominal organ visualizer and synchronized multi-planar (Axial, Coronal, Sagittal) CT scan viewer built with Python, Next.js, and React Three Fiber.

# 3D CT Scan & Abdominal Organ Explorer

An interactive, web-based medical imaging visualization tool that converts 3D abdominal CT volumes into segmented 3D organ meshes paired with synchronized multi-planar reconstruction (MPR) 2D slice viewers (**Axial, Coronal, and Sagittal**).

> **Disclaimer:** This project is built purely for educational and biomedical engineering learning purposes. It is **not** intended for clinical diagnosis or medical decision-making.

---

## ✨ Key Features

- **Interactive 3D Organ Visualization:** Real-time 3D rendering of 8 segmented abdominal structures (*Liver, Spleen, Stomach, Right Kidney, Left Kidney, Aorta, Inferior Vena Cava, and Spine*) with orbit, pan, and zoom controls.
- **Synchronized 3D-to-2D Crosshair Navigation:** Clicking an organ in the 3D viewport or sidebar automatically centers the 2D crosshairs onto the organ's anatomical centroid across all three radiological planes.
- **Multi-Planar 2D Slice Viewer:** Interactive Axial, Coronal, and Sagittal views supporting direct canvas clicking, range sliders, and mouse-wheel scrolling for smooth slice-by-slice inspection.
- **Layer & Visibility Controls:** Toggle individual organ visibility on/off or highlight a specific organ while dimming surrounding structures to inspect spatial anatomy.

---

## 🛠️ Tech Stack

**Data Processing Pipeline (Python)**
- **NiBabel:** Reading and parsing volumetric NIfTI (`.nii.gz`) medical imaging data.
- **NumPy & SciPy:** Intensity normalization (`uint8` conversion) and 3D centroid computation.
- **scikit-image & Trimesh:** Surface mesh extraction via Marching Cubes algorithm and export to web-optimized `.glb` format.

**Web Application (Frontend)**
- **Next.js (App Router) & TypeScript:** Core web framework and type-safe state logic.
- **React Three Fiber & Three.js (`@react-three/drei`):** Declarative WebGL 3D rendering and custom material overrides.
- **Zustand:** Lightweight global state management for real-time crosshair synchronization.
- **Tailwind CSS:** Responsive dark-mode clinical UI styling.

---

## 📁 Project Structure

```text
3d-ct-scan-explorer/
├── pipeline/                 # Python scripts for NIfTI-to-GLB & binary conversion
│   └── build_assets.py       # Extracts 3D meshes, binary CT volume, and metadata
├── web/                      # Next.js frontend application
│   ├── app/
│   │   ├── components/
│   │   │   ├── Viewer3D.tsx      # Interactive Three.js 3D organ viewport
│   │   │   └── SliceViewer.tsx   # HTML5 Canvas 2D MPR slice renderer
│   │   ├── store/
│   │   │   └── useCTStore.ts     # Zustand store for crosshair & organ state
│   │   └── page.tsx              # Main dashboard layout
│   └── public/
│       └── data/             # Processed meshes (.glb), ct.bin, and meta.json
└── README.md
