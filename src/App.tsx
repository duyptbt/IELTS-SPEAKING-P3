import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  History, 
  MessageSquare, 
  Sparkles, 
  CheckCircle2, 
  Lightbulb, 
  BookOpen,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { cn } from './lib/utils';

// --- Types ---
interface ModelAnswer {
  question: string;
  answer: string;
  keyVocabulary: { word: string; meaning: string }[];
  structure: string[];
  bandScore: string;
}

// --- Constants ---
const STRATEGY_STEPS = [
  {
    title: "Direct Answer",
    description: "State clearly that things have changed significantly.",
    example: "Well, there's no doubt that [topic] has undergone a massive transformation..."
  },
  {
    title: "The Past",
    description: "Describe how things used to be, using past tenses.",
    example: "In the past, people used to [action] because [reason]..."
  },
  {
    title: "The Present",
    description: "Contrast with the current situation using connectors.",
    example: "However, nowadays, with the advent of [technology/trend], we see a shift towards..."
  },
  {
    title: "Reason/Result",
    description: "Explain why the change happened or its impact.",
    example: "This is primarily due to the fact that... which has led to..."
  }
];

const USEFUL_PHRASES = [
  // Band 5
  { 
    phrase: "In the past...", 
    category: "Past", 
    band: "5",
    explanation: "Simple, clear time marker for basic past descriptions."
  },
  { 
    phrase: "Now...", 
    category: "Present", 
    band: "5",
    explanation: "Direct and easy way to transition to the present."
  },
  { 
    phrase: "It is different because...", 
    category: "Reason", 
    band: "5",
    explanation: "Basic structure to introduce a reason for change."
  },
  { 
    phrase: "Compared to before...", 
    category: "Comparison", 
    band: "5",
    explanation: "Simple comparison phrase for Band 5 level."
  },
  { 
    phrase: "Before, people...", 
    category: "Past", 
    band: "5",
    explanation: "Clear subject-verb structure for past habits."
  },
  { 
    phrase: "At the moment...", 
    category: "Present", 
    band: "5",
    explanation: "Common phrase for the current situation."
  },
  
  // Band 6
  { 
    phrase: "Nowadays...", 
    category: "Present", 
    band: "6",
    explanation: "More natural than 'Now' for general current trends."
  },
  { 
    phrase: "This is because of...", 
    category: "Reason", 
    band: "6",
    explanation: "Standard way to link a result to a cause."
  },
  { 
    phrase: "Back then...", 
    category: "Past", 
    band: "6",
    explanation: "Informal but effective way to refer to a specific past period."
  },
  { 
    phrase: "A lot has changed...", 
    category: "Change", 
    band: "6",
    explanation: "Good summary phrase for a 'change' question."
  },
  { 
    phrase: "In recent years...", 
    category: "Present", 
    band: "6",
    explanation: "Shows ability to refer to a period leading up to the present."
  },
  { 
    phrase: "Unlike in the past...", 
    category: "Comparison", 
    band: "6",
    explanation: "Clear contrast marker for intermediate levels."
  },

  // Band 7
  { 
    phrase: "In stark contrast to...", 
    category: "Comparison", 
    band: "7",
    explanation: "Stronger, more academic way to show difference."
  },
  { 
    phrase: "A significant shift has occurred...", 
    category: "Change", 
    band: "7",
    explanation: "Uses more precise vocabulary ('significant', 'shift')."
  },
  { 
    phrase: "Back in the day...", 
    category: "Past", 
    band: "7",
    explanation: "Idiomatic expression that sounds more natural."
  },
  { 
    phrase: "In this day and age...", 
    category: "Present", 
    band: "7",
    explanation: "Sophisticated synonym for 'nowadays'."
  },
  { 
    phrase: "Previously, it was common to...", 
    category: "Past", 
    band: "7",
    explanation: "Uses 'previously' and 'common to' for better flow."
  },
  { 
    phrase: "The primary reason for this is...", 
    category: "Reason", 
    band: "7",
    explanation: "More formal way to introduce a cause."
  },

  // Band 8
  { 
    phrase: "With the advent of...", 
    category: "Reason", 
    band: "8",
    explanation: "High-level way to introduce a technological or social cause."
  },
  { 
    phrase: "It used to be the case that...", 
    category: "Past", 
    band: "8",
    explanation: "Complex grammatical structure for past states."
  },
  { 
    phrase: "A paradigm shift has taken place...", 
    category: "Change", 
    band: "8",
    explanation: "Advanced academic phrase for a major change."
  },
  { 
    phrase: "A noticeable departure from...", 
    category: "Comparison", 
    band: "8",
    explanation: "Precise way to describe a change in direction or style."
  },
  { 
    phrase: "This transition is primarily attributable to...", 
    category: "Reason", 
    band: "8",
    explanation: "Formal, high-level causal linking."
  },
  { 
    phrase: "The landscape has been revolutionized by...", 
    category: "Change", 
    band: "8",
    explanation: "Metaphorical and sophisticated vocabulary."
  },
];

