"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BookOpen, X, Code2, Activity, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import TreeView from "@/components/Visualization/Tree/TreeView";
import { TreeNodeData, DSAnimationStep } from "@/lib/data-structures/types";
import {
    MAX_WORD_LENGTH,
    generateTrieInsert,
    generateTrieSearch,
    generateTrieStartsWith,
    generateTrieDelete,
} from "@/lib/data-structures/trieLogic";
import { trieSnippets } from "@/lib/data-structures/trieCode";

type TrieTab = 'INSERT' | 'SEARCH' | 'STARTS_WITH' | 'DELETE';

const TrieTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p><strong>Trie (Prefix Tree)</strong> là cấu trúc dữ liệu dạng cây đặc biệt dùng để lưu trữ tập hợp các chuỗi (strings). Mỗi node đại diện cho một ký tự.</p>
    <ul className="list-disc pl-5 mt-2 space-y-1">
        <li><strong>Truy xuất siêu tốc:</strong> Insert, Search, StartsWith và Delete cực nhanh với độ phức tạp <span className="text-amber-400">O(L)</span>, với L là độ dài của chuỗi. Không phụ thuộc vào số lượng chuỗi trong Trie.</li>
        <li><strong>Tính chất:</strong> Gốc (root) rỗng. Đường đi từ gốc đến một node được đánh dấu <code>isEndOfWord</code> sẽ tạo thành 1 chuỗi có nghĩa.</li>
        <li><strong>Xóa &amp; Cắt tỉa (Delete):</strong> Bỏ đánh dấu <code>isEndOfWord</code> và xóa ngược các node lá thừa từ dưới lên, đồng thời giữ nguyên tiền tố chung với các từ khác.</li>
    </ul>
    <p className="mt-2 text-slate-400 italic">Ứng dụng thực tế: Autocomplete (Gợi ý từ khóa), Kiểm tra chính tả (Spell checker), Định tuyến IP...</p>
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
                ? 'border-amber-500 text-amber-400 bg-slate-900/50'
                : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20'
        }`}
    >
        {name}
    </button>
);

export default function TriePage() {
    return (
        <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
            <TrieVisualizer />
        </Suspense>
    );
}

function TrieVisualizer() {
  const [treeData, setTreeData] = useState<TreeNodeData[]>([]);

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const [activeTab, setActiveTab] = useState<TrieTab>('INSERT');
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [activeCode, setActiveCode] = useState(trieSnippets.INSERT);

  const [valInput, setValInput] = useState("");

  const reset = useCallback(() => {
      setTreeData([]);
      setTimeline([]);
      setCurrentStep(0);
      setIsAnimating(false);
  }, []);

  const handleTabChange = (tab: TrieTab) => {
      if (isAnimating) return;
      setActiveTab(tab);
      setActiveCode(trieSnippets[tab]);
  };

  const runAnimation = (generator: Generator<DSAnimationStep>): DSAnimationStep[] => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) steps.push(step);
    if (steps.length === 0) return steps;
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(true);
    return steps;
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
        }, 500);
        return () => clearTimeout(timeoutId);
    }
    return () => clearTimeout(timer);
  }, [isAnimating, currentStep, timeline]);

  const activeStepTree = isAnimating && timeline.length > 0 ? timeline[currentStep]?.treeState : undefined;
  const currentMainTree = activeStepTree ?? treeData;
  const currentMessage =
      timeline.length > 0 ? (timeline[currentStep]?.message ?? "Ready.") : "Ready.";

  const trimmedInput = valInput.trim();

  const handleInsert = () => {
      if (isAnimating || !trimmedInput) return;
      setActiveCode(trieSnippets.INSERT);
      const steps = runAnimation(generateTrieInsert(treeData, trimmedInput));
      const lastStep = steps[steps.length - 1];
      if (lastStep?.auxiliary?.succeeded === true) {
          setValInput("");
      }
  };

  const handleSearch = () => {
      if (isAnimating || !trimmedInput) return;
      setActiveCode(trieSnippets.SEARCH);
      runAnimation(generateTrieSearch(treeData, trimmedInput));
  };

  const handleStartsWith = () => {
      if (isAnimating || !trimmedInput) return;
      setActiveCode(trieSnippets.STARTS_WITH);
      runAnimation(generateTrieStartsWith(treeData, trimmedInput));
  };

  const handleDelete = () => {
      if (isAnimating || !trimmedInput) return;
      setActiveCode(trieSnippets.DELETE);
      const steps = runAnimation(generateTrieDelete(treeData, trimmedInput));
      const lastStep = steps[steps.length - 1];
      if (lastStep?.auxiliary?.succeeded === true) {
          setValInput("");
      }
  };

  const handleSubmit = () => {
      if (activeTab === 'INSERT') handleInsert();
      else if (activeTab === 'SEARCH') handleSearch();
      else if (activeTab === 'STARTS_WITH') handleStartsWith();
      else handleDelete();
  };

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">

      <AnimatePresence>{isTheoryOpen && (<motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={()=>setIsTheoryOpen(false)}><motion.div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-2xl" onClick={(e)=>e.stopPropagation()}><div className="flex justify-between items-center mb-4"><h2 className="text-xl font-bold text-white">Trie Theory</h2><button onClick={()=>setIsTheoryOpen(false)}><X/></button></div><TrieTheory/></motion.div></motion.div>)}</AnimatePresence>

      <div className="w-full max-w-7xl mb-6 flex justify-between items-center">
        <Link href="/" className="flex items-center text-slate-400 hover:text-white gap-2"><ArrowLeft size={20} /> Dashboard</Link>
        <button onClick={() => setIsTheoryOpen(true)} className="p-2 bg-slate-800 rounded-full text-amber-400 hover:text-white"><BookOpen size={20}/></button>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">Trie (Prefix Tree)</h1>
      <p className="text-slate-500 mb-6 text-sm">Cây tiền tố (Sử dụng lưu trữ chuỗi hiệu quả)</p>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 relative overflow-hidden flex flex-col items-center shadow-xl">
                <TreeView nodes={currentMainTree} containerHeight={400} />
            </div>

            {/* STATUS */}
            <div className="bg-slate-900 border-l-4 border-amber-500 p-4 rounded-r-xl shadow-lg flex items-center gap-3">
                <Activity size={18} className="text-amber-400 shrink-0" />
                <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
            </div>

            {/* CONTROLS */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <div className="flex flex-wrap bg-slate-950/50 border-b border-slate-800">
                    <TabBtn name="Insert" isActive={activeTab === 'INSERT'} disabled={isAnimating} onClick={() => handleTabChange('INSERT')} />
                    <TabBtn name="Search" isActive={activeTab === 'SEARCH'} disabled={isAnimating} onClick={() => handleTabChange('SEARCH')} />
                    <TabBtn name="StartsWith" isActive={activeTab === 'STARTS_WITH'} disabled={isAnimating} onClick={() => handleTabChange('STARTS_WITH')} />
                    <TabBtn name="Delete" isActive={activeTab === 'DELETE'} disabled={isAnimating} onClick={() => handleTabChange('DELETE')} />
                </div>
                <div className="p-6 bg-slate-900/50 flex flex-wrap items-center justify-center gap-4 min-h-[100px]">
                    <div className="flex items-center gap-3">
                        <input
                            type="text"
                            maxLength={MAX_WORD_LENGTH}
                            placeholder={activeTab === 'STARTS_WITH' ? "Prefix (e.g. ca)" : "Word (e.g. cat)"}
                            value={valInput}
                            onChange={(e) => setValInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSubmit();
                            }}
                            className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-40 text-center text-white"
                        />

                        {activeTab === 'INSERT' && (
                            <button onClick={handleInsert} disabled={isAnimating || !trimmedInput} className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded font-bold flex items-center gap-2 disabled:opacity-50"><Plus size={18}/> Insert</button>
                        )}
                        {activeTab === 'SEARCH' && (
                            <button onClick={handleSearch} disabled={isAnimating || !trimmedInput} className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold flex items-center gap-2 disabled:opacity-50"><Search size={18}/> Search</button>
                        )}
                        {activeTab === 'STARTS_WITH' && (
                            <button onClick={handleStartsWith} disabled={isAnimating || !trimmedInput} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold flex items-center gap-2 disabled:opacity-50"><Sparkles size={18}/> StartsWith</button>
                        )}
                        {activeTab === 'DELETE' && (
                            <button onClick={handleDelete} disabled={isAnimating || !trimmedInput} className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white rounded font-bold flex items-center gap-2 disabled:opacity-50"><Trash2 size={18}/> Delete</button>
                        )}
                    </div>
                    <div className="h-8 w-px bg-slate-700 mx-4 hidden md:block"></div>
                    <button onClick={reset} className="text-slate-500 hover:text-white text-sm">Reset</button>
                </div>
            </div>
        </div>

        {/* RIGHT: CODE */}
        <div className="lg:col-span-1">
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
                <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
                    <Code2 size={18} className="text-amber-400" />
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
