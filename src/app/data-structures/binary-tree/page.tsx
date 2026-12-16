"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BookOpen, X, Code2, Activity, Play } from "lucide-react";
import Link from "next/link";
import TreeView from "@/components/Visualization/Tree/TreeView";
import { TreeNodeData, DSAnimationStep } from "@/lib/data-structures/types";
import { createSampleBinaryTree, generateTraversal } from "@/lib/data-structures/binaryTreeLogic";
import { btSnippets } from "@/lib/data-structures/binaryTreeCode";

type BTTab = 'PRE_ORDER' | 'IN_ORDER' | 'POST_ORDER' | 'LEVELORDER';

const BTTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p><strong>Binary Tree (Cây Nhị Phân)</strong> là cấu trúc phân cấp, mỗi node có tối đa 2 node con (trái và phải).</p>
    <ul className="list-disc pl-5 mt-2 space-y-1">
        <li><strong>Pre-order (Tiền tự):</strong> Root ➔ Left ➔ Right</li>
        <li><strong>In-order (Trung tự):</strong> Left ➔ Root ➔ Right</li>
        <li><strong>Post-order (Hậu tự):</strong> Left ➔ Right ➔ Root</li>
        <li><strong>Level-order (BFS - Theo tầng):</strong> Duyệt từng tầng từ trên xuống dưới, từ trái sang phải dùng hàng đợi (Queue - FIFO).</li>
    </ul>
    <p className="mt-2 text-slate-400 italic">Duyệt cây theo chiều sâu (DFS: Pre/In/Post-order) thường dùng đệ quy, trong khi duyệt theo tầng (BFS: Level-order) dùng vòng lặp với Queue.</p>
  </div>
);

const TabBtn = ({
    name,
    isActive,
    disabled,
    onClick,
}: {
    name: string;
    isActive: boolean;
    disabled?: boolean;
    onClick: () => void;
}) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`flex-1 px-4 py-3 font-bold text-sm transition-all border-b-2 disabled:opacity-50 disabled:cursor-not-allowed ${
            isActive
                ? 'border-sky-500 text-sky-400 bg-slate-900/50'
                : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20'
        }`}
    >
        {name}
    </button>
);

export default function BinaryTreePage() {
    return (
        <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
            <BinaryTreeVisualizer />
        </Suspense>
    );
}

