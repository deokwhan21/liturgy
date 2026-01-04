
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, Calendar, Info, RefreshCw, Bookmark, Sparkles, Key, CheckCircle2, AlertCircle, Github, HelpCircle, X, ExternalLink, Globe, Layout, Monitor, ArrowRight, ArrowLeft, ArrowUp, ArrowDown, Copy, Check } from 'lucide-react';
import { LiturgicalColor, LiturgicalDay, SearchParams } from './types';
import { getDateFromWeek, getLiturgicalDay } from './lib/liturgicalUtils';
import { getLiturgicalReflection } from './services/geminiService';

const COLOR_MAP: Record<LiturgicalColor, { bg: string, text: string, label: string, desc: string }> = {
  [LiturgicalColor.PURPLE]: { 
    bg: 'bg-purple-800', 
    text: 'text-white', 
    label: '보라색 (Purple)', 
    desc: '기다림, 회개, 엄숙함을 상징합니다. (대림절, 사순절)' 
  },
  [LiturgicalColor.WHITE]: { 
    bg: 'bg-slate-100', 
    text: 'text-slate-800', 
    label: '흰색 (White)', 
    desc: '성결, 기쁨, 그리스도의 영광을 상징합니다. (성탄절, 부활절)' 
  },
  [LiturgicalColor.GREEN]: { 
    bg: 'bg-emerald-700', 
    text: 'text-white', 
    label: '초록색 (Green)', 
    desc: '성장, 희망, 생명을 상징합니다. (성령강림 후 평주일)' 
  },
  [LiturgicalColor.RED]: { 
    bg: 'bg-rose-800', 
    text: 'text-white', 
    label: '빨간색 (Red)', 
    desc: '성령, 열정, 순교의 피를 상징합니다. (성령강림주일, 종교개혁주일)' 
  },
  [LiturgicalColor.BLACK]: { 
    bg: 'bg-slate-900', 
    text: 'text-white', 
    label: '검정색 (Black)', 
    desc: '죽음, 깊은 애도를 상징합니다. (성금요일)' 
  },
  [LiturgicalColor.GOLD]: { 
    bg: 'bg-amber-400', 
    text: 'text-slate-900', 
    label: '금색 (Gold)', 
    desc: '최고의 기쁨과 영광을 상징합니다. (부활절 특별 찬양 등)' 
  },
};

