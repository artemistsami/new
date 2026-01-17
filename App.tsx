
import React, { useState, useEffect, useRef } from 'react';
import { INITIAL_QUESTS } from './constants';
import { AppState, ChatMessage, QuestStatus } from './types';
import { getAIResponse } from './services/geminiService';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    currentQuestIndex: 0,
    history: [],
    quests: INITIAL_QUESTS,
    isStarted: false,
  });
  
  const [userInput, setUserInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const currentQuest = state.quests[state.currentQuestIndex];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.history]);

  const handleStart = () => {
    setState(prev => ({
      ...prev,
      isStarted: true,
      history: [{ role: 'ai', text: prev.quests[0].initialPrompt }]
    }));
  };

  const advanceQuest = () => {
    setState(prev => {
      const isLastQuest = prev.currentQuestIndex === prev.quests.length - 1;
      const updatedQuests = [...prev.quests];
      
      updatedQuests[prev.currentQuestIndex].status = QuestStatus.COMPLETED;
      
      if (isLastQuest) {
        return { ...prev, quests: updatedQuests };
      }

      const nextIndex = prev.currentQuestIndex + 1;
      updatedQuests[nextIndex].status = QuestStatus.ACTIVE;

      return {
        ...prev,
        currentQuestIndex: nextIndex,
        quests: updatedQuests,
        history: [{ role: 'ai', text: updatedQuests[nextIndex].initialPrompt }]
      };
    });
    setIsTransitioning(false);
  };

  const handleSendMessage = async () => {
    if (!userInput.trim() || isTyping || isTransitioning) return;

    const newMsg: ChatMessage = { role: 'user', text: userInput };
    const updatedHistory = [...state.history, newMsg];
    
    setState(prev => ({ ...prev, history: updatedHistory }));
    setUserInput('');
    setIsTyping(true);

    const aiResponseText = await getAIResponse(
      userInput, 
      state.history, 
      currentQuest.systemInstruction
    );

    setIsTyping(false);
    setState(prev => ({
      ...prev,
      history: [...prev.history, { role: 'ai', text: aiResponseText }]
    }));

    // Ανίχνευση ολοκλήρωσης μέσω λέξεων-κλειδιών
    const keywords = ['ΥΛΙΚΟ', 'ΑΣΦΑΛΕΙΑ', 'ΚΩΔΙΚΑΣ'];
    const currentKeyword = keywords[state.currentQuestIndex];
    
    if (aiResponseText.toUpperCase().includes(currentKeyword)) {
      setIsTransitioning(true);
      // Καθυστέρηση 3 δευτερολέπτων για να προλάβουν τα παιδιά να διαβάσουν το μήνυμα επιτυχίας
      setTimeout(() => {
        advanceQuest();
      }, 3500);
    }
  };

  if (!state.isStarted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center">
        <div className="glass p-8 rounded-3xl shadow-2xl max-w-2xl transform transition-all hover:scale-105 border-4 border-indigo-200">
          <h1 className="text-4xl md:text-6xl font-bold text-indigo-900 mb-6 drop-shadow-sm">🕵️‍♂️ Κυνήγι Ψηφιακού Θησαυρού</h1>
          <p className="text-xl text-slate-800 mb-8 leading-relaxed font-semibold">
            Καλώς ήρθατε, νεαροί ερευνητές! Ο ψηφιακός κόσμος αντιμετωπίζει προβλήματα και μόνο εσείς μπορείτε να τον βοηθήσετε. 
            Είστε έτοιμοι να λύσετε γρίφους Πληροφορικής;
          </p>
          <button 
            onClick={handleStart}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-10 rounded-full text-2xl shadow-xl transition-all transform hover:scale-110 active:scale-95"
          >
            Ξεκινάμε την Περιπέτεια!
          </button>
        </div>
      </div>
    );
  }

  const isGameWon = state.quests.every(q => q.status === QuestStatus.COMPLETED);

  return (
    <div className="flex flex-col h-screen md:flex-row p-4 gap-4 overflow-hidden">
      {/* Sidebar - Progress */}
      <div className="w-full md:w-1/3 flex flex-col gap-4 overflow-y-auto">
        <div className="glass p-6 rounded-2xl shadow-lg border-t-8 border-indigo-600">
          <h2 className="text-2xl font-bold text-indigo-950 mb-6 flex items-center gap-3 border-b-2 border-indigo-100 pb-2">
            <i className="fas fa-map-marked-alt text-indigo-600"></i> Χάρτης Αποστολών
          </h2>
          <div className="space-y-5">
            {state.quests.map((q, idx) => (
              <div 
                key={q.id} 
                className={`p-5 rounded-2xl border-2 transition-all shadow-sm ${
                  idx === state.currentQuestIndex 
                    ? 'border-indigo-600 bg-white ring-4 ring-indigo-100' 
                    : q.status === QuestStatus.COMPLETED 
                      ? 'border-green-600 bg-green-50' 
                      : 'border-slate-200 bg-slate-50 opacity-60'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className={`font-black text-xl leading-tight ${
                    idx === state.currentQuestIndex ? 'text-indigo-900' : 
                    q.status === QuestStatus.COMPLETED ? 'text-green-900' : 'text-slate-700'
                  }`}>
                    {q.title}
                  </h3>
                  {q.status === QuestStatus.COMPLETED && <i className="fas fa-check-circle text-green-600 text-2xl"></i>}
                  {idx === state.currentQuestIndex && <i className="fas fa-play-circle text-indigo-600 text-2xl animate-pulse"></i>}
                </div>
                <p className={`text-sm font-bold leading-snug ${
                  idx === state.currentQuestIndex ? 'text-indigo-800' : 
                  q.status === QuestStatus.COMPLETED ? 'text-green-800' : 'text-slate-600'
                }`}>
                  {q.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {!isGameWon && (
          <div className="glass p-6 rounded-2xl shadow-md flex-1 border-l-8 border-yellow-500">
            <h3 className="font-black text-indigo-950 mb-3 flex items-center gap-2 text-lg">
              <i className="fas fa-bullseye text-yellow-600"></i> Τρέχων Στόχος:
            </h3>
            <p className="text-slate-900 bg-white/80 p-4 rounded-xl border-2 border-yellow-100 font-bold italic shadow-inner">
              {currentQuest.goal}
            </p>
            {isTransitioning && (
              <div className="mt-4 p-3 bg-green-100 border-2 border-green-500 rounded-xl flex items-center justify-center gap-3 animate-pulse">
                <i className="fas fa-star text-green-600 text-xl"></i>
                <span className="font-black text-green-800 uppercase">Αποστολή Εξετελέσθη!</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Game Area - Chat */}
      <div className="flex-1 flex flex-col glass rounded-3xl shadow-2xl overflow-hidden border-4 border-white/50">
        {isGameWon ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-white/30">
            <div className="relative">
              <i className="fas fa-trophy text-yellow-400 text-9xl mb-6 drop-shadow-xl animate-bounce"></i>
              <i className="fas fa-star text-white absolute top-0 right-0 animate-ping text-4xl"></i>
            </div>
            <h1 className="text-6xl font-black text-indigo-950 mb-6 drop-shadow-md">ΝΙΚΗΤΕΣ!</h1>
            <p className="text-2xl text-slate-900 max-w-lg font-bold leading-relaxed mb-8">
              Βρήκατε τον Μεγάλο Ψηφιακό Θησαυρό! Τώρα είστε επίσημα <span className="text-indigo-700 px-2 py-1 bg-white rounded-lg">Πρωταθλητές Πληροφορικής</span>.
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="bg-indigo-800 text-white px-12 py-4 rounded-full text-2xl font-black hover:bg-indigo-900 transition-all shadow-2xl transform hover:scale-105"
            >
              ΠΑΙΞΕ ΞΑΝΑ
            </button>
          </div>
        ) : (
          <>
            <div className="bg-indigo-800 p-5 text-white flex items-center gap-5 border-b-4 border-indigo-900">
              <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center border-4 border-indigo-400 shadow-inner">
                <i className="fas fa-robot text-3xl text-indigo-700 animate-bounce-slow"></i>
              </div>
              <div>
                <h2 className="font-black text-xl tracking-wide uppercase">Ψηφιακός Μέντορας</h2>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></span>
                  <p className="text-xs text-indigo-100 font-bold uppercase tracking-widest">Συνδεδεμένος</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5 bg-white/40">
              {state.history.map((msg, idx) => (
                <div key={idx} className={`bubble shadow-md font-medium text-lg ${msg.role === 'ai' ? 'bubble-ai border-2 border-slate-100' : 'bubble-user shadow-indigo-200'}`}>
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                </div>
              ))}
              {isTyping && (
                <div className="bubble bubble-ai italic text-slate-600 flex items-center gap-3 font-bold border-2 border-slate-50">
                   Ο Μέντορας γράφει... <i className="fas fa-comment-dots animate-bounce"></i>
                </div>
              )}
              {isTransitioning && (
                <div className="bubble bubble-ai bg-green-50 border-2 border-green-200 text-green-800 font-black italic flex items-center gap-3">
                   Φανταστικά! Προετοιμάζω την επόμενη αποστολή... <i className="fas fa-magic animate-pulse"></i>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-6 bg-white border-t-4 border-indigo-50 flex gap-3 items-center">
              <input
                type="text"
                value={userInput}
                disabled={isTransitioning}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder={isTransitioning ? "Περιμένετε..." : "Γράψε την απάντησή σου εδώ..."}
                className="flex-1 border-4 border-slate-100 rounded-2xl px-6 py-4 focus:outline-none focus:border-indigo-500 text-xl font-bold transition-all placeholder:text-slate-400 shadow-inner disabled:bg-slate-50 disabled:cursor-not-allowed"
              />
              <button 
                onClick={handleSendMessage}
                disabled={isTyping || isTransitioning}
                className="bg-indigo-600 text-white w-16 h-16 rounded-2xl flex items-center justify-center hover:bg-indigo-700 disabled:bg-slate-300 transition-all shadow-xl transform active:scale-90"
              >
                <i className="fas fa-paper-plane text-2xl"></i>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default App;