function BinaryTreeVisualizer() {
  const [treeData, setTreeData] = useState<TreeNodeData[]>(() => createSampleBinaryTree());
  const [visited, setVisited] = useState<(number | string)[]>([]);
  const [queue, setQueue] = useState<string[]>([]);

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const [activeTab, setActiveTab] = useState<BTTab>('PRE_ORDER');
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [activeCode, setActiveCode] = useState(btSnippets.PRE_ORDER);

  const reset = useCallback(() => {
      setTreeData(createSampleBinaryTree());
      setVisited([]);
      setQueue([]);
      setTimeline([]);
      setCurrentStep(0);
      setIsAnimating(false);
  }, []);

  const handleTabChange = (tab: BTTab) => {
      if (isAnimating) return;
      setActiveTab(tab);
      setActiveCode(btSnippets[tab]);
  };

  const runAnimation = (generator: Generator<DSAnimationStep>) => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) steps.push(step);
    if (steps.length === 0) return;
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(true);
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isAnimating && currentStep < timeline.length - 1) {
        timer = setTimeout(() => setCurrentStep(p => p + 1), 600);
    } else if (isAnimating && currentStep === timeline.length - 1) {
        const timeoutId = setTimeout(() => {
            setIsAnimating(false);
            const lastStep = timeline[timeline.length - 1];
            if (lastStep?.treeState) setTreeData(lastStep.treeState);
            if (Array.isArray(lastStep?.auxiliary?.visited)) {
                setVisited(lastStep.auxiliary.visited);
            }
            if (Array.isArray(lastStep?.auxiliary?.queue)) {
                setQueue(lastStep.auxiliary.queue);
            } else {
                setQueue([]);
            }
        }, 500);
        return () => clearTimeout(timeoutId);
    }
    return () => clearTimeout(timer);
  }, [isAnimating, currentStep, timeline]);

  const activeStep = isAnimating && timeline.length > 0 ? timeline[currentStep] : undefined;
  const currentMainTree = activeStep?.treeState ?? treeData;
  const currentMessage =
      timeline.length > 0 ? (timeline[currentStep]?.message ?? "Ready.") : "Ready.";
  const stepVisited = activeStep?.auxiliary?.visited;
  const currentVisited = Array.isArray(stepVisited) ? stepVisited : visited;
  const stepQueue = activeStep?.auxiliary?.queue;
  const currentQueue = Array.isArray(stepQueue) ? stepQueue : queue;
  const isLevelOrderView =
      activeTab === 'LEVELORDER' || activeStep?.auxiliary?.code === 'LEVELORDER';

  const handleRun = () => {
      if (isAnimating) return;
      if (activeTab === 'PRE_ORDER') {
          setActiveCode(btSnippets.PRE_ORDER);
          runAnimation(generateTraversal('PRE'));
      } else if (activeTab === 'IN_ORDER') {
          setActiveCode(btSnippets.IN_ORDER);
          runAnimation(generateTraversal('IN'));
      } else if (activeTab === 'POST_ORDER') {
          setActiveCode(btSnippets.POST_ORDER);
          runAnimation(generateTraversal('POST'));
      } else {
          setActiveCode(btSnippets.LEVELORDER);
          runAnimation(generateTraversal('LEVELORDER'));
      }
  };

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">

      <AnimatePresence>{isTheoryOpen && (<motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={()=>setIsTheoryOpen(false)}><motion.div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-2xl" onClick={(e)=>e.stopPropagation()}><div className="flex justify-between items-center mb-4"><h2 className="text-xl font-bold text-white">Binary Tree Theory</h2><button onClick={()=>setIsTheoryOpen(false)}><X/></button></div><BTTheory/></motion.div></motion.div>)}</AnimatePresence>

      <div className="w-full max-w-7xl mb-6 flex justify-between items-center">
        <Link href="/" className="flex items-center text-slate-400 hover:text-white gap-2"><ArrowLeft size={20} /> Dashboard</Link>
        <button onClick={() => setIsTheoryOpen(true)} className="p-2 bg-slate-800 rounded-full text-sky-400 hover:text-white"><BookOpen size={20}/></button>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-sky-400 to-indigo-500 bg-clip-text text-transparent">Binary Tree Traversal</h1>
      <p className="text-slate-500 mb-6 text-sm">Duyệt cây nhị phân (Pre-order, In-order, Post-order, Level-order BFS)</p>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 relative overflow-hidden flex flex-col items-center shadow-xl">
                <TreeView nodes={currentMainTree} containerHeight={300} />

                {/* Live BFS Queue Strip */}
                {isLevelOrderView && (
                    <div className="w-full mt-4 p-4 bg-slate-950 rounded-lg border border-amber-500/30">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-amber-400 uppercase tracking-wider font-semibold">
                                BFS Queue (FIFO)
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                                Front ➔ Rear ({currentQueue.length})
                            </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap min-h-[34px]">
                            <AnimatePresence mode="popLayout">
                                {currentQueue.map((val, idx) => (
                                    <motion.div
                                        layout
                                        initial={{ scale: 0.7, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0.7, opacity: 0 }}
                                        key={`${val}-${idx}`}
                                        className={`px-3 h-8 rounded-md border flex items-center justify-center font-mono font-bold text-sm shadow ${
                                            idx === 0
                                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                                : 'bg-slate-800 border-slate-700 text-slate-200'
                                        }`}
                                    >
                                        <span>{val}</span>
                                        {idx === 0 && (
                                            <span className="ml-1.5 text-[10px] uppercase tracking-wider text-amber-400">
                                                front
                                            </span>
                                        )}
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                            {currentQueue.length === 0 && (
                                <span className="text-slate-600 italic text-sm font-mono">Queue is empty</span>
                            )}
                        </div>
                    </div>
                )}

                {/* Result Bar */}
                <div className="w-full mt-4 p-4 bg-slate-950 rounded-lg border border-slate-800">
                    <span className="text-xs text-slate-500 uppercase tracking-wider mb-2 block">Visited Nodes</span>
                    <div className="flex gap-2 flex-wrap">
                        {currentVisited.map((val, idx) => (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} key={`${val}-${idx}`} className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-sm shadow-lg">
                                {val}
                            </motion.div>
                        ))}
                        {currentVisited.length === 0 && <span className="text-slate-700 italic">Not started yet...</span>}
                    </div>
                </div>
            </div>

            {/* STATUS */}
            <div className="bg-slate-900 border-l-4 border-sky-500 p-4 rounded-r-xl shadow-lg flex items-center gap-3">
                <Activity size={18} className="text-sky-400 shrink-0" />
                <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
            </div>

            {/* CONTROLS */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="flex flex-wrap bg-slate-950/50 border-b border-slate-800">
                    <TabBtn name="Pre-order" isActive={activeTab === 'PRE_ORDER'} disabled={isAnimating} onClick={() => handleTabChange('PRE_ORDER')} />
                    <TabBtn name="In-order" isActive={activeTab === 'IN_ORDER'} disabled={isAnimating} onClick={() => handleTabChange('IN_ORDER')} />
                    <TabBtn name="Post-order" isActive={activeTab === 'POST_ORDER'} disabled={isAnimating} onClick={() => handleTabChange('POST_ORDER')} />
                    <TabBtn name="Level-Order (BFS)" isActive={activeTab === 'LEVELORDER'} disabled={isAnimating} onClick={() => handleTabChange('LEVELORDER')} />
                </div>
                <div className="p-6 bg-slate-900/50 flex flex-wrap items-center justify-center gap-4 min-h-[100px]">
                    <button onClick={handleRun} disabled={isAnimating} className="px-6 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded font-bold flex items-center gap-2 disabled:opacity-50"><Play size={18}/> Start Traversal</button>
                    <div className="h-8 w-px bg-slate-700 mx-4 hidden md:block"></div>
                    <button onClick={reset} className="text-slate-500 hover:text-white text-sm">Reset</button>
                </div>
            </div>
        </div>

        {/* RIGHT: CODE */}
        <div className="lg:col-span-1">
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
                <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
                    <Code2 size={18} className="text-sky-400" />
                    <span className="font-bold text-slate-200">Pseudocode</span>
                </div>
                <div className="p-4 bg-[#1e1e1e] overflow-x-auto min-h-[400px]">
                    <table className="w-full border-collapse font-mono text-xs md:text-sm">
                        <tbody>
                            {activeCode.split('\n').map((line, i) => {
                                const isActive = isAnimating && timeline[currentStep]?.codeLine === i + 1;
                                return (
                                    <tr key={i} className={`${isActive ? 'bg-yellow-500/20' : ''} transition-colors`}>
                                        <td className="w-6 text-right pr-3 text-slate-600 border-r border-slate-700/50">{i + 1}</td>
                                        <td className={`pl-3 whitespace-pre-wrap ${isActive ? 'text-yellow-100 font-bold' : 'text-green-400'}`}>{line}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

      </div>
    </main>
  );
}
