import React, { useState, useEffect } from "react";
import { 
  Dna, 
  Activity, 
  Box, 
  Search, 
  Upload, 
  ChevronRight, 
  Database, 
  FlaskConical, 
  AlertCircle,
  FileText,
  LayoutDashboard,
  Menu,
  X,
  LogIn,
  LogOut,
  Plus,
  FolderOpen
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ProteinViewer from "./components/ProteinViewer";
import { cn } from "./lib/utils";
import { auth, db, signInWithGoogle, logout, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  doc, 
  setDoc, 
  getDoc,
  orderBy,
  Timestamp
} from "firebase/firestore";
import { 
  getHpiData, 
  analyzeVariant, 
  predictStructuralImpact, 
  runDockingSimulation 
} from "./services/geminiService";
import { SAMPLES } from "./constants";

type Module = "dashboard" | "hpi" | "variant" | "structure" | "docking";

interface Project {
  id: string;
  name: string;
  pathogen: string;
  description: string;
  ownerId: string;
  createdAt: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [activeModule, setActiveModule] = useState<Module>("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setIsAuthReady(true);
      if (u) {
        // Ensure user profile exists
        const userRef = doc(db, "users", u.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid: u.uid,
            displayName: u.displayName,
            email: u.email,
            photoURL: u.photoURL,
            role: "researcher",
            createdAt: new Date().toISOString()
          }).catch(e => handleFirestoreError(e, OperationType.WRITE, `users/${u.uid}`));
        }
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user && isAuthReady) {
      const q = query(
        collection(db, "projects"), 
        where("ownerId", "==", user.uid),
        orderBy("createdAt", "desc")
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const projs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project));
        setProjects(projs);
        if (projs.length > 0 && !currentProject) {
          setCurrentProject(projs[0]);
        }
      }, (e) => handleFirestoreError(e, OperationType.LIST, "projects"));
      return () => unsubscribe();
    }
  }, [user, isAuthReady]);

  if (!isAuthReady) return <div className="h-screen bg-[#E4E3E0] flex items-center justify-center font-mono">INITIALIZING_SYSTEM...</div>;

  if (!user) {
    return (
      <div className="h-screen bg-[#E4E3E0] flex items-center justify-center p-8">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full border border-[#141414] p-12 bg-white space-y-8 text-center"
        >
          <div className="space-y-2">
            <h1 className="text-5xl font-serif italic font-bold tracking-tighter">PathoDock</h1>
            <p className="text-sm opacity-50 uppercase tracking-widest">Secure Research Portal</p>
          </div>
          <p className="text-sm leading-relaxed opacity-70">
            Access the real-time pathogen variant tracking and automated drug docking platform. 
            Please authenticate to continue.
          </p>
          <button 
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-3 py-4 bg-[#141414] text-[#E4E3E0] font-bold uppercase tracking-widest text-xs hover:bg-[#141414]/90 transition-all"
          >
            <LogIn size={18} /> Sign in with Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#E4E3E0] text-[#141414]">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 260 : 80 }}
        className="border-r border-[#141414] bg-[#E4E3E0] flex flex-col z-20"
      >
        <div className="p-6 flex items-center justify-between border-b border-[#141414]">
          {isSidebarOpen && (
            <span className="font-serif italic text-xl font-bold tracking-tight">PathoDock</span>
          )}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1 hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <div className="p-4 border-b border-[#141414]">
          <button 
            onClick={() => setShowProjectModal(true)}
            className={cn(
              "w-full flex items-center gap-3 p-2 border border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-all",
              !isSidebarOpen && "justify-center"
            )}
          >
            <FolderOpen size={18} />
            {isSidebarOpen && (
              <div className="text-left overflow-hidden">
                <div className="text-[10px] uppercase tracking-widest opacity-50">Current Project</div>
                <div className="text-xs font-bold truncate">{currentProject?.name || "Select Project"}</div>
              </div>
            )}
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <SidebarItem 
            icon={<LayoutDashboard size={20} />} 
            label="Dashboard" 
            active={activeModule === "dashboard"} 
            onClick={() => setActiveModule("dashboard")}
            collapsed={!isSidebarOpen}
          />
          <SidebarItem 
            icon={<Activity size={20} />} 
            label="HPI Analysis" 
            active={activeModule === "hpi"} 
            onClick={() => setActiveModule("hpi")}
            collapsed={!isSidebarOpen}
          />
          <SidebarItem 
            icon={<Dna size={20} />} 
            label="Variant Tracking" 
            active={activeModule === "variant"} 
            onClick={() => setActiveModule("variant")}
            collapsed={!isSidebarOpen}
          />
          <SidebarItem 
            icon={<Box size={20} />} 
            label="3D Modeler" 
            active={activeModule === "structure"} 
            onClick={() => setActiveModule("structure")}
            collapsed={!isSidebarOpen}
          />
          <SidebarItem 
            icon={<FlaskConical size={20} />} 
            label="Docking Lab" 
            active={activeModule === "docking"} 
            onClick={() => setActiveModule("docking")}
            collapsed={!isSidebarOpen}
          />
        </nav>

        <div className="p-4 border-t border-[#141414] space-y-4">
          <div className={cn("flex items-center gap-3", !isSidebarOpen && "justify-center")}>
            <img 
              src={user.photoURL || ""} 
              alt="Profile" 
              className="w-8 h-8 rounded-full border border-[#141414]"
              referrerPolicy="no-referrer"
            />
            {isSidebarOpen && (
              <div className="flex flex-col overflow-hidden">
                <span className="text-xs font-bold truncate">{user.displayName}</span>
                <span className="text-[10px] opacity-50 uppercase tracking-widest">Researcher</span>
              </div>
            )}
          </div>
          <button 
            onClick={logout}
            className={cn(
              "w-full flex items-center gap-3 p-2 text-xs font-bold uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all",
              !isSidebarOpen && "justify-center"
            )}
          >
            <LogOut size={16} />
            {isSidebarOpen && "Sign Out"}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeModule}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="p-8 max-w-6xl mx-auto"
          >
            {!currentProject && activeModule !== "dashboard" ? (
              <div className="h-[60vh] flex flex-col items-center justify-center text-center space-y-4">
                <FolderOpen size={48} className="opacity-20" />
                <h2 className="text-2xl font-serif italic">No Project Selected</h2>
                <p className="text-sm opacity-50 max-w-xs">Please select or create a project to begin analysis.</p>
                <button 
                  onClick={() => setShowProjectModal(true)}
                  className="px-6 py-2 bg-[#141414] text-[#E4E3E0] text-xs font-bold uppercase tracking-widest"
                >
                  Open Project Manager
                </button>
              </div>
            ) : (
              <>
                {activeModule === "dashboard" && <DashboardView onNavigate={setActiveModule} projects={projects} />}
                {activeModule === "hpi" && <HpiModule project={currentProject!} />}
                {activeModule === "variant" && <VariantModule project={currentProject!} />}
                {activeModule === "structure" && <StructureModule project={currentProject!} />}
                {activeModule === "docking" && <DockingModule project={currentProject!} />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Project Modal */}
      <AnimatePresence>
        {showProjectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#E4E3E0] border border-[#141414] w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="p-6 border-b border-[#141414] flex items-center justify-between">
                <h2 className="text-2xl font-serif italic font-bold">Project Manager</h2>
                <button onClick={() => setShowProjectModal(false)}><X size={24} /></button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                <section className="space-y-4">
                  <h3 className="text-[10px] uppercase tracking-widest font-bold opacity-50">Create New Project</h3>
                  <NewProjectForm onCreated={() => setShowProjectModal(false)} user={user} />
                </section>

                <section className="space-y-4">
                  <h3 className="text-[10px] uppercase tracking-widest font-bold opacity-50">Your Projects</h3>
                  <div className="space-y-2">
                    {projects.map(p => (
                      <button 
                        key={p.id}
                        onClick={() => {
                          setCurrentProject(p);
                          setShowProjectModal(false);
                        }}
                        className={cn(
                          "w-full text-left p-4 border border-[#141414] transition-all flex items-center justify-between group",
                          currentProject?.id === p.id ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414]/5"
                        )}
                      >
                        <div>
                          <div className="font-bold">{p.name}</div>
                          <div className="text-[10px] opacity-50 uppercase tracking-widest">{p.pathogen}</div>
                        </div>
                        <ChevronRight size={18} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NewProjectForm({ onCreated, user }: { onCreated: () => void, user: User }) {
  const [name, setName] = useState("");
  const [pathogen, setPathogen] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, "projects"), {
        name,
        pathogen,
        ownerId: user.uid,
        description: "",
        createdAt: new Date().toISOString()
      });
      onCreated();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "projects");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <input 
        type="text" 
        placeholder="Project Name" 
        required
        className="p-3 bg-transparent border border-[#141414] text-sm focus:outline-none"
        value={name}
        onChange={e => setName(e.target.value)}
      />
      <input 
        type="text" 
        placeholder="Pathogen (e.g. SARS-CoV-2)" 
        required
        className="p-3 bg-transparent border border-[#141414] text-sm focus:outline-none"
        value={pathogen}
        onChange={e => setPathogen(e.target.value)}
      />
      <button 
        type="submit"
        disabled={loading}
        className="md:col-span-2 py-3 bg-[#141414] text-[#E4E3E0] font-bold uppercase tracking-widest text-xs disabled:opacity-50"
      >
        {loading ? "Creating..." : "Initialize Project"}
      </button>
    </form>
  );
}

function SidebarItem({ icon, label, active, onClick, collapsed }: { icon: any, label: string, active: boolean, onClick: () => void, collapsed: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 p-3 transition-all duration-200 group",
        active ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414]/10",
        collapsed && "justify-center"
      )}
    >
      <div className={cn(active ? "text-[#E4E3E0]" : "text-[#141414]")}>{icon}</div>
      {!collapsed && <span className="text-sm font-medium tracking-tight">{label}</span>}
      {!collapsed && active && <ChevronRight size={14} className="ml-auto opacity-50" />}
    </button>
  );
}

function DashboardView({ onNavigate, projects }: { onNavigate: (m: Module) => void, projects: Project[] }) {
  return (
    <div className="space-y-12">
      <header className="space-y-2">
        <h1 className="text-6xl font-serif italic font-bold tracking-tighter leading-none">
          PathoDock <span className="text-sm font-mono not-italic opacity-50 uppercase tracking-widest ml-4">v1.0.4</span>
        </h1>
        <p className="text-lg opacity-70 max-w-2xl">
          Real-time pathogen variant tracking and automated drug docking. 
          Integrated bioinformatics pipeline for rapid response and therapeutic discovery.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <DashboardCard 
          title="HPI Analysis" 
          description="Visualize host-pathogen protein-protein interactions and receptor binding."
          icon={<Activity size={32} />}
          onClick={() => onNavigate("hpi")}
          stats="14.2k interactions mapped"
        />
        <DashboardCard 
          title="Variant Tracking" 
          description="Align sequences and identify critical mutations in real-time."
          icon={<Dna size={32} />}
          onClick={() => onNavigate("variant")}
          stats="2.1M sequences indexed"
        />
        <DashboardCard 
          title="3D Modeler" 
          description="Predict structural impacts of mutations and generate mutant PDB models."
          icon={<Box size={32} />}
          onClick={() => onNavigate("structure")}
          stats="450+ models generated"
        />
        <DashboardCard 
          title="Docking Lab" 
          description="High-throughput virtual screening for ligand binding affinity."
          icon={<FlaskConical size={32} />}
          onClick={() => onNavigate("docking")}
          stats="8.4k compounds screened"
        />
      </div>

      <section className="space-y-4 pt-8">
        <div className="flex items-center justify-between border-b border-[#141414] pb-2">
          <h2 className="font-serif italic text-xl">Recent Projects</h2>
          <span className="text-[10px] uppercase tracking-widest opacity-50">Project Registry</span>
        </div>
        <div className="space-y-0">
          {projects.slice(0, 5).map(p => (
            <div key={p.id} className="data-row">
              <div className="text-[10px] font-mono opacity-50 flex items-center">{new Date(p.createdAt).toLocaleDateString()}</div>
              <div className="font-bold flex items-center">{p.name}</div>
              <div className="opacity-70 flex items-center italic">{p.pathogen}</div>
              <div className="flex items-center justify-end">
                <span className="text-[10px] uppercase tracking-widest px-2 py-1 border border-[#141414]">Active</span>
              </div>
            </div>
          ))}
          {projects.length === 0 && (
            <div className="p-8 text-center opacity-30 italic">No projects registered yet.</div>
          )}
        </div>
      </section>
    </div>
  );
}

function DashboardCard({ title, description, icon, onClick, stats }: { title: string, description: string, icon: any, onClick: () => void, stats: string }) {
  return (
    <button 
      onClick={onClick}
      className="group text-left border border-[#141414] p-8 hover:bg-[#141414] hover:text-[#E4E3E0] transition-all duration-300 flex flex-col h-full"
    >
      <div className="mb-6 group-hover:scale-110 transition-transform duration-300">{icon}</div>
      <h3 className="text-2xl font-serif italic font-bold mb-2">{title}</h3>
      <p className="text-sm opacity-70 mb-8 flex-1">{description}</p>
      <div className="flex items-center justify-between pt-4 border-t border-[#141414] group-hover:border-[#E4E3E0]/20">
        <span className="text-[10px] font-mono uppercase tracking-widest">{stats}</span>
        <ChevronRight size={16} />
      </div>
    </button>
  );
}

// --- Module Components ---

function HpiModule({ project }: { project: Project }) {
  const [query, setQuery] = useState(project.pathogen);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const searchHpi = async () => {
    setLoading(true);
    try {
      const data = await getHpiData(query);
      setResults(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (project.pathogen) searchHpi();
  }, [project.id]);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h2 className="text-4xl font-serif italic font-bold">Host-Pathogen Interaction</h2>
        <p className="opacity-70">Project: {project.name} | Pathogen: {project.pathogen}</p>
      </header>

      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30" size={20} />
          <input 
            type="text" 
            placeholder="Search pathogen..."
            className="w-full pl-12 pr-4 py-4 bg-transparent border border-[#141414] focus:outline-none focus:bg-[#141414]/5"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && searchHpi()}
          />
        </div>
        <button 
          onClick={() => {
            setQuery(SAMPLES.HPI.pathogen);
            setResults(SAMPLES.HPI.results);
          }}
          className="px-6 border border-[#141414] text-[10px] uppercase tracking-widest font-bold hover:bg-[#141414]/10"
        >
          Load Sample
        </button>
        <button 
          onClick={searchHpi}
          disabled={loading}
          className="px-8 bg-[#141414] text-[#E4E3E0] font-bold uppercase tracking-widest text-xs hover:bg-[#141414]/90 disabled:opacity-50"
        >
          {loading ? "Searching..." : "Analyze"}
        </button>
      </div>

      <div className="space-y-0">
        <div className="data-row border-t border-[#141414] opacity-50">
          <div className="col-header">ID</div>
          <div className="col-header">Pathogen Protein</div>
          <div className="col-header">Host Receptor</div>
          <div className="col-header text-right">Confidence</div>
        </div>
        {results.map((item, i) => (
          <div key={i} className="data-row group">
            <div className="text-[10px] font-mono flex items-center">{i + 1}</div>
            <div className="font-bold flex items-center">{item.pathogen_protein}</div>
            <div className="opacity-70 flex items-center italic">{item.host_protein}</div>
            <div className="flex items-center justify-end font-mono text-xs">
              {(item.confidence_score * 100).toFixed(1)}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function VariantModule({ project }: { project: Project }) {
  const [fasta, setFasta] = useState("");
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    const q = query(
      collection(db, "projects", project.id, "variants"),
      orderBy("createdAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (e) => handleFirestoreError(e, OperationType.LIST, `projects/${project.id}/variants`));
    return () => unsubscribe();
  }, [project.id]);

  const runAnalysis = async () => {
    setLoading(true);
    try {
      const data = await analyzeVariant(fasta, project.pathogen);
      setReport(data);
      await addDoc(collection(db, "projects", project.id, "variants"), {
        projectId: project.id,
        fasta,
        report: data,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h2 className="text-4xl font-serif italic font-bold">Variant Tracking</h2>
        <p className="opacity-70">Analyze mutations for {project.pathogen}.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="border border-[#141414] p-4 bg-[#141414]/5">
            <label className="text-[10px] uppercase tracking-widest font-bold block mb-2 opacity-50">FASTA Sequence</label>
            <textarea 
              className="w-full h-48 bg-transparent font-mono text-sm focus:outline-none resize-none"
              placeholder=">Sequence_ID\nATGC..."
              value={fasta}
              onChange={(e) => setFasta(e.target.value)}
            />
          </div>
          <button 
            onClick={() => {
              setFasta(SAMPLES.VARIANT.fasta);
              setReport(SAMPLES.VARIANT.report);
            }}
            className="flex items-center gap-2 px-4 py-2 border border-[#141414] text-[10px] uppercase tracking-widest font-bold hover:bg-[#141414]/10"
          >
            Load Sample
          </button>
          <button 
            onClick={runAnalysis}
            disabled={loading || !fasta}
            className="px-8 py-3 bg-[#141414] text-[#E4E3E0] font-bold uppercase tracking-widest text-xs hover:bg-[#141414]/90 disabled:opacity-50"
          >
            {loading ? "Analyzing..." : "Run Alignment"}
          </button>

          {report && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 pt-8 border-t border-[#141414]">
              <div className="flex items-center gap-4">
                <AlertCircle size={24} className="text-red-600" />
                <div>
                  <h3 className="text-xl font-bold">{report.summary}</h3>
                  <p className="text-sm opacity-70">{report.mutations.length} mutations detected.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.mutations.map((m: any, i: number) => (
                  <div key={i} className="border border-[#141414] p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-2xl font-serif italic font-bold">{m.original}{m.position}{m.mutant}</span>
                      <span className="text-[10px] px-2 py-0.5 border border-[#141414] bg-red-500/10">Score: {m.impact_score}</span>
                    </div>
                    <p className="text-xs opacity-70">{m.description}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        <div className="border border-[#141414] p-6 space-y-4 bg-[#141414]/5 overflow-y-auto max-h-[600px]">
          <h3 className="text-[10px] uppercase tracking-widest font-bold opacity-50">Analysis History</h3>
          <div className="space-y-3">
            {history.map(h => (
              <button 
                key={h.id} 
                onClick={() => setReport(h.report)}
                className="w-full text-left p-3 border border-[#141414]/20 hover:border-[#141414] transition-all bg-white"
              >
                <div className="text-[10px] font-mono opacity-50">{new Date(h.createdAt).toLocaleString()}</div>
                <div className="text-xs font-bold truncate">{h.report.summary}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StructureModule({ project }: { project: Project }) {
  const [pdbId, setPdbId] = useState("6M0J");
  const [mutations, setMutations] = useState<any[]>([]);
  const [impact, setImpact] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const modelStructure = async () => {
    setLoading(true);
    try {
      // Mocking a mutation for modeling demo
      const muts = [{ position: 484, original: 'E', mutant: 'K' }];
      const data = await predictStructuralImpact(muts, pdbId);
      setImpact(data);
      setMutations(muts);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h2 className="text-4xl font-serif italic font-bold">3D Structure Modeler</h2>
        <p className="opacity-70">Visualizing structural changes for {project.pathogen}.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[600px]">
        <div className="lg:col-span-2 border border-[#141414] relative bg-white overflow-hidden">
          <ProteinViewer pdbId={pdbId} mutations={mutations} className="w-full h-full" />
        </div>

        <div className="space-y-6 flex flex-col">
          <div className="border border-[#141414] p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest opacity-50">Configuration</h3>
            <div className="space-y-2">
              <label className="text-[10px] font-bold">Base PDB ID</label>
              <input 
                type="text" 
                className="w-full p-2 bg-transparent border border-[#141414] font-mono"
                value={pdbId}
                onChange={(e) => setPdbId(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => {
                  setPdbId(SAMPLES.STRUCTURE.pdbId);
                  setMutations(SAMPLES.STRUCTURE.mutations);
                  setImpact(SAMPLES.STRUCTURE.impact);
                }}
                className="py-3 border border-[#141414] text-[10px] uppercase tracking-widest font-bold hover:bg-[#141414]/10"
              >
                Load Sample
              </button>
              <button 
                onClick={modelStructure}
                disabled={loading}
                className="py-3 bg-[#141414] text-[#E4E3E0] font-bold uppercase tracking-widest text-xs hover:bg-[#141414]/90"
              >
                {loading ? "Modeling..." : "Generate Mutant"}
              </button>
            </div>
          </div>

          {impact && (
            <div className="flex-1 border border-[#141414] p-6 bg-[#141414]/5 overflow-y-auto">
              <h3 className="text-sm font-bold uppercase tracking-widest opacity-50 mb-4">Structural Impact</h3>
              <p className="text-sm leading-relaxed italic">"{impact.structural_impact}"</p>
              <div className="mt-6 space-y-2">
                <div className="text-[10px] font-bold uppercase opacity-50">Mutated Residues</div>
                <div className="flex flex-wrap gap-2">
                  {mutations.map((m, i) => (
                    <span key={i} className="px-2 py-1 bg-[#141414] text-[#E4E3E0] text-[10px] font-mono">
                      {m.original}{m.position}{m.mutant}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DockingModule({ project }: { project: Project }) {
  const [smiles, setSmiles] = useState("");
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    const q = query(
      collection(db, "projects", project.id, "docking_jobs"),
      orderBy("createdAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (e) => handleFirestoreError(e, OperationType.LIST, `projects/${project.id}/docking_jobs`));
    return () => unsubscribe();
  }, [project.id]);

  const runDocking = async () => {
    setLoading(true);
    try {
      const data = await runDockingSimulation(smiles, "6M0J");
      setResults(data);
      await addDoc(collection(db, "projects", project.id, "docking_jobs"), {
        projectId: project.id,
        smiles,
        targetPdbId: "6M0J",
        results: data,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h2 className="text-4xl font-serif italic font-bold">Docking Lab</h2>
        <p className="opacity-70">Virtual screening for {project.pathogen}.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="border border-[#141414] p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest opacity-50">Ligand Input</h3>
            <input 
              type="text" 
              placeholder="Enter SMILES string..."
              className="w-full p-3 bg-transparent border border-[#141414] font-mono text-sm"
              value={smiles}
              onChange={(e) => setSmiles(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => {
                  setSmiles(SAMPLES.DOCKING.smiles);
                  setResults(SAMPLES.DOCKING.results);
                }}
                className="py-4 border border-[#141414] text-[10px] uppercase tracking-widest font-bold hover:bg-[#141414]/10"
              >
                Load Sample
              </button>
              <button 
                onClick={runDocking}
                disabled={loading || !smiles}
                className="py-4 bg-[#141414] text-[#E4E3E0] font-bold uppercase tracking-widest text-xs hover:bg-[#141414]/90"
              >
                {loading ? "Simulating..." : "Start Docking Job"}
              </button>
            </div>
          </div>

          {results && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border border-[#141414] p-8 space-y-8 bg-white">
              <div className="text-center space-y-2">
                <div className="text-[10px] uppercase tracking-widest font-bold opacity-50">Binding Affinity (ΔG)</div>
                <div className="text-7xl font-serif italic font-bold">{results.binding_affinity} <span className="text-sm not-italic font-mono">kcal/mol</span></div>
              </div>
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-widest opacity-50 border-b border-[#141414] pb-2">Top Poses</h4>
                <div className="space-y-2">
                  {results.top_poses.map((pose: any, i: number) => (
                    <div key={i} className="flex justify-between items-center p-2 border border-[#141414]/10 text-xs">
                      <span className="font-mono">POSE_{pose.pose_id}</span>
                      <span className="font-bold">{pose.energy} kcal/mol</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>

        <div className="border border-[#141414] p-6 space-y-4 bg-[#141414]/5 overflow-y-auto max-h-[600px]">
          <h3 className="text-[10px] uppercase tracking-widest font-bold opacity-50">Docking History</h3>
          <div className="space-y-3">
            {history.map(h => (
              <button 
                key={h.id} 
                onClick={() => setResults(h.results)}
                className="w-full text-left p-3 border border-[#141414]/20 hover:border-[#141414] transition-all bg-white"
              >
                <div className="text-[10px] font-mono opacity-50">{new Date(h.createdAt).toLocaleString()}</div>
                <div className="text-xs font-bold truncate">{h.smiles}</div>
                <div className="text-[10px] font-bold text-red-600">{h.results.binding_affinity} kcal/mol</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