const App: React.FC = () => {
  const [params, setParams] = useState<SearchParams>(() => {
    const now = new Date();
    const day = now.getDate();
    const week = Math.ceil(day / 7);
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      week: week > 5 ? 5 : week,
    };
  });

  const [reflection, setReflection] = useState<string>('');
  const [loadingReflection, setLoadingReflection] = useState<boolean>(false);
  const [isAiStudio, setIsAiStudio] = useState<boolean>(false);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keyboard Shortcuts for macOS
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setParams(prev => ({ ...prev, week: prev.week < 5 ? prev.week + 1 : 1 }));
      } else if (e.key === 'ArrowLeft') {
        setParams(prev => ({ ...prev, week: prev.week > 1 ? prev.week - 1 : 5 }));
      } else if (e.key === 'ArrowUp') {
        setParams(prev => ({ ...prev, month: prev.month < 12 ? prev.month + 1 : 1 }));
      } else if (e.key === 'ArrowDown') {
        setParams(prev => ({ ...prev, month: prev.month > 1 ? prev.month - 1 : 12 }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const checkEnv = async () => {
      // Improved environment detection
      const isInternal = 
        window.location.hostname.includes('aistudio.google.com') || 
        window.location.hostname.includes('web-container') ||
        !!window.aistudio;
      
      setIsAiStudio(isInternal);
      
      if (isInternal && window.aistudio?.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setIsAuthorized(hasKey);
      } else {
        setIsAuthorized(true); 
      }
    };
    checkEnv();
  }, []);

  const result = useMemo(() => {
    const date = getDateFromWeek(params.year, params.month, params.week);
    return getLiturgicalDay(date);
  }, [params]);

  useEffect(() => {
    setReflection('');
    setError(null);
  }, [result]);

  const copyUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fetchReflection = async () => {
    if (!result) return;
    setLoadingReflection(true);
    setError(null);
    try {
      const aiReflection = await getLiturgicalReflection(result.name, result.season, result.color);
      setReflection(aiReflection || '');
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("not found") || err.message?.includes("API_KEY")) {
        if (isAiStudio) {
          setError("API 키 승인이 필요합니다.");
          setIsAuthorized(false);
          await window.aistudio.openSelectKey();
        } else {
          setError("Vercel 환경 변수(API_KEY) 설정이 필요합니다.");
        }
      } else {
        setError("AI 묵상을 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setLoadingReflection(false);
    }
  };

  const updateParam = (key: keyof SearchParams, value: string) => {
    setParams(prev => ({ ...prev, [key]: parseInt(value) || 0 }));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center p-4 md:p-12 pb-safe">
      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl p-8 md:p-12 relative overflow-y-auto max-h-[90vh]">
            <button onClick={() => setShowHelp(false)} className="absolute top-8 right-8 p-2 hover:bg-slate-100 rounded-full transition-colors">
              <X size={24} className="text-slate-400" />
            </button>
            
            <div className="flex items-center gap-4 mb-10">
              <div className="p-4 bg-indigo-100 rounded-[1.5rem] text-indigo-600">
                <Monitor size={32} />
              </div>
              <div>
                <h3 className="text-3xl font-black text-slate-900 leading-tight">MacBook 활용 가이드</h3>
                <p className="text-base text-slate-400 font-bold">환경 구분 및 독(Dock) 추가</p>
              </div>
            </div>
            
            <div className="space-y-10">
              <section className="space-y-4">
                <h4 className="font-black text-xl text-slate-800 flex items-center gap-2 border-b pb-2">
                  <Sparkles size={20} className="text-indigo-500" />
                  'AI Studio'라고 뜨는 이유?
                </h4>
                <p className="text-sm text-slate-600 leading-relaxed font-bold">
                  지금 보고 계신 화면은 코드를 편집하는 <span className="text-indigo-600 underline">개발 도구 내부</span>입니다. <br/>
                  실제 배포된 사이트(Vercel 주소)로 접속하면 <span className="text-emerald-600">"Vercel 라이브"</span>로 상태가 변경됩니다.
                </p>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                  <p className="text-xs font-mono text-slate-500 truncate mr-2">{window.location.href}</p>
                  <button onClick={copyUrl} className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-white border rounded-lg text-[11px] font-black hover:bg-slate-50 active:scale-95 transition-all">
                    {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    {copied ? '복사됨' : '주소 복사'}
                  </button>
                </div>
              </section>

              <section className="space-y-4">
                <h4 className="font-black text-xl text-slate-800 flex items-center gap-2 border-b pb-2">
                  <ExternalLink size={20} className="text-indigo-500" />
                  독(Dock)에 추가 (바탕화면 앱처럼 사용)
                </h4>
                <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                   <p className="text-xs text-slate-600 mb-4 font-bold">
                     배포된 진짜 주소(Vercel 주소)를 Safari에서 연 뒤:
                   </p>
                   <ol className="text-sm text-slate-700 space-y-3 font-bold">
                    <li className="flex gap-3"><span className="text-indigo-600">1.</span> 상단 메뉴 바에서 <b>[파일]</b> 클릭</li>
                    <li className="flex gap-3"><span className="text-indigo-600">2.</span> <b>[독(Dock)에 추가...]</b> 선택</li>
                    <li className="flex gap-3"><span className="text-indigo-600">3.</span> '교회력 가이드' 이름으로 추가</li>
                   </ol>
                </div>
              </section>
            </div>

            <button 
              onClick={() => setShowHelp(false)}
              className="w-full mt-12 py-5 bg-slate-900 text-white rounded-2xl font-black text-lg transition-transform active:scale-95 shadow-xl shadow-slate-200"
            >
              내용 확인 완료
            </button>
          </div>
        </div>
      )}

      <header className="w-full max-w-5xl mb-12 text-center relative px-4 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="text-left">
          <h1 className="text-4xl md:text-6xl font-black text-slate-900 mb-2 tracking-tighter flex items-center gap-4">
            <Calendar className="text-indigo-600 w-12 h-12" />
            교회력 가이드
          </h1>
          <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-sm">Protestant Liturgical Calendar for MacBook</p>
        </div>
        
        <div className="flex items-center gap-3">
           <button 
            onClick={() => setShowHelp(true)}
            className="p-4 bg-white shadow-xl border border-slate-200 rounded-[1.5rem] text-slate-400 hover:text-indigo-600 transition-all hover:scale-110 active:scale-95 flex items-center gap-2"
          >
            <Monitor size={20} />
            <span className="font-black text-xs hidden sm:inline">Mac 설정 및 환경 확인</span>
          </button>
        </div>
      </header>

      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 px-4">
        <section className="lg:col-span-4 space-y-6">
          {/* Status Card */}
          <div className="p-8 rounded-[2.5rem] border transition-all duration-500 bg-white shadow-xl shadow-slate-200/50 border-slate-200">
            <div className="flex items-center justify-between mb-6">
               <h2 className="text-xs font-black text-slate-800 flex items-center gap-2 uppercase tracking-widest">
                {isAiStudio ? <Sparkles size={16} className="text-indigo-500" /> : <Globe size={16} className="text-emerald-500" />}
                {isAiStudio ? 'AI Studio (미리보기)' : 'Vercel 라이브 (운영중)'}
              </h2>
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black ${isAuthorized ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                <div className={`w-1.5 h-1.5 rounded-full ${isAuthorized ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></div>
                {isAuthorized ? '연결됨' : '설정필요'}
              </div>
            </div>
            
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border transition-all ${isAiStudio ? 'bg-indigo-50/50 border-indigo-100' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <p className={`text-[11px] font-black uppercase tracking-widest mb-2 ${isAiStudio ? 'text-indigo-400' : 'text-emerald-400'}`}>Current Environment</p>
                <p className="text-xs text-slate-600 font-bold leading-relaxed">
                  {isAiStudio 
                    ? '개발 도구 내부 화면입니다. 실제 배포된 주소로 접속하면 "Vercel 라이브"가 활성화됩니다.' 
                    : '정상 배포된 운영 서버에서 실행 중입니다. 독(Dock)에 추가하여 사용하세요.'}
                </p>
              </div>
              
              {!isAiStudio && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between group cursor-pointer" onClick={copyUrl}>
                  <div className="truncate mr-4">
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-tighter">Live URL</p>
                    <p className="text-xs text-indigo-600 font-bold truncate underline decoration-indigo-200">{window.location.hostname}</p>
                  </div>
                  {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} className="text-slate-300 group-hover:text-indigo-400 transition-colors" />}
                </div>
              )}
            </div>
          </div>

          {/* Search Card */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-200">
            <h2 className="text-xl font-black mb-8 text-slate-800 flex items-center gap-3">
              <Search size={24} className="text-indigo-500" />
              날짜 퀵 검색
            </h2>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 text-center">Year</label>
                  <input 
                    type="number" 
                    value={params.year}
                    onChange={(e) => updateParam('year', e.target.value)}
                    className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 outline-none font-black text-lg text-center transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 text-center">Month</label>
                  <select 
                    value={params.month}
                    onChange={(e) => updateParam('month', e.target.value)}
                    className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 outline-none font-black text-lg appearance-none text-center transition-all cursor-pointer"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                      <option key={m} value={m}>{m}월</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 text-center">Week of Month</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map(w => (
                    <button
                      key={w}
                      onClick={() => setParams(prev => ({ ...prev, week: w }))}
                      className={`flex-1 py-3 rounded-xl font-black text-sm transition-all ${params.week === w ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 scale-105' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                    >
                      {w}주
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between text-slate-400">
               <span className="text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5"><ArrowRight size={12} /> Keyboard Controls</span>
               <div className="flex gap-1">
                 <kbd className="px-1.5 py-0.5 bg-slate-50 border rounded text-[8px] tracking-tighter">↑↓ 월</kbd>
                 <kbd className="px-1.5 py-0.5 bg-slate-50 border rounded text-[8px] tracking-tighter">←→ 주</kbd>
               </div>
            </div>
          </div>
        </section>

        {/* Display Section */}
        <section className="lg:col-span-8 space-y-8">
          {result && (
            <div className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200/60 border border-slate-200 overflow-hidden">
              <div className={`p-10 md:p-16 ${COLOR_MAP[result.color].bg} ${COLOR_MAP[result.color].text} min-h-[300px] flex flex-col justify-end relative overflow-hidden transition-all duration-700`}>
                <Bookmark className="absolute -top-12 -right-12 w-80 h-80 opacity-10 rotate-12 pointer-events-none" />
                <div className="relative z-10 max-w-2xl">
                  <span className="px-4 py-1.5 rounded-full bg-black/10 text-[11px] font-black uppercase tracking-[0.3em] mb-6 inline-block border border-white/10 backdrop-blur-md">
                    Church Calendar Context
                  </span>
                  <h3 className="text-5xl md:text-7xl font-black tracking-tighter leading-[0.9] mb-8">
                    {result.name}
                  </h3>
                  <div className="flex flex-wrap gap-4 text-base font-bold">
                    <div className="flex items-center gap-3 bg-white/10 px-5 py-2.5 rounded-2xl backdrop-blur-sm border border-white/5">
                      <Calendar size={22} /> 
                      {result.date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' })}
                    </div>
                    <div className="flex items-center gap-3 bg-white/10 px-5 py-2.5 rounded-2xl backdrop-blur-sm border border-white/5">
                      <Info size={22} /> 
                      {COLOR_MAP[result.color].label}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-8 md:p-16 space-y-16">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 group transition-all hover:bg-white hover:shadow-xl hover:shadow-slate-100">
                    <p className="text-[11px] font-black text-slate-400 uppercase mb-3 tracking-[0.2em]">현재 절기</p>
                    <p className="text-3xl font-black text-slate-800">{result.season}</p>
                  </div>
                  <div className="p-8 bg-indigo-50/50 rounded-[2.5rem] border border-indigo-100/50 group transition-all hover:bg-white hover:shadow-xl hover:shadow-indigo-50">
                    <p className="text-[11px] font-black text-indigo-400 uppercase mb-3 tracking-[0.2em]">스톨 컬러 의미</p>
                    <p className="text-xl font-bold text-indigo-900 leading-snug">{COLOR_MAP[result.color].desc}</p>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-3 h-10 bg-indigo-600 rounded-full"></div>
                      <h4 className="text-3xl font-black text-slate-800 tracking-tight">영적 묵상 가이드</h4>
                    </div>
                  </div>
                  
                  <div className="bg-slate-50 p-10 md:p-16 rounded-[4rem] border border-slate-100 min-h-[260px] flex flex-col items-center justify-center text-center relative overflow-hidden transition-all duration-500">
                    {loadingReflection ? (
                      <div className="w-full space-y-6 animate-pulse">
                        <div className="h-6 bg-slate-200 rounded-full w-full"></div>
                        <div className="h-6 bg-slate-200 rounded-full w-11/12 mx-auto"></div>
                        <div className="h-6 bg-slate-200 rounded-full w-4/5 mx-auto"></div>
                        <div className="flex items-center justify-center gap-2 mt-8 text-indigo-400">
                           <Sparkles size={20} className="animate-spin" />
                           <span className="text-[10px] font-black uppercase tracking-[0.3em]">Gemini is Thinking...</span>
                        </div>
                      </div>
                    ) : reflection ? (
                      <div className="text-left prose prose-slate max-w-none text-slate-600 text-xl font-medium leading-[1.8] whitespace-pre-wrap animate-in fade-in slide-in-from-bottom-6 duration-1000">
                        {reflection}
                      </div>
                    ) : (
                      <div className="py-10 space-y-8">
                        {error && (
                          <div className="flex flex-col items-center gap-4 mb-4">
                            <AlertCircle size={64} className="text-rose-500" />
                            <p className="text-rose-600 text-base font-black text-center max-w-sm">{error}</p>
                          </div>
                        )}
                        <button 
                          onClick={fetchReflection}
                          className="px-16 py-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2.5rem] font-black shadow-2xl shadow-indigo-200 flex items-center gap-4 transition-all hover:scale-105 active:scale-95 mx-auto text-xl"
                        >
                          <Sparkles size={28} />
                          묵상 메시지 생성
                        </button>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-[0.2em]">Deep Learning by Gemini 3.0 Flash</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="mt-24 pb-20 text-center text-slate-400 w-full max-w-5xl">
        <div className="flex justify-center gap-3 mb-6">
          {Object.values(COLOR_MAP).map((c, i) => (
            <div key={i} className={`w-3 h-3 rounded-full ${c.bg} ring-2 ring-white shadow-sm`}></div>
          ))}
        </div>
        <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-[10px] font-black uppercase tracking-[0.4em]">
          <span>© {new Date().getFullYear()} Liturgical Guide</span>
          <span className="hidden md:inline text-slate-200">|</span>
          <span>MacBook Pro & Air Specialized</span>
          <span className="hidden md:inline text-slate-200">|</span>
          <span className="text-indigo-400">Standalone Web App Support</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
