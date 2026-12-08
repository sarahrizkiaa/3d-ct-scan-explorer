import os
import json
import glob
import numpy as np
import nibabel as nib
from skimage import measure
import trimesh

# Daftar organ yang akan diproses
LABEL_MAP = {
    "liver": 1,
    "spleen": 2,
    "stomach": 3,
    "kidney_right": 4,
    "kidney_left": 5,
    "aorta": 6,
    "inferior_vena_cava": 7,
    "spine": 8
}

RAW_DIR = os.path.abspath("./data/raw")
WEB_DATA_DIR = os.path.abspath("./web/public/data")
MESH_DIR = os.path.join(WEB_DATA_DIR, "meshes")

os.makedirs(MESH_DIR, exist_ok=True)

def find_subject():
    print("🔍 Mencari sampel CT scan yang sesuai...")
    subjects = [f for f in os.listdir(RAW_DIR) if os.path.isdir(os.path.join(RAW_DIR, f))]
    
    for subj in subjects:
        subj_dir = os.path.join(RAW_DIR, subj)
        seg_dir = os.path.join(subj_dir, "segmentations")
        if not os.path.exists(seg_dir):
            continue
        
        required = ["liver", "spleen", "stomach", "kidney_left", "kidney_right", "aorta", "inferior_vena_cava"]
        found_all = True
        for req in required:
            if not os.path.exists(os.path.join(seg_dir, f"{req}.nii.gz")):
                found_all = False
                break
        
        if found_all:
            print(f"✅ Menggunakan sampel subjek: {subj}")
            return subj
            
    raise RuntimeError("Tidak ditemukan sampel yang memenuhi kriteria di folder data/raw")

def process_pipeline():
    subj = find_subject()
    subj_dir = os.path.join(RAW_DIR, subj)
    seg_dir = os.path.join(subj_dir, "segmentations")
    
    # 1. Load CT Scan
    ct_path = os.path.join(subj_dir, "ct.nii.gz")
    ct_img = nib.load(ct_path)
    ct_img = nib.as_closest_canonical(ct_img)
    ct_data = ct_img.get_fdata()
    spacing = ct_img.header.get_zooms()[:3]
    
    print(f"📊 Ukuran CT Scan original: {ct_data.shape}, Spacing mm: {spacing}")

    # 2. Buat Volume Labels
    labels_data = np.zeros(ct_data.shape, dtype=np.uint8)
    
    for name, label_id in LABEL_MAP.items():
        if name == "spine":
            vert_files = glob.glob(os.path.join(seg_dir, "vertebrae_*.nii.gz"))
            for vf in vert_files:
                v_img = nib.as_closest_canonical(nib.load(vf))
                labels_data[v_img.get_fdata() > 0] = label_id
        else:
            mask_path = os.path.join(seg_dir, f"{name}.nii.gz")
            if os.path.exists(mask_path):
                m_img = nib.as_closest_canonical(nib.load(mask_path))
                labels_data[m_img.get_fdata() > 0] = label_id

    # 3. Crop Bounding Box
    mask_indices = np.argwhere(labels_data > 0)
    margin_voxels = (np.array([20, 20, 20]) / np.array(spacing)).astype(int)
    
    min_idx = np.maximum(0, mask_indices.min(axis=0) - margin_voxels)
    max_idx = np.minimum(np.array(ct_data.shape), mask_indices.max(axis=0) + margin_voxels + 1)
    
    ct_crop = ct_data[min_idx[0]:max_idx[0], min_idx[1]:max_idx[1], min_idx[2]:max_idx[2]]
    labels_crop = labels_data[min_idx[0]:max_idx[0], min_idx[1]:max_idx[1], min_idx[2]:max_idx[2]]
    
    # 4. Windowing CT HU -> uint8
    ct_windowed = np.clip(ct_crop, -150, 250)
    ct_uint8 = ((ct_windowed - (-150)) / 400.0 * 255.0).astype(np.uint8)

    print("💾 Menyimpan binary data CT dan Labels...")
    ct_uint8.tofile(os.path.join(WEB_DATA_DIR, "ct.bin"))
    labels_crop.tofile(os.path.join(WEB_DATA_DIR, "labels.bin"))

    shape = ct_crop.shape
    vol_center_mm = [(shape[i] * spacing[i]) / 2.0 for i in range(3)]

    # 5. Generasi Mesh 3D (.glb)
    centroids = {}
    print("📦 Membuat model 3D (Mesh GLB)...")
    
    for name, label_id in LABEL_MAP.items():
        mask = (labels_crop == label_id)
        if not np.any(mask):
            continue
            
        centroid_vox = np.argwhere(mask).mean(axis=0).tolist()
        centroids[name] = [round(c, 2) for c in centroid_vox]
        
        try:
            verts, faces, normals, _ = measure.marching_cubes(mask.astype(float), level=0.5, spacing=spacing)
            
            verts_gl = np.zeros_like(verts)
            verts_gl[:, 0] = -(verts[:, 0] - vol_center_mm[0])
            verts_gl[:, 1] = (verts[:, 2] - vol_center_mm[2])
            verts_gl[:, 2] = (verts[:, 1] - vol_center_mm[1])
            
            mesh = trimesh.Trimesh(vertices=verts_gl, faces=faces, vertex_normals=normals)
            
            if len(mesh.faces) > 40000:
             # Hitung rasio pengurangan agar hasilnya sekitar 40.000 faces
             target_reduction = 1.0 - (40000 / len(mesh.faces))
             mesh = mesh.simplify_quadric_decimation(target_reduction)
                
            mesh.export(os.path.join(MESH_DIR, f"{name}.glb"))
            print(f"   ✓ Mesh {name}.glb selesai dibuat.")
        except Exception as e:
            print(f"   ⚠️ Gagal membuat mesh untuk {name}: {e}")

    # 6. Simpan Metadata
    meta = {
        "subject_id": subj,
        "shape": list(shape),
        "spacing_mm": [float(s) for s in spacing],
        "crop_offset": [int(m) for m in min_idx],
        "volume_center_mm": [float(v) for v in vol_center_mm],
        "centroids": centroids
    }
    
    with open(os.path.join(WEB_DATA_DIR, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)

    print("\n🎉 Pemprosesan data selesai sepenuhnya!")

if __name__ == "__main__":
    process_pipeline()