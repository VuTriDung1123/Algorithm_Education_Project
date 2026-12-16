"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BookOpen, X, Code2, Activity, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import TreeView from "@/components/Visualization/Tree/TreeView";
import { TreeNodeData, DSAnimationStep } from "@/lib/data-structures/types";
import {
    MIN_AVL_VALUE,
    MAX_AVL_VALUE,
    generateAVLInsert,
    generateAVLSearch,
    generateAVLDelete,
} from "@/lib/data-structures/avlLogic";
import { avlSnippets } from "@/lib/data-structures/avlCode";

type AVLCodeContext = keyof typeof avlSnippets;
type AVLTab = 'INSERT' | 'SEARCH' | 'DELETE';

const isAVLCodeContext = (code: unknown): code is AVLCodeContext =>
    code === 'INSERT' ||
    code === 'SEARCH' ||
    code === 'DELETE' ||
    code === 'ROTATE_LEFT' ||
    code === 'ROTATE_RIGHT';

const parseTreeInteger = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!/^-?\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed) || parsed < MIN_AVL_VALUE || parsed > MAX_AVL_VALUE) {
        return null;
    }
    return parsed;
};

const pickNextRandomValue = (nodes: TreeNodeData[]): string => {
    const existing = new Set(nodes.map(n => n.value));
    for (let attempt = 0; attempt < 25; attempt++) {
        const candidate = Math.floor(Math.random() * 99) + 1;
        if (!existing.has(candidate)) return String(candidate);
    }
    return String(Math.floor(Math.random() * 99) + 1);
};

const AVLTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p><strong>AVL Tree</strong> là cây tìm kiếm nhị phân tự cân bằng đầu tiên được phát minh. Nó đảm bảo độ chênh lệch chiều cao giữa cây con trái và phải của bất kỳ node nào không vượt quá 1 (Balance Factor = -1, 0, 1).</p>
    <ul className="list-disc pl-5 mt-2 space-y-1">
        <li><strong>Tự cân bằng:</strong> 4 trường hợp mất cân bằng: LL (Xoay Phải), RR (Xoay Trái), LR (Xoay Trái-Phải), RL (Xoay Phải-Trái).</li>
        <li><strong>Độ phức tạp:</strong> Đảm bảo <span className="text-green-400">O(log n)</span> cho cả Insert, Search và Delete trong mọi trường hợp (Kể cả xấu nhất).</li>
    </ul>
    <p className="mt-2 text-slate-400 italic">Vì phải xoay liên tục để giữ cân bằng khắt khe, AVL thường dùng khi thao tác Search nhiều hơn Insert/Delete. Nếu cần Insert liên tục, Red-Black Tree sẽ tối ưu hơn.</p>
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
                ? 'border-fuchsia-500 text-fuchsia-400 bg-slate-900/50'
                : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20'
        }`}
    >
        {name}
    </button>
);

export default function AVLTreePage() {
    return (
        <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
            <AVLVisualizer />
        </Suspense>
    );
}

function AVLVisualizer() {
  const [treeData, setTreeData] = useState<TreeNodeData[]>([]);

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const [activeTab, setActiveTab] = useState<AVLTab>('INSERT');
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const [valInput, setValInput] = useState("50");
  const [statusError, setStatusError] = useState<string | null>(null);

  const reset = useCallback(() => {
      setTreeData([]);
      setTimeline([]);
      setCurrentStep(0);
      setIsAnimating(false);
      setStatusError(null);
  }, []);

  const handleTabChange = (tab: AVLTab) => {
      if (isAnimating) return;
      setActiveTab(tab);
      setStatusError(null);
  };

  const runAnimation = (generator: Generator<DSAnimationStep>): DSAnimationStep[] => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) steps.push(step);
    if (steps.length === 0) return steps;
    setStatusError(null);
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(true);
    return steps;
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isAnimating && currentStep < timeline.length - 1) {
        timer = setTimeout(() => {
            setCurrentStep(p => p + 1);
        }, 800); // Slower for rotations
    } else if (isAnimating && currentStep === timeline.length - 1) {
        const timeoutId = setTimeout(() => {
            setIsAnimating(false);
            const lastStep = timeline[timeline.length - 1];
            if (lastStep?.treeState) setTreeData(lastStep.treeState);
        }, 500);
        return () => clearTimeout(timeoutId);
    }
    return () => clearTimeout(timer);
  }, [isAnimating, currentStep, timeline]);

  const activeStep = isAnimating && timeline.length > 0 ? timeline[currentStep] : undefined;
  const currentMainTree = activeStep?.treeState ?? treeData;
  const currentMessage =
      statusError ?? (timeline.length > 0 ? (timeline[currentStep]?.message ?? "Ready.") : "Ready.");

  const rawCode = activeStep?.auxiliary?.code;
  const activeCodeContext: AVLCodeContext = isAVLCodeContext(rawCode) ? rawCode : activeTab;
  const activeCodeSnippet = avlSnippets[activeCodeContext];

  const handleInsert = () => {
      if (isAnimating) return;
      const parsed = parseTreeInteger(valInput);
      if (parsed === null) {
          setStatusError(`Please enter a valid integer between ${MIN_AVL_VALUE} and ${MAX_AVL_VALUE}.`);
          return;
      }
      const steps = runAnimation(generateAVLInsert(treeData, parsed));
      const finalTree = steps[steps.length - 1]?.treeState;
      if (finalTree && finalTree.length > treeData.length) {
          setValInput(pickNextRandomValue(finalTree));
      }
  };

  const handleSearch = () => {
      if (isAnimating) return;
      const parsed = parseTreeInteger(valInput);
      if (parsed === null) {
          setStatusError(`Please enter a valid integer between ${MIN_AVL_VALUE} and ${MAX_AVL_VALUE}.`);
          return;
      }
      runAnimation(generateAVLSearch(treeData, parsed));
  };

  const handleDelete = () => {
      if (isAnimating) return;
      const parsed = parseTreeInteger(valInput);
      if (parsed === null) {
          setStatusError(`Please enter a valid integer between ${MIN_AVL_VALUE} and ${MAX_AVL_VALUE}.`);
          return;
      }
      runAnimation(generateAVLDelete(treeData, parsed));
  };

  const handleSubmit = () => {
      if (activeTab === 'INSERT') handleInsert();
      else if (activeTab === 'SEARCH') handleSearch();
      else handleDelete();
  };

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">

      <AnimatePresence>{isTheoryOpen && (<motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={()=>setIsTheoryOpen(false)}><motion.div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-2xl" onClick={(e)=>e.stopPropagation()}><div className="flex justify-between items-center mb-4"><h2 className="text-xl font-bold text-white">AVL Tree Theory</h2><button onClick={()=>setIsTheoryOpen(false)}><X/></button></div><AVLTheory/></motion.div></motion.div>)}</AnimatePresence>

      <div className="w-full max-w-7xl mb-6 flex justify-between items-center">
        <Link href="/" className="flex items-center text-slate-400 hover:text-white gap-2"><ArrowLeft size={20} /> Dashboard</Link>
        <button onClick={() => setIsTheoryOpen(true)} className="p-2 bg-slate-800 rounded-full text-fuchsia-400 hover:text-white"><BookOpen size={20}/></button>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-fuchsia-400 to-pink-500 bg-clip-text text-transparent">AVL Tree</h1>
      <p className="text-slate-500 mb-6 text-sm">Cây nhị phân tự cân bằng (Tự động Xoay / Rotations)</p>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 relative overflow-hidden flex flex-col items-center shadow-xl">
                <TreeView nodes={currentMainTree} containerHeight={400} />
            </div>

            {/* STATUS */}
            <div className="bg-slate-900 border-l-4 border-fuchsia-500 p-4 rounded-r-xl shadow-lg flex items-center gap-3">
                <Activity size={18} className="text-fuchsia-400 shrink-0" />
                <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
            </div>

            {/* CONTROLS */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="flex bg-slate-950/50 border-b border-slate-800">
                    <TabBtn name="Insert" isActive={activeTab === 'INSERT'} disabled={isAnimating} onClick={() => handleTabChange('INSERT')} />
                    <TabBtn name="Search" isActive={activeTab === 'SEARCH'} disabled={isAnimating} onClick={() => handleTabChange('SEARCH')} />
                    <TabBtn name="Delete" isActive={activeTab === 'DELETE'} disabled={isAnimating} onClick={() => handleTabChange('DELETE')} />
                </div>
                <div className="p-6 bg-slate-900/50 flex flex-wrap items-center justify-center gap-4 min-h-[100px]">
                    <div className="flex items-center gap-3">
                        <input
                            type="text"
                            inputMode="numeric"
                            placeholder="-999..999"
                            value={valInput}
                            disabled={isAnimating}
                            onChange={(e) => {
                                setValInput(e.target.value);
                                if (statusError) setStatusError(null);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSubmit();
                            }}
                            className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-24 text-center text-white disabled:opacity-50"
                        />
                        {activeTab === 'INSERT' && (
                            <button type="button" onClick={handleInsert} disabled={isAnimating} className="px-4 py-2 bg-fuchsia-600 hover:bg-fuchsia-500 text-white rounded font-bold flex items-center gap-2 disabled:opacity-50"><Plus size={18}/> Insert</button>
                        )}
                        {activeTab === 'SEARCH' && (
                            <button type="button" onClick={handleSearch} disabled={isAnimating} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold flex items-center gap-2 disabled:opacity-50"><Search size={18}/> Search</button>
                        )}
                        {activeTab === 'DELETE' && (
                            <button type="button" onClick={handleDelete} disabled={isAnimating} className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded font-bold flex items-center gap-2 disabled:opacity-50"><Trash2 size={18}/> Delete</button>
                        )}
                    </div>
                    <div className="h-8 w-px bg-slate-700 mx-4 hidden md:block"></div>
                    <button type="button" onClick={reset} className="text-slate-500 hover:text-white text-sm">Reset</button>
                </div>
            </div>
        </div>

        {/* RIGHT: CODE */}
        <div className="lg:col-span-1">
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
                <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
                    <Code2 size={18} className="text-fuchsia-400" />
                    <span className="font-bold text-slate-200">Pseudocode ({activeCodeContext})</span>
                </div>
                <div className="p-4 bg-[#1e1e1e] overflow-x-auto min-h-[400px]">
                    <table className="w-full border-collapse font-mono text-xs md:text-sm">
                        <tbody>
                            {activeCodeSnippet.split('\n').map((line, i) => {
                                const stepContext = isAVLCodeContext(activeStep?.auxiliary?.code)
                                    ? activeStep.auxiliary.code
                                    : activeTab;
                                const isActive =
                                    isAnimating &&
                                    activeStep?.codeLine === i + 1 &&
                                    stepContext === activeCodeContext;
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
