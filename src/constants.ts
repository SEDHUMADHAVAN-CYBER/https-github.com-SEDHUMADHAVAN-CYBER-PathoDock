export const SAMPLES = {
  HPI: {
    pathogen: "SARS-CoV-2",
    results: [
      { pathogen_protein: "Spike (S1)", host_protein: "ACE2", interaction_type: "Binding", confidence_score: 0.98, reference: "Hoffmann et al., 2020" },
      { pathogen_protein: "Spike (S2)", host_protein: "TMPRSS2", interaction_type: "Cleavage/Priming", confidence_score: 0.95, reference: "Bestle et al., 2020" },
      { pathogen_protein: "NSP1", host_protein: "18S rRNA", interaction_type: "Translation Inhibition", confidence_score: 0.88, reference: "Schubert et al., 2020" }
    ]
  },
  VARIANT: {
    fasta: `>SARS-CoV-2_Spike_Omicron_BA.1
MFVFLVLLPLVSSQCVNLTTRTQLPPAYTNSFTRGVYYPDKVFRSSVLHSTQDLFLPFFS
NVTWFHVISGTNGTKRFDNPVLPFNDGVYFASTEKSNIIRGWIFGTTLDSKTQSLLIVNN
ATNVVIKVCEFQFCNDPFLGVYYHKNNKSWMESEFRVYSSANNCTFEYVSQPFLMDLEGK
QGNFKNLREFVFKNIDGYFKIYSKHTPINLVRDLPQGFSALEPLVDLPIGINITRFQTLL
ALHRSYLTPGDSSSGWTAGAAAYYVGYLQPRTFLLKYNENGTITDAVDCALDPLSETKCT
LKSFTVEKGIYQTSNFRVQPTESIVRFPNITNLCPFGEVFNATRFASVYAWNRKRISNCV
ADYSVLYNLAPFFTFKCYGVSPTKLNDLCFTNVYADSFVIRGDEVRQIAPGQTGNIADYN
YKLPDDFTGCVIAWNSNKLDSKVSGNYNYLYRLFRKSNLKPFERDISTEIYQAGSTPCNG
VEGFNCYFPLQSYGFQPTYGVGYQPYRVVVLSFELLHAPATVCGPKKSTNLVKNKCVNFN
FNGLKGTGVLTESNKKFLPFQQFGRDIADTTDAVRDPQTLEILDITPCSFGGVSVITPGT
NTSNQVAVLYQGVNCTEVPVAIHADQLTPTWRVYSTGSNVFQTRAGCLIGAEYVNNSYEC
DIPIGAGICASYQTQTNSPRRARSVASQSIIAYTMSLGAENSVAYSNNSIAIPTNFTISV
TTEILPVSMTKTSVDCTMYICGDSTECSNLLLQYGSFCTQLNRALTGIAVEQDKNTQEVF
AQVKQIYKTPPIKYFGGFNFSQILPDPSKPSKRSFIEDLLFNKVTLADAGFIKQYGDCLG
DIAARDLICAQKFNGLTVLPPLLTDEMIAQYTSALLAGTITSGWTFGAGAALQIPFAMQM
AYRFNGIGVTQNVLYENQKLIANQFNSAIGKIQDSLSSTASALGKLQDVVNQNAQALNTL
VKQLSSNFGAISSVLNDILSRLDKVEAEVQIDRLITGRLQSLQTYVTQQLIRAAEIRASA
NLAATKMSECVLGQSKRVDFCGKGYHLMSFPQSAPHGVVFLHVTYVPAQEKNFTTAPAIC
HDGKAHFPREGVFVSNGTHWFVTQRNFYEPQIITTDNTFVSGNCDVVIGIVNNTVYDPLQ
PELDSFKEELDKYFKNHTSPDVDLGDISGINASVVNIQKEIDRLNEVAKNLNESLIDLQE
LGKYEQYIKWPWYIWLGFIAGLIAIVMVTIMLCCMTSCCSCLKGCCSCGSCCKFDEDDSE
PVLKGVKLHYT`,
    report: {
      summary: "Omicron BA.1 Variant Analysis",
      mutations: [
        { position: 417, original: "K", mutant: "N", impact_score: 0.85, description: "K417N mutation in the RBD, associated with immune evasion." },
        { position: 484, original: "E", mutant: "A", impact_score: 0.92, description: "E484A mutation, significantly reduces neutralization by convalescent sera." },
        { position: 501, original: "N", mutant: "Y", impact_score: 0.95, description: "N501Y mutation, increases binding affinity to human ACE2 receptor." }
      ]
    }
  },
  STRUCTURE: {
    pdbId: "6M0J",
    mutations: [{ position: 484, original: "E", mutant: "K" }],
    impact: {
      structural_impact: "The E484K mutation (Glu to Lys) results in a charge reversal at the RBD surface. This change from negative to positive charge alters the electrostatic complementarity with ACE2 and is a key driver of immune escape from Class 2 antibodies.",
      mutated_residues: [484],
      visualization_hints: "Focus on the interface between the Spike RBD and ACE2."
    }
  },
  DOCKING: {
    smiles: "CC(=O)OC1=CC=CC=C1C(=O)O",
    results: {
      binding_affinity: -7.2,
      confidence: 0.85,
      top_poses: [
        { pose_id: 1, energy: -7.2, description: "Ligand fits into the catalytic dyad pocket." },
        { pose_id: 2, energy: -6.8, description: "Alternative orientation near the S1 subsite." },
        { pose_id: 3, energy: -6.5, description: "Surface binding near the dimerization interface." }
      ],
      summary: "Aspirin shows moderate binding affinity to the target protease."
    }
  }
};
