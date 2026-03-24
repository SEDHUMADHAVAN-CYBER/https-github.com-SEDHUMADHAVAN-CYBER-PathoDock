import React, { useEffect, useRef } from 'react';

interface ProteinViewerProps {
  pdbId?: string;
  mutations?: any[];
  className?: string;
}

export default function ProteinViewer({ pdbId = '6M0J', mutations, className }: ProteinViewerProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const pluginInstance = useRef<any>(null);

  useEffect(() => {
    // Load PDBe Molstar scripts dynamically if not already present
    const loadScripts = async () => {
      if (!(window as any).PDBeMolstarPlugin) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://www.ebi.ac.uk/pdbe/pdb-component-library/css/pdbe-molstar-light-3.1.0.css';
        document.head.appendChild(link);

        const script = document.createElement('script');
        script.src = 'https://www.ebi.ac.uk/pdbe/pdb-component-library/js/pdbe-molstar-plugin-3.1.0.js';
        script.async = true;
        document.body.appendChild(script);

        await new Promise((resolve) => {
          script.onload = resolve;
        });
      }

      if (viewerRef.current && !pluginInstance.current) {
        pluginInstance.current = new (window as any).PDBeMolstarPlugin();
        const options = {
          moleculeId: pdbId,
          expanded: false,
          loadData: true,
          bgColor: { r: 228, g: 227, b: 224 }, // Match --bg
          hideCanvasControls: ['selection', 'animation', 'control'],
        };
        pluginInstance.current.render(viewerRef.current, options);
      }
    };

    loadScripts();

    return () => {
      // Cleanup if needed
    };
  }, [pdbId]);

  useEffect(() => {
    if (pluginInstance.current && mutations && mutations.length > 0) {
      // Highlight mutated residues
      const residueList = mutations.map(m => m.position);
      pluginInstance.current.visual.select({
        data: [{
          struct_asym_id: 'A', // Default to chain A
          residue_number: residueList,
          color: { r: 255, g: 0, b: 0 },
          focus: true
        }]
      });
    }
  }, [mutations]);

  return (
    <div className={className}>
      <div ref={viewerRef} style={{ width: '100%', height: '100%', position: 'relative' }} />
    </div>
  );
}
