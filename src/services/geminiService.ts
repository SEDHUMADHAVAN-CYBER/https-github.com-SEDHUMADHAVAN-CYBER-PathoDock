import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getHpiData(pathogen: string) {
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Search for known host-pathogen interactions for ${pathogen}. 
    Return a JSON array of objects with: { pathogen_protein, host_protein, interaction_type, confidence_score, reference }.
    Focus on human receptors like ACE2, TMPRSS2 if applicable.`,
    config: { responseMimeType: "application/json" }
  });
  return JSON.parse(response.text || "[]");
}

export async function analyzeVariant(fasta: string, reference: string = "SARS-CoV-2 Spike") {
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the following FASTA sequence against reference ${reference}.
    Identify critical mutations and output a JSON report with: { mutations: [{ position, original, mutant, impact_score, description }], summary }.
    
    FASTA:
    ${fasta}`,
    config: { responseMimeType: "application/json" }
  });
  return JSON.parse(response.text || "{}");
}

export async function predictStructuralImpact(mutations: any[], basePdbId: string = "6M0J") {
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Given the mutations ${JSON.stringify(mutations)} on PDB ${basePdbId}, 
    describe the structural changes in detail. 
    Return JSON: { structural_impact: string, mutated_residues: number[], visualization_hints: string }.`,
    config: { responseMimeType: "application/json" }
  });
  return JSON.parse(response.text || "{}");
}

export async function runDockingSimulation(smiles: string, targetPdbId: string = "6M0J") {
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Perform a virtual docking simulation for ligand with SMILES: ${smiles} against target ${targetPdbId}.
    Predict the binding affinity (ΔG in kcal/mol) and provide a scoreboard of top poses.
    Return JSON: { binding_affinity: number, confidence: number, top_poses: [{ pose_id, energy, description }], summary }.`,
    config: { responseMimeType: "application/json" }
  });
  return JSON.parse(response.text || "{}");
}