const SAMPLE_QUESTIONS = [
  "How has the way people enjoy water activities changed compared to the past?",
  "How has the way people communicate changed over the last 20 years?",
  "How have people's diets changed compared to their grandparents' generation?",
  "How has the way children play changed since you were young?"
];

const PREDEFINED_ANSWERS: Record<string, ModelAnswer> = {
  "How has the way people enjoy water activities changed compared to the past?": {
    question: "How has the way people enjoy water activities changed compared to the past?",
    answer: "I think water activities have changed a lot. In the past, people just went swimming in rivers or did some fishing. It was very simple. But now, we have many new things. People like jet skiing and diving. This is because we have better technology and more money to spend on holidays. So, it is very different now.",
    keyVocabulary: [
      { word: "Changed a lot", meaning: "A simple way to say something is different." },
      { word: "Simple", meaning: "Easy to understand or do; not complicated." },
      { word: "Better technology", meaning: "Improved machines or equipment." },
      { word: "Holidays", meaning: "A period of time when you do not go to work or school." }
    ],
    structure: ["Direct Answer", "The Past", "The Present", "Reason/Result"],
    bandScore: "5.0"
  },
  "How has the way people communicate changed over the last 20 years?": {
    question: "How has the way people communicate changed over the last 20 years?",
    answer: "Communication has changed significantly in the last 20 years. Before, people used to write letters or use landline phones. It was a bit slow to talk to friends. However, today everyone has a smartphone. We use apps like WhatsApp to send messages instantly. I think this happened because of the internet. It makes our lives much easier and faster than before.",
    keyVocabulary: [
      { word: "Significantly", meaning: "In a sufficiently great or important way as to be worthy of attention." },
      { word: "Landline phones", meaning: "A phone that uses a metal wire or optical fiber telephone line for transmission." },
      { word: "Instantly", meaning: "At once; immediately." },
      { word: "Internet", meaning: "A global computer network providing a variety of information and communication facilities." }
    ],
    structure: ["Direct Answer", "The Past", "The Present", "Reason/Result"],
    bandScore: "6.0"
  },
  "How have people's diets changed compared to their grandparents' generation?": {
    question: "How have people's diets changed compared to their grandparents' generation?",
    answer: "There has been a **notable shift** in dietary habits compared to our grandparents' era. In the past, people typically consumed **locally grown**, seasonal food and most meals were prepared at home. In contrast, the modern diet is characterized by a high consumption of **processed foods** and international dishes. This change is largely due to **globalization** and the fast-paced nature of modern life, which often leads people to choose **convenience over nutrition**.",
    keyVocabulary: [
      { word: "Notable shift", meaning: "A clear and important change." },
      { word: "Dietary habits", meaning: "The typical choices of food that a person makes." },
      { word: "Locally grown", meaning: "Food produced near where it is consumed." },
      { word: "Processed foods", meaning: "Food that has been changed from its natural state." },
      { word: "Globalization", meaning: "The process by which businesses or other organizations develop international influence." }
    ],
    structure: ["Direct Answer", "The Past", "The Present", "Reason/Result"],
    bandScore: "7.0"
  },
  "How has the way children play changed since you were young?": {
    question: "How has the way children play changed since you were young?",
    answer: "There has been a **profound shift** in the nature of children's play since my own childhood. When I was younger, play was predominantly **unstructured and outdoor-based**; we spent most of our time exploring the neighborhood. Conversely, children today are often **engrossed** in digital environments and virtual games. This transition is primarily attributable to the **ubiquity** of technology and heightened safety concerns, which have unfortunately fostered a more **sedentary** lifestyle among the youth.",
    keyVocabulary: [
      { word: "Profound shift", meaning: "A very great or intense change." },
      { word: "Predominantly", meaning: "Mainly; for the most part." },
      { word: "Engrossed", meaning: "Having all one's attention or interest absorbed." },
      { word: "Ubiquity", meaning: "The state of being everywhere at once." },
      { word: "Sedentary", meaning: "Spending much time seated; somewhat inactive." }
    ],
    structure: ["Direct Answer", "The Past", "The Present", "Reason/Result"],
    bandScore: "8.0"
  }
};

