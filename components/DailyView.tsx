import React, { useState, useEffect, useRef } from 'react';
import { DailySet, Term, Sentence, Difficulty } from '../types';
import TermCard from './TermCard';
import SentenceCard from './SentenceCard';
import { CheckCircle2, RefreshCw, Radio, Headphones, Save, ArrowRight, ArrowLeft, Edit2, Loader2, Youtube, PlayCircle, BarChart2 } from 'lucide-react';

interface DailyViewProps {
  dailySet: DailySet;
  difficulty: Difficulty;
  onToggleSaveTerm: (id: string) => void;
  onToggleSaveSentence: (id: string) => void;
  onCompleteDaily: () => void;
  onRefreshDaily: (topic: string, difficulty: Difficulty) => void;
  onSaveAllDaily: () => void;
  onChangeDifficulty: (diff: Difficulty) => void;
  isRefreshing: boolean;
}

const DailyView: React.FC<DailyViewProps> = ({ 
  dailySet, 
  difficulty,
  onToggleSaveTerm, 
  onToggleSaveSentence, 
  onCompleteDaily,
  onRefreshDaily,
  onSaveAllDaily,
  onChangeDifficulty,
  isRefreshing
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isEditingTopic, setIsEditingTopic] = useState(false);
  const [topicInput, setTopicInput] = useState(dailySet.topic);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTopicInput(dailySet.topic);
    setCurrentIndex(0);
  }, [dailySet]);

  const totalSlides = dailySet.items.length + (dailySet.resource ? 1 : 0) + 1;

  const handleNext = () => {
    if (currentIndex < totalSlides - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleSubmitTopic = () => {
    if (topicInput.trim()) {
      onRefreshDaily(topicInput, difficulty);
      setIsEditingTopic(false);
    } else {
      setIsEditingTopic(false);
    }
  };

  const renderContent = () => {
    if (currentIndex < dailySet.items.length) {
      const item = dailySet.items[currentIndex];
      const isTerm = (item as any).term_en !== undefined;
      return (
        <div className="w-full h-full max-w-sm mx-auto animate-fade-in">
          {isTerm ? (
            <TermCard term={item as Term} onToggleSave={onToggleSaveTerm} />
          ) : (
            <SentenceCard sentence={item as Sentence} onToggleSave={onToggleSaveSentence} />
          )}
        </div>
      );
    }

    if (dailySet.resource && currentIndex === dailySet.items.length) {
      const isVideo = dailySet.resource.type === 'video';
      const bgGradient = isVideo ? 'from-red-600 to-rose-700' : 'from-indigo-600 to-violet-700';
      return (
        <div className="w-full h-full max-w-sm mx-auto animate-fade-in">
             <div className={`bg-gradient-to-br ${bgGradient} text-white rounded-2xl shadow-lg p-8 flex flex-col h-full justify-between relative overflow-hidden`}>
                <div className="absolute top-0 right-0 p-32 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
                <div>
                   <div className="flex items-center gap-2 text-white/80 mb-6 text-sm font-semibold uppercase tracking-wider border border-white/20 inline-flex px-3 py-1 rounded-full w-fit">
                     {isVideo ? <Youtube size={16} /> : <Headphones size={16} />}
                     <span>{isVideo ? 'Video' : 'Podcast'}</span>
                   </div>
                   <h2 className="text-2xl font-bold leading-tight mb-4">{dailySet.resource.title}</h2>
                   <p className="text-white/90 text-sm leading-relaxed line-clamp-4">{dailySet.resource.summary}</p>
                </div>
                <div className="mt-8">
                  <a href={dailySet.resource.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center w-full py-4 bg-white text-slate-900 font-bold rounded-xl hover:bg-slate-50 transition-colors gap-2">
                    <PlayCircle size={20} className={isVideo ? "text-red-600" : "text-indigo-600"} />
                    {isVideo ? 'Watch Now' : 'Listen Now'}
                  </a>
                </div>
             </div>
        </div>
      );
    }

    return (
        <div className="w-full h-full max-w-sm mx-auto flex items-center justify-center animate-fade-in">
           <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl w-full h-full flex flex-col items-center justify-center p-6 text-center">
              {dailySet.completed ? (
                 <>
                   <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4 text-green-600 animate-bounce-short">
                     <CheckCircle2 size={48} />
                   </div>
                   <h3 className="text-2xl font-bold text-slate-800">Mission Complete!</h3>
                   <p className="text-slate-500 mt-2 mb-8">20 items mastered today in {dailySet.topic}.</p>
                   <button onClick={onSaveAllDaily} className="flex items-center gap-2 px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-full font-medium hover:border-indigo-300 hover:text-indigo-600 transition-colors">
                     <Save size={18} /> Save All
                   </button>
                 </>
              ) : (
                 <>
                   <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
                     <CheckCircle2 size={32} />
                   </div>
                   <h3 className="text-xl font-semibold text-slate-700">Finish Session</h3>
                   <button onClick={onCompleteDaily} className="mt-6 bg-indigo-600 text-white px-8 py-3 rounded-full font-medium shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all">
                     Mark Done
                   </button>
                 </>
              )}
           </div>
        </div>
    );
  };

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto w-full relative">
      <div className="px-6 py-4 border-b border-slate-100 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex justify-between items-start mb-2">
           <div>
             <div className="flex items-center gap-2 group cursor-pointer" onClick={() => setIsEditingTopic(true)}>
               {isEditingTopic ? (
                 <input 
                   type="text" 
                   value={topicInput}
                   onChange={(e) => setTopicInput(e.target.value)}
                   className="border-b-2 border-indigo-500 bg-transparent text-xl font-bold text-slate-900 focus:outline-none w-48"
                   autoFocus
                   onBlur={handleSubmitTopic}
                   onKeyDown={(e) => e.key === 'Enter' && handleSubmitTopic()}
                 />
               ) : (
                 <>
                   <h1 className="text-xl font-bold text-slate-900">{dailySet.topic}</h1>
                   <Edit2 size={14} className="text-slate-300 group-hover:text-indigo-500" />
                 </>
               )}
             </div>
             <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Focus Topic</p>
           </div>
           
           <button onClick={() => onRefreshDaily(dailySet.topic, difficulty)} className="p-2 text-slate-400 hover:text-indigo-600 transition-all" title="Refresh Cards">
             {isRefreshing ? <Loader2 size={18} className="animate-spin text-indigo-600" /> : <RefreshCw size={18} />}
           </button>
        </div>

        <div className="flex items-center gap-2 mt-3">
          <button 
            onClick={() => onChangeDifficulty('basic')}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold transition-all ${difficulty === 'basic' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-50 text-slate-400'}`}
          >
            基础 (Basic)
          </button>
          <button 
            onClick={() => onChangeDifficulty('advanced')}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold transition-all ${difficulty === 'advanced' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-50 text-slate-400'}`}
          >
            高阶 (Advanced)
          </button>
        </div>
      </div>

      <div className="flex-grow flex items-center justify-center p-4 relative min-h-[480px]">
        {isRefreshing ? (
           <div className="flex flex-col items-center justify-center text-slate-400 animate-pulse text-center p-8">
              <RefreshCw size={40} className="mb-4 animate-spin text-indigo-200"/>
              <p className="text-sm font-medium">Updating 20 cards for "{dailySet.topic}"...</p>
              <p className="text-xs mt-2 opacity-60">Curating {difficulty} level content</p>
           </div>
        ) : renderContent()}
      </div>

      <div className="px-8 pb-8 pt-2">
         <div className="flex items-center justify-between max-w-sm mx-auto">
            <button onClick={handlePrev} disabled={currentIndex === 0 || isRefreshing} className={`p-4 rounded-full transition-all border ${currentIndex === 0 ? 'border-slate-100 text-slate-200' : 'border-slate-200 text-slate-600 hover:bg-white shadow-sm'}`}>
              <ArrowLeft size={24} />
            </button>
            
            <div className="flex flex-col items-center">
              <div className="text-[10px] font-bold text-slate-300 tracking-[0.2em] mb-1">PROGRESS</div>
              <div className="text-sm font-black text-slate-800">{currentIndex + 1} / {totalSlides}</div>
            </div>

            <button onClick={handleNext} disabled={currentIndex === totalSlides - 1 || isRefreshing} className={`p-4 rounded-full transition-all border ${currentIndex === totalSlides - 1 ? 'border-slate-100 text-slate-200' : 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200 hover:scale-105 active:scale-95'}`}>
              <ArrowRight size={24} />
            </button>
         </div>
      </div>
    </div>
  );
};

export default DailyView;
