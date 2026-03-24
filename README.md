# 🧬 PathoDock: Host-Pathogen Interaction & Docking Platform

**PathoDock** is a specialized SaaS bioinformatics platform designed to bridge the gap between genomic surveillance and therapeutic discovery. By integrating host-pathogen interaction (HPI) data with structural modeling, it allows researchers to predict how viral mutations impact drug binding in real-time.

---

## 🚀 Core Modules

### 🔹 Module 1: HPI Database & Interaction Mapping
* **Database:** Centralized repository for viral-human protein-protein interactions (PPI).
* **Visualization:** Interactive network graphs mapping Spike-ACE2 and other critical pathways.

### 🔹 Module 2: Sequence Variant Analysis
* **Detection:** Automated identification of amino acid substitutions (SNPs) from uploaded `.fasta` files.
* **Impact Scoring:** Real-time tracking of emerging variants (e.g., SARS-CoV-2 Delta/Omicron).

### 🔹 Module 3: 3D Structural Modeling
* **Refinement:** Generates mutant 3D structures based on identified variants.
* **Visualization:** Integrated 3D molecular viewer to inspect structural changes in protein binding pockets.

### 🔹 Module 4: Molecular Docking & Neutralization
* **Simulation:** High-throughput virtual screening of neutralizing molecules using **AutoDock Vina**.
* **Analytics:** Predictive binding affinity ($\Delta G$) scoring to identify potent therapeutic leads.

---

## 🛠️ Technical Stack

* **Frontend:** Next.js & Tailwind CSS (Vite-powered)
* **Backend:** FastAPI (Python) & Node.js
* **Bio-Tools:** Biopython, RDKit, OpenMM
* **Database:** Google Firestore
* **AI Integration:** Google Gemini 1.5 Pro (Structural prediction & data synthesis)

---

## ⚙️ Local Development

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/YOUR_USERNAME/PathoDock.git](https://github.com/YOUR_USERNAME/PathoDock.git)   