// --- App Component ---
export default function App() {
  const [question, setQuestion] = useState(SAMPLE_QUESTIONS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [modelAnswer, setModelAnswer] = useState<ModelAnswer | null>(PREDEFINED_ANSWERS[SAMPLE_QUESTIONS[0]]);
  const [error, setError] = useState<string | null>(null);
  const [activeBand, setActiveBand] = useState("8");

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  const generateModelAnswer = async (q: string) => {
    // Check if we have a predefined answer first
    if (PREDEFINED_ANSWERS[q]) {
      setModelAnswer(PREDEFINED_ANSWERS[q]);
      return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Act as an IELTS expert. Generate a Band 8.0 model answer for this Speaking Part 3 "Change" question: "${q}". 
        The answer should follow the structure: Direct Answer -> Past -> Present -> Reason/Result.
        Provide the response in JSON format with the following structure:
        {
          "question": "string",
          "answer": "string (markdown)",
          "keyVocabulary": [{"word": "string", "meaning": "string"}],
          "structure": ["string"],
          "bandScore": "8.0"
        }`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              answer: { type: Type.STRING },
              keyVocabulary: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    meaning: { type: Type.STRING }
                  }
                }
              },
              structure: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              bandScore: { type: Type.STRING }
            }
          }
        }
      });

      const data = JSON.parse(response.text || '{}');
      setModelAnswer(data);
    } catch (err) {
      setError("Failed to generate model answer. Please try again.");
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <History size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Change Over Time</h1>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Speaking Part 3 Strategy</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="space-y-12">
          {/* Hero Section */}
          <section className="text-center space-y-4 max-w-2xl mx-auto">
            <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">
              Mastering the <span className="text-indigo-600">"Change"</span> Question
            </h2>
            <p className="text-lg text-slate-600 leading-relaxed">
              In Part 3, examiners love asking how things have evolved. To score high, you need a clear structure that contrasts the past with the present.
            </p>
          </section>

          {/* Strategy Grid */}
          <section className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {STRATEGY_STEPS.map((step, idx) => (
              <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow group">
                <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center font-bold mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  {idx + 1}
                </div>
                <h3 className="font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-sm text-slate-500 mb-4">{step.description}</p>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 italic text-xs text-slate-600">
                  "{step.example}"
                </div>
              </div>
            ))}
          </section>

          {/* Vocabulary Section */}
          <section className="bg-indigo-900 rounded-3xl p-8 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <BookOpen size={120} />
            </div>
            <div className="relative z-10 space-y-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <h3 className="text-2xl font-bold flex items-center gap-2">
                  <Sparkles className="text-indigo-300" />
                  Essential Vocabulary
                </h3>
                
                <div className="flex bg-white/10 p-1 rounded-xl backdrop-blur-sm border border-white/10">
                  {["5", "6", "7", "8"].map((b) => (
                    <button
                      key={b}
                      onClick={() => setActiveBand(b)}
                      className={cn(
                        "px-4 py-2 rounded-lg text-sm font-bold transition-all",
                        activeBand === b 
                          ? "bg-indigo-600 text-white shadow-lg" 
                          : "text-indigo-200 hover:text-white hover:bg-white/5"
                      )}
                    >
                      Band {b}
                    </button>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeBand}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className="grid gap-8"
                >
                  {["Past", "Present", "Comparison", "Change", "Reason"].map((cat) => {
                    const phrases = USEFUL_PHRASES.filter(p => p.band === activeBand && p.category === cat);
                    if (phrases.length === 0) return null;

                    return (
                      <div key={cat} className="space-y-4">
                        <h4 className="text-[10px] uppercase tracking-[0.2em] text-indigo-300 font-black flex items-center gap-2">
                          <span className="w-8 h-[1px] bg-indigo-500/50" />
                          {cat}
                        </h4>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {phrases.map((item, idx) => (
                            <div 
                              key={idx} 
                              className="bg-white/5 backdrop-blur-sm p-4 rounded-xl border border-white/10 hover:bg-white/10 transition-all hover:scale-[1.02] cursor-default group"
                            >
                              <p className="font-mono text-sm leading-relaxed mb-2">{item.phrase}</p>
                              <p className="text-[10px] text-indigo-300/70 leading-relaxed italic group-hover:text-indigo-200 transition-colors">
                                {item.explanation}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* Example Section */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-bold text-slate-900">Model Answer Generator</h3>
              <div className="flex gap-2 overflow-x-auto pb-2 max-w-full">
                {SAMPLE_QUESTIONS.map((q, i) => (
                  <button 
                    key={i}
                    onClick={() => {
                      setQuestion(q);
                      generateModelAnswer(q);
                    }}
                    className={cn(
                      "whitespace-nowrap px-4 py-2 rounded-full border text-sm font-medium transition-all flex items-center gap-2",
                      question === q 
                        ? "bg-indigo-600 border-indigo-600 text-white" 
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-600 hover:text-indigo-600"
                    )}
                  >
                    Band {5 + i}.0
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <MessageSquare className="text-indigo-600" />
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-700">{question}</span>
                    {modelAnswer && (
                      <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">
                        Target Score: Band {modelAnswer.bandScore}
                      </span>
                    )}
                  </div>
                </div>
                <button 
                  onClick={() => generateModelAnswer(question)}
                  disabled={isGenerating}
                  className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors disabled:opacity-50"
                >
                  <RefreshCw size={20} className={cn(isGenerating && "animate-spin")} />
                </button>
              </div>
              
              <div className="p-8 min-h-[300px]">
                {isGenerating ? (
                  <div className="flex flex-col items-center justify-center h-full space-y-4 py-12">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                    <p className="text-sm text-slate-500 font-medium">Crafting a Band 9 answer...</p>
                  </div>
                ) : modelAnswer ? (
                  <div className="grid lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-6">
                      <div className="prose prose-slate max-w-none">
                        <ReactMarkdown>{modelAnswer.answer}</ReactMarkdown>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-4">
                        {modelAnswer.structure.map((s, i) => (
                          <span key={i} className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-full border border-indigo-100">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-6">
                      <h4 className="font-bold text-sm uppercase tracking-wider text-slate-400 flex items-center gap-2">
                        <Lightbulb size={16} />
                        Key Vocabulary
                      </h4>
                      <div className="space-y-4">
                        {modelAnswer.keyVocabulary.map((v, i) => (
                          <div key={i} className="group">
                            <p className="font-bold text-indigo-600 group-hover:translate-x-1 transition-transform">{v.word}</p>
                            <p className="text-xs text-slate-500 leading-relaxed">{v.meaning}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                      <BookOpen size={32} />
                    </div>
                    <div>
                      <p className="text-slate-900 font-bold">No model answer loaded</p>
                      <p className="text-sm text-slate-500">Select a question above to see a perfect response.</p>
                    </div>
                    <button 
                      onClick={() => generateModelAnswer(question)}
                      className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                    >
                      Generate Now
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-slate-200 text-center space-y-4">
        <p className="text-sm text-slate-400 font-medium">© 2026 Change Over Time • Powered by Gemini AI</p>
        <div className="flex items-center justify-center gap-6">
          <a href="#" className="text-xs font-bold text-slate-400 hover:text-indigo-600 transition-colors uppercase tracking-widest">Privacy</a>
          <a href="#" className="text-xs font-bold text-slate-400 hover:text-indigo-600 transition-colors uppercase tracking-widest">Terms</a>
          <a href="#" className="text-xs font-bold text-slate-400 hover:text-indigo-600 transition-colors uppercase tracking-widest">Contact</a>
        </div>
      </footer>

      {/* Error Toast */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-red-600 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 z-[100]"
          >
            <span className="font-bold">Error:</span>
            <span className="text-sm">{error}</span>
            <button onClick={() => setError(null)} className="p-1 hover:bg-white/20 rounded">
              <ChevronRight size={16} className="rotate-90" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
