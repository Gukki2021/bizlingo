import React, { useState, useEffect } from 'react';
import { Layers, Library, Bookmark, Zap, Share2 } from 'lucide-react';
import { getInitialState, saveTerms, saveSentences, saveProgress, saveDailySet, generateDailySet } from './services/storageService';
import { getDailyRecommendation, generateDailySetContent } from './services/geminiService';
import { AppState, Term, DailySet, Difficulty } from './types';
import DailyView from './components/DailyView';
import LibraryView from './components/LibraryView';
import SavedView from './components/SavedView';

const App: React.FC = () => {
  const [state, setState] = useState<AppState | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const initialState = getInitialState();
    setState({ ...initialState, difficulty: 'basic' });
  }, []);

  useEffect(() => {
    if (state && state.dailySet && !state.dailySet.resource && !isRefreshing) {
       getDailyRecommendation(state.dailySet.topic).then(resource => {
          if (resource && state.dailySet) {
             const updatedDaily = { ...state.dailySet, resource };
             setState(prev => prev ? ({ ...prev, dailySet: updatedDaily }) : null);
             saveDailySet(updatedDaily);
          }
       });
    }
  }, [state?.dailySet?.date, state?.dailySet?.topic]);

  if (!state) return <div className="h-screen w-screen flex items-center justify-center bg-slate-50 text-slate-400">Loading BizLingo...</div>;

  const handleNavChange = (view: AppState['currentView']) => {
    setState(prev => prev ? { ...prev, currentView: view } : null);
  };

  const handleChangeDifficulty = (difficulty: Difficulty) => {
    if (!state) return;
    setState({ ...state, difficulty });
    // Trigger refresh automatically when difficulty changes
    handleRefreshDaily(state.dailySet?.topic || 'General Business', difficulty);
  };

  const toggleSaveTerm = (id: string) => {
    if (!state) return;
    const updatedTerms = state.terms.map(t => t.id === id ? { ...t, saved: !t.saved } : t);
    setState({ ...state, terms: updatedTerms });
    saveTerms(updatedTerms);
  };

  const toggleSaveSentence = (id: string) => {
    if (!state) return;
    const updatedSentences = state.sentences.map(s => s.id === id ? { ...s, saved: !s.saved } : s);
    setState({ ...state, sentences: updatedSentences });
    saveSentences(updatedSentences);
  };

  const handleUnsave = (id: string, type: 'term' | 'sentence') => {
    if (type === 'term') toggleSaveTerm(id);
    else toggleSaveSentence(id);
  };

  const handleRefreshDaily = async (topic: string, difficulty: Difficulty) => {
    if (!state) return;
    setIsRefreshing(true);
    
    try {
      const aiContent = await generateDailySetContent(topic, difficulty);
      
      const newTerms: Term[] = aiContent.terms.map(t => ({
        ...t,
        id: 'gen_t_' + Math.random().toString(36).substr(2, 9),
        saved: false
      }));
      
      const newSentences: any[] = aiContent.sentences.map(s => ({
        ...s,
        id: 'gen_s_' + Math.random().toString(36).substr(2, 9),
        saved: false
      }));

      const updatedTermsLib = [...state.terms, ...newTerms];
      const updatedSentencesLib = [...state.sentences, ...newSentences];

      const today = new Date().toISOString().split('T')[0];
      const dailySet: DailySet = {
        date: today,
        topic: topic,
        difficulty: difficulty,
        items: [...newTerms, ...newSentences].sort(() => 0.5 - Math.random()),
        completed: false,
        resource: undefined
      };

      setState({ 
        ...state, 
        terms: updatedTermsLib, 
        sentences: updatedSentencesLib,
        dailySet: dailySet,
        difficulty
      });
      
      saveTerms(updatedTermsLib);
      saveSentences(updatedSentencesLib);
      saveDailySet(dailySet);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSaveAllDaily = () => {
     if (!state || !state.dailySet) return;
     const dailyTermIds = new Set(state.dailySet.items.filter(i => (i as any).term_en).map(i => i.id));
     const dailySentenceIds = new Set(state.dailySet.items.filter(i => (i as any).content).map(i => i.id));
     const updatedTerms = state.terms.map(t => dailyTermIds.has(t.id) ? { ...t, saved: true } : t);
     const updatedSentences = state.sentences.map(s => dailySentenceIds.has(s.id) ? { ...s, saved: true } : s);
     setState({ ...state, terms: updatedTerms, sentences: updatedSentences });
     saveTerms(updatedTerms);
     saveSentences(updatedSentences);
     alert("Saved items to Library!");
  };

  const handleAddGeneratedTerm = (term: Term) => {
    if (!state) return;
    const updatedTerms = [...state.terms, term];
    setState({ ...state, terms: updatedTerms });
    saveTerms(updatedTerms);
  };

  const completeDaily = () => {
    if (!state || !state.dailySet || state.dailySet.completed) return;
    const today = new Date().toISOString().split('T')[0];
    const newStreak = state.progress.completedDates.includes(today) ? state.progress.streak : state.progress.streak + 1;
    const updatedProgress = { ...state.progress, streak: newStreak, lastCheckIn: today, completedDates: [...state.progress.completedDates, today] };
    const updatedDailySet = { ...state.dailySet, completed: true };
    setState({ ...state, progress: updatedProgress, dailySet: updatedDailySet });
    saveProgress(updatedProgress);
    saveDailySet(updatedDailySet);
  };

  const handleShare = async () => {
    const shareData = { title: 'BizLingo', text: 'Master Business English!', url: window.location.href };
    if (navigator.share) { try { await navigator.share(shareData); } catch (err) {} }
    else { navigator.clipboard.writeText(window.location.href); alert('Copied!'); }
  };

  return (
    <div className="h-screen w-full flex flex-col md:flex-row bg-[#f8fafc] text-slate-800">
      <div className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">B</div>
          <span className="font-bold text-xl tracking-tight">BizLingo</span>
        </div>
        <nav className="space-y-2 flex-1">
          <button onClick={() => handleNavChange('daily')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${state.currentView === 'daily' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-slate-500 hover:bg-slate-50'}`}><Layers size={20} /> Today</button>
          <button onClick={() => handleNavChange('library')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${state.currentView === 'library' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-slate-500 hover:bg-slate-50'}`}><Library size={20} /> Library</button>
          <button onClick={() => handleNavChange('saved')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${state.currentView === 'saved' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-slate-500 hover:bg-slate-50'}`}><Bookmark size={20} /> Saved</button>
        </nav>
        <div className="mt-auto pt-6 border-t border-slate-100 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-indigo-600 font-medium"><Zap size={18} fill="currentColor" /><span>{state.progress.streak} Day Streak</span></div>
          <button onClick={handleShare} className="flex items-center gap-2 text-slate-400 hover:text-indigo-600 transition-colors text-sm font-medium"><Share2 size={16} /> Share App</button>
        </div>
      </div>

      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <div className="md:hidden flex justify-between items-center p-4 bg-white sticky top-0 z-20 border-b border-slate-100">
          <span className="font-bold text-lg tracking-tight">BizLingo</span>
          <div className="flex items-center gap-2">
            <button onClick={handleShare} className="p-2 text-slate-400"><Share2 size={20} /></button>
            <div className="flex items-center gap-1 text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full"><Zap size={14} fill="currentColor" />{state.progress.streak}</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar relative">
          {state.currentView === 'daily' && state.dailySet && (
            <div className="h-full flex flex-col justify-center">
               <DailyView 
                 dailySet={state.dailySet} 
                 difficulty={state.difficulty}
                 onToggleSaveTerm={toggleSaveTerm}
                 onToggleSaveSentence={toggleSaveSentence}
                 onCompleteDaily={completeDaily}
                 onRefreshDaily={handleRefreshDaily}
                 onSaveAllDaily={handleSaveAllDaily}
                 onChangeDifficulty={handleChangeDifficulty}
                 isRefreshing={isRefreshing}
               />
            </div>
          )}
          {state.currentView === 'library' && <LibraryView terms={state.terms} sentences={state.sentences} onAddTerm={handleAddGeneratedTerm} />}
          {state.currentView === 'saved' && <SavedView terms={state.terms} sentences={state.sentences} onUnsave={handleUnsave} />}
        </div>

        <div className="md:hidden bg-white border-t border-slate-200 pb-safe pt-2 px-6 flex justify-between items-center z-30">
           <button onClick={() => handleNavChange('daily')} className={`flex flex-col items-center gap-1 p-3 ${state.currentView === 'daily' ? 'text-indigo-600' : 'text-slate-400'}`}><Layers size={24} /><span className="text-[10px] font-medium">Today</span></button>
           <button onClick={() => handleNavChange('library')} className={`flex flex-col items-center gap-1 p-3 ${state.currentView === 'library' ? 'text-indigo-600' : 'text-slate-400'}`}><Library size={24} /><span className="text-[10px] font-medium">Library</span></button>
           <button onClick={() => handleNavChange('saved')} className={`flex flex-col items-center gap-1 p-3 ${state.currentView === 'saved' ? 'text-indigo-600' : 'text-slate-400'}`}><Bookmark size={24} /><span className="text-[10px] font-medium">Saved</span></button>
        </div>
      </main>
    </div>
  );
};

export default App;
