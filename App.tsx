
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Coins, 
  Trophy, 
  RefreshCcw, 
  AlertCircle, 
  TrendingUp, 
  History,
  BrainCircuit,
  Hash,
  Send,
  Zap,
  Landmark,
  ArrowUpCircle,
  ArrowDownCircle,
  X,
  CheckCircle2,
  Gift,
  Activity,
  Flame,
  Shield,
  ZapIcon,
  MessageSquareQuote,
  Star
} from 'lucide-react';
import { GameState, GuessRecord, UserStats, DifficultyLevel, LEVELS } from './types';
import { getGameMasterResponse } from './services/geminiService';

declare const confetti: any;

const INITIAL_BALANCE = 1000;
const NEAR_MISS_PRIZE = 250; 
const MIN_DEPOSIT_REQUIRED = 100;

const App: React.FC = () => {
  // Game State
  const [targetNumber, setTargetNumber] = useState<number>(0);
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [history, setHistory] = useState<GuessRecord[]>([]);
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('EASY');
  const [aiMessage, setAiMessage] = useState<string>("The terminal is live. Select your risk parameters.");
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  
  // Financial State
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [isTestimonialOpen, setIsTestimonialOpen] = useState(false);
  const [withdrawState, setWithdrawState] = useState<'IDLE' | 'PROCESSING' | 'SUCCESS'>('IDLE');
  const [bankInfo, setBankInfo] = useState({ bankName: '', accountNum: '', amount: '' });
  const [depositAmount, setDepositAmount] = useState('100');
  const [transactionId, setTransactionId] = useState('');
  const [testimonial, setTestimonial] = useState('');

  const [payouts, setPayouts] = useState<string[]>([]);
  const [stats, setStats] = useState<UserStats>(() => {
    const saved = localStorage.getItem('lucky_logic_stats');
    return saved ? JSON.parse(saved) : {
      balance: INITIAL_BALANCE,
      totalWins: 0,
      totalGames: 0,
      highScore: INITIAL_BALANCE,
      totalDeposited: 0,
      lastDailyClaim: 0
    };
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('lucky_logic_stats', JSON.stringify(stats));
  }, [stats]);

  // Live Payout Ticker Simulation
  useEffect(() => {
    const names = ["User_882", "Alpha_Gen", "LuckLord", "CryptoKing", "VoidWalker", "Terminal9", "PassiveHustler", "DollarSage"];
    const quotes = [
      "Legit income source!",
      "Fastest payout ever.",
      "The Architect is mean but the money is real.",
      "Just paid my rent with this session.",
      "Easy $2k in 5 mins.",
      "Finally a system that works."
    ];
    
    const interval = setInterval(() => {
      const name = names[Math.floor(Math.random() * names.length)];
      const quote = quotes[Math.floor(Math.random() * quotes.length)];
      const isQuote = Math.random() > 0.7;
      
      const entry = isQuote 
        ? `[REVIEW] ${name}: "${quote}"`
        : `${name} withdrew $${(Math.floor(Math.random() * 20) + 5) * 100}`;
        
      setPayouts(prev => [entry, ...prev].slice(0, 5));
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, aiMessage]);

  const claimDaily = () => {
    const now = Date.now();
    const cooldown = 24 * 60 * 60 * 1000;
    if (now - (stats.lastDailyClaim || 0) < cooldown) return;
    setStats(prev => ({ ...prev, balance: prev.balance + 25, lastDailyClaim: now }));
    setAiMessage("Small-scale funding authorized. Use it wisely.");
  };

  const initGameSelection = () => setGameState(GameState.SELECTING_LEVEL);

  const startNewGame = useCallback((level: DifficultyLevel) => {
    const config = LEVELS[level];
    if (stats.balance < config.buyIn) {
      setAiMessage(`Insufficient funds for ${level} protocol. Buy-in is $${config.buyIn}.`);
      return;
    }

    const randomNum = Math.floor(Math.random() * config.range) + 1;
    setTargetNumber(randomNum);
    setDifficulty(level);
    setGameState(GameState.PLAYING);
    setHistory([]);
    setCurrentGuess('');
    setStats(prev => ({
      ...prev,
      balance: prev.balance - config.buyIn,
      totalGames: prev.totalGames + 1
    }));
    setAiMessage(`${level} sequence active. Range 1-${config.range}. You have ${config.attempts} attempts.`);
  }, [stats.balance]);

  const handleDeposit = () => {
    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) return;
    setStats(prev => ({ ...prev, balance: prev.balance + amt, totalDeposited: prev.totalDeposited + amt }));
    setIsDepositOpen(false);
  };

  const handleWithdraw = () => {
    const amt = parseFloat(bankInfo.amount);
    if (isNaN(amt) || amt <= 0 || amt > stats.balance) return;
    setWithdrawState('PROCESSING');
    setTransactionId('TX-' + Math.random().toString(36).substring(2, 11).toUpperCase());
    setTimeout(() => {
      setStats(prev => ({ ...prev, balance: prev.balance - amt }));
      setWithdrawState('SUCCESS');
      // After success, we offer the testimonial popout
    }, 3000);
  };

  const submitTestimonial = () => {
    if (testimonial.trim()) {
      setPayouts(prev => [`[NEW REVIEW] User_${transactionId.slice(-4)}: "${testimonial}"`, ...prev]);
      setIsTestimonialOpen(false);
      setTestimonial('');
      setAiMessage("Your testimony has been logged into the global network. Others will know the truth.");
    }
  };

  const handleGuess = async (e: React.FormEvent) => {
    e.preventDefault();
    const config = LEVELS[difficulty];
    const num = parseInt(currentGuess);
    if (isNaN(num) || num < 1 || num > config.range || gameState !== GameState.PLAYING) return;

    setIsAiThinking(true);
    let feedback = '';
    let newState = GameState.PLAYING;
    let reward = 0;
    const diff = Math.abs(num - targetNumber);

    if (num === targetNumber) {
      feedback = "MATCH FOUND!";
      newState = GameState.WON;
      reward = config.prize;
      if (typeof confetti !== 'undefined') {
        confetti({ particleCount: 200, spread: 90, origin: { y: 0.6 } });
      }
    } else {
      if (diff <= 5) {
        feedback = "NEAR MISS!";
        reward = NEAR_MISS_PRIZE;
        if (typeof confetti !== 'undefined') {
          confetti({ particleCount: 50, spread: 50, origin: { y: 0.7 }, colors: ['#eab308'] });
        }
      } else {
        feedback = num < targetNumber ? "Too Low" : "Too High";
      }
      if (history.length >= config.attempts - 1) newState = GameState.LOST;
    }

    if (reward > 0) {
      setStats(prev => ({
        ...prev,
        balance: prev.balance + reward,
        totalWins: newState === GameState.WON ? prev.totalWins + 1 : prev.totalWins,
        highScore: Math.max(prev.highScore, prev.balance + reward)
      }));
    }

    setHistory(prev => [...prev, { value: num, timestamp: Date.now(), feedback }]);
    setGameState(newState);
    setCurrentGuess('');

    const response = await getGameMasterResponse(
      targetNumber, num, [...history.map(h => h.value), num],
      newState === GameState.PLAYING ? 'PLAYING' : (newState === GameState.WON ? 'WON' : 'LOST'),
      diff <= 5 && num !== targetNumber,
      difficulty,
      config.range
    );
    setAiMessage(response);
    setIsAiThinking(false);
  };

  const config = LEVELS[difficulty];
  const canClaim = Date.now() - (stats.lastDailyClaim || 0) >= 24 * 60 * 60 * 1000;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 font-['Plus_Jakarta_Sans'] overflow-x-hidden">
      
      {/* Ticker */}
      <div className="max-w-6xl mx-auto mb-4 overflow-hidden bg-slate-900/40 border-y border-slate-800/50 py-2">
        <div className="flex whitespace-nowrap animate-marquee items-center gap-12">
          {payouts.length > 0 ? payouts.map((p, i) => (
            <div key={i} className="flex items-center gap-2 text-[10px] font-bold text-green-500/80 uppercase tracking-widest">
              <Activity className="w-3 h-3" /> {p}
            </div>
          )) : (
            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-700 uppercase tracking-widest">
              <Activity className="w-3 h-3" /> Encrypting Payout Feed...
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Header */}
        <header className="lg:col-span-12 flex flex-col md:flex-row justify-between items-center glass-panel p-6 rounded-3xl shadow-2xl">
          <div className="flex items-center gap-3 mb-4 md:mb-0">
            <div className="bg-green-500/20 p-3 rounded-2xl border border-green-500/30">
              <BrainCircuit className="w-8 h-8 text-green-500" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Lucky Logic</h1>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Neural Terminal v5.2</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <span className="text-[10px] uppercase font-black text-slate-500">Balance</span>
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-yellow-500" />
                <span className="text-2xl font-mono font-bold text-yellow-400">${stats.balance.toLocaleString()}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setIsDepositOpen(true)} className="bg-green-600 hover:bg-green-500 p-2.5 rounded-xl transition-all shadow-lg shadow-green-900/20" title="Deposit"><ArrowDownCircle className="w-5 h-5 text-white" /></button>
              <button onClick={() => setIsWithdrawOpen(true)} className="bg-slate-800 hover:bg-slate-700 p-2.5 rounded-xl transition-all" title="Withdraw"><ArrowUpCircle className="w-5 h-5 text-white" /></button>
            </div>
          </div>
        </header>

        {/* Left Stats */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="glass-panel p-6 rounded-3xl border border-slate-800">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Operations Data</h3>
            <div className="space-y-4">
              <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
                <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">Success Ratio</p>
                <p className="text-xl font-bold font-mono text-white">{stats.totalGames > 0 ? Math.round((stats.totalWins / stats.totalGames) * 100) : 0}%</p>
              </div>
              <button
                disabled={!canClaim}
                onClick={claimDaily}
                className={`w-full p-4 rounded-2xl border flex items-center justify-between transition-all ${canClaim ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500' : 'bg-slate-900/50 border-slate-800 text-slate-700 opacity-50'}`}
              >
                <span className="text-xs font-black uppercase">Daily Drop</span>
                <Gift className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          <div className="glass-panel p-6 rounded-3xl border border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><Star className="w-4 h-4" /> Net Verified</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-green-400">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase">Solvency Verified</span>
              </div>
              <div className="flex items-center gap-2 text-blue-400">
                <Landmark className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase">Payout Channels Open</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Terminal */}
        <main className="lg:col-span-6 space-y-4">
          <div className="glass-panel p-8 rounded-3xl border border-green-500/20 relative group overflow-hidden">
            <div className="absolute -inset-0.5 bg-green-500/5 rounded-3xl blur opacity-0 group-hover:opacity-100 transition duration-500" />
            <div className="flex items-start gap-4 relative">
              <div className="bg-green-500/10 p-2 rounded-xl border border-green-500/20"><BrainCircuit className="w-6 h-6 text-green-400" /></div>
              <div className="flex-1">
                <span className="text-[10px] font-black text-green-500 uppercase tracking-tighter">AI ARCHITECT</span>
                <p className="text-lg font-medium text-slate-100 italic leading-relaxed">"{aiMessage}"</p>
              </div>
            </div>
          </div>

          <div className="glass-panel p-8 rounded-[2.5rem] border border-slate-800 min-h-[480px] flex flex-col justify-center items-center relative">
            {gameState === GameState.IDLE ? (
              <div className="text-center space-y-6">
                <div className="p-8 bg-slate-900 rounded-full border border-slate-800 shadow-inner inline-block animate-pulse"><Hash className="w-16 h-16 text-slate-700" /></div>
                <h2 className="text-3xl font-black text-white uppercase tracking-tight">Access Terminal</h2>
                <button onClick={initGameSelection} className="bg-green-600 hover:bg-green-500 px-12 py-5 rounded-2xl font-black text-xl uppercase shadow-2xl shadow-green-900/40 transition-all active:scale-95">Initialize</button>
              </div>
            ) : gameState === GameState.SELECTING_LEVEL ? (
              <div className="w-full space-y-8">
                <h2 className="text-center text-2xl font-black text-white uppercase tracking-widest">Select Protocol</h2>
                <div className="grid grid-cols-1 gap-4">
                  {(['EASY', 'MEDIUM', 'HARD'] as DifficultyLevel[]).map(level => (
                    <button
                      key={level}
                      onClick={() => startNewGame(level)}
                      className={`group p-6 rounded-3xl border-2 transition-all text-left flex items-center justify-between ${
                        level === 'EASY' ? 'border-slate-800 hover:border-green-500/50 bg-slate-900/50' :
                        level === 'MEDIUM' ? 'border-slate-800 hover:border-yellow-500/50 bg-slate-900/50' :
                        'border-slate-800 hover:border-red-500/50 bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-2xl ${
                          level === 'EASY' ? 'bg-green-500/10 text-green-500' :
                          level === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-500' :
                          'bg-red-500/10 text-red-500'
                        }`}>
                          {level === 'EASY' ? <Shield className="w-6 h-6" /> : level === 'MEDIUM' ? <ZapIcon className="w-6 h-6" /> : <Flame className="w-6 h-6" />}
                        </div>
                        <div>
                          <p className="text-xl font-black text-white">{level}</p>
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">1-{LEVELS[level].range} • {LEVELS[level].attempts} Tries</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-mono font-bold text-white">${LEVELS[level].prize}</p>
                        <p className="text-[10px] font-black text-slate-600 uppercase">Fee: ${LEVELS[level].buyIn}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="w-full max-w-md space-y-8 animate-in zoom-in-95 duration-300">
                <div className="flex justify-center gap-2">
                  {[...Array(config.attempts)].map((_, i) => (
                    <div key={i} className={`h-2 w-full rounded-full transition-all duration-500 ${i < history.length ? 'bg-slate-700' : 'bg-green-500/40'}`} />
                  ))}
                </div>
                
                <div className="text-center">
                  <h3 className="text-6xl font-black text-white tracking-tighter uppercase italic leading-none">
                    {gameState === GameState.WON ? "Jackpot" : gameState === GameState.LOST ? "Halt" : "Logic"}
                  </h3>
                  <p className="text-slate-500 uppercase font-black text-sm tracking-[0.4em] mt-2">
                    {gameState === GameState.PLAYING ? `Pulse ${history.length + 1} / ${config.attempts}` : `Target: ${targetNumber}`}
                  </p>
                </div>

                {gameState === GameState.PLAYING ? (
                  <form onSubmit={handleGuess} className="relative">
                    <input
                      type="number" min="1" max={config.range} autoFocus
                      value={currentGuess}
                      onChange={(e) => setCurrentGuess(e.target.value)}
                      placeholder="00"
                      className="w-full bg-slate-900 border-2 border-slate-800 rounded-3xl py-8 text-6xl font-mono font-bold text-center text-green-500 focus:outline-none focus:border-green-500/50 shadow-inner"
                    />
                    <button type="submit" disabled={!currentGuess || isAiThinking} className="absolute right-4 top-4 bottom-4 aspect-square bg-green-600 hover:bg-green-500 disabled:opacity-50 rounded-2xl flex items-center justify-center transition-all shadow-lg"><Send className="w-8 h-8 text-white" /></button>
                  </form>
                ) : (
                  <button onClick={initGameSelection} className="w-full bg-slate-800 hover:bg-slate-700 text-white py-6 rounded-3xl font-black text-lg uppercase flex items-center justify-center gap-3"><RefreshCcw className="w-6 h-6" /> Restart</button>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Operation Log */}
        <aside className="lg:col-span-3">
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 h-full flex flex-col">
            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2"><History className="w-4 h-4" /> Ops Log</h3>
            <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-hide">
              {history.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-20 py-20">
                  <Activity className="w-12 h-12 mb-2" />
                  <p className="text-[10px] font-black uppercase">Awaiting Sequence</p>
                </div>
              ) : history.map((record, idx) => (
                <div key={record.timestamp} className="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl flex items-center justify-between animate-in slide-in-from-right duration-300">
                  <div>
                    <p className="text-3xl font-mono font-bold text-white leading-none">{record.value.toString().padStart(2, '0')}</p>
                    <p className={`text-[9px] font-black uppercase mt-1 tracking-widest ${record.feedback.includes('FOUND') ? 'text-green-500' : record.feedback.includes('NEAR') ? 'text-yellow-400' : 'text-slate-600'}`}>{record.feedback}</p>
                  </div>
                  {record.feedback === 'NEAR MISS!' && <div className="text-[10px] font-bold text-yellow-500 bg-yellow-500/10 px-2 py-1 rounded-lg border border-yellow-500/20">+$250</div>}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Modals */}
      {isDepositOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
          <div className="glass-panel p-8 rounded-[2.5rem] border border-green-500/40 w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-black text-white flex items-center gap-2 uppercase tracking-tighter"><ArrowDownCircle className="w-6 h-6 text-green-500" /> Credit Injection</h3>
              <button onClick={() => setIsDepositOpen(false)} className="text-slate-500 hover:text-white transition-colors"><X /></button>
            </div>
            <div className="space-y-6">
              <div className="relative">
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 font-mono font-black text-2xl">$</span>
                <input type="number" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} className="w-full bg-slate-900 border-2 border-slate-800 rounded-2xl py-6 pl-12 font-mono font-bold text-3xl text-green-500 focus:outline-none focus:border-green-500/50" />
              </div>
              <button onClick={handleDeposit} className="w-full bg-green-600 hover:bg-green-500 text-white font-black py-5 rounded-2xl uppercase text-lg transition-all shadow-xl shadow-green-900/40">Confirm Deposit</button>
            </div>
          </div>
        </div>
      )}

      {isWithdrawOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
          <div className="glass-panel p-8 rounded-[2.5rem] border border-blue-500/40 w-full max-w-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-white flex items-center gap-2 tracking-tight uppercase"><Landmark className="w-7 h-7 text-blue-500" /> Authorized Payout</h3>
              <button onClick={() => {setIsWithdrawOpen(false); setWithdrawState('IDLE');}} className="text-slate-500 hover:text-white transition-colors"><X /></button>
            </div>

            {withdrawState === 'IDLE' ? (
              stats.totalDeposited < MIN_DEPOSIT_REQUIRED ? (
                <div className="text-center py-10 space-y-6">
                  <AlertCircle className="w-20 h-20 text-yellow-500 mx-auto opacity-40 animate-pulse" />
                  <h4 className="text-2xl font-black text-white uppercase leading-none tracking-tighter">Gateway Locked</h4>
                  <p className="text-sm text-slate-400 font-medium">Standard Anti-Fraud: $100 deposit required to verify bank account.</p>
                  <button onClick={() => { setIsWithdrawOpen(false); setIsDepositOpen(true); }} className="bg-yellow-600 hover:bg-yellow-500 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs transition-all">Verify Now</button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">Bank Institution</label>
                    <input placeholder="e.g. World Digital Reserve" value={bankInfo.bankName} onChange={e => setBankInfo({...bankInfo, bankName: e.target.value})} className="w-full bg-slate-900 border border-slate-800 rounded-xl py-4 px-5 text-white font-bold focus:border-blue-500/40 outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">Account Number</label>
                    <input placeholder="**** **** ****" value={bankInfo.accountNum} onChange={e => setBankInfo({...bankInfo, accountNum: e.target.value})} className="w-full bg-slate-900 border border-slate-800 rounded-xl py-4 px-5 text-white font-mono focus:border-blue-500/40 outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">Amount to Liquidate</label>
                    <input type="number" value={bankInfo.amount} onChange={e => setBankInfo({...bankInfo, amount: e.target.value})} className="w-full bg-slate-900 border border-slate-800 rounded-xl py-4 px-5 text-blue-400 font-mono font-bold text-2xl focus:border-blue-500/40 outline-none" />
                  </div>
                  <button onClick={handleWithdraw} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-2xl uppercase transition-all shadow-xl shadow-blue-900/40 mt-4">Execute Transfer</button>
                </div>
              )
            ) : withdrawState === 'PROCESSING' ? (
              <div className="text-center py-16 space-y-8">
                <div className="relative inline-block">
                  <Activity className="w-16 h-16 text-blue-500 animate-pulse mx-auto" />
                  <div className="absolute inset-0 border-2 border-blue-500/20 rounded-full animate-ping" />
                </div>
                <h4 className="text-xl font-black text-white uppercase tracking-widest">Routing Assets...</h4>
                <p className="text-[10px] font-bold text-slate-600 animate-pulse uppercase">Syncing with Banking Protocol v8.4</p>
              </div>
            ) : (
              <div className="space-y-6 text-center py-4">
                <CheckCircle2 className="w-20 h-20 text-green-500 mx-auto" />
                <h4 className="text-2xl font-black text-white uppercase">Funds Dispatched</h4>
                <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 font-mono text-[11px] text-left space-y-2">
                  <p className="flex justify-between border-b border-slate-800/50 pb-2"><span className="text-slate-500">Receipt ID:</span> <span>{transactionId}</span></p>
                  <p className="flex justify-between"><span className="text-slate-500">Sent:</span> <span className="text-green-500 font-bold">${bankInfo.amount}</span></p>
                </div>
                <button 
                  onClick={() => setIsTestimonialOpen(true)}
                  className="w-full bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black py-4 rounded-2xl uppercase transition-all flex items-center justify-center gap-2"
                >
                  <MessageSquareQuote className="w-5 h-5" /> Share Success
                </button>
                <button onClick={() => {setIsWithdrawOpen(false); setWithdrawState('IDLE');}} className="w-full text-slate-600 text-[10px] font-black uppercase hover:text-slate-400 transition-all">Close Terminal Receipt</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Testimonial Modal */}
      {isTestimonialOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="glass-panel p-8 rounded-[3rem] border border-yellow-500/40 w-full max-w-lg shadow-[0_0_80px_rgba(234,179,8,0.2)] text-center space-y-8">
            <div className="space-y-2">
              <MessageSquareQuote className="w-16 h-16 text-yellow-500 mx-auto opacity-50" />
              <h3 className="text-3xl font-black text-white uppercase tracking-tighter">Verified Testimony</h3>
              <p className="text-sm text-slate-400 max-w-xs mx-auto">Help others find financial freedom. Testify to the legitimacy of these payouts.</p>
            </div>
            
            <div className="space-y-1 text-left">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-2">Review Content</label>
              <textarea 
                rows={4}
                value={testimonial}
                onChange={e => setTestimonial(e.target.value)}
                placeholder="How easy was it to make this passive income?..."
                className="w-full bg-slate-900/80 border-2 border-slate-800 rounded-[2rem] p-6 text-white font-medium focus:border-yellow-500/30 outline-none resize-none placeholder:text-slate-700"
              />
            </div>

            <div className="flex gap-4">
              <button 
                onClick={() => setIsTestimonialOpen(false)}
                className="flex-1 bg-slate-800 text-slate-400 font-black py-5 rounded-2xl uppercase"
              >
                Skip
              </button>
              <button 
                disabled={!testimonial.trim()}
                onClick={submitTestimonial}
                className="flex-[2] bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black py-5 rounded-2xl uppercase shadow-xl shadow-yellow-900/40 transition-all disabled:opacity-30"
              >
                Log Testimony
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="max-w-6xl mx-auto mt-12 text-center text-slate-800 text-[10px] font-black uppercase tracking-[1em] opacity-30 pb-12">Neural Link Active • Secure Terminal Payout Verification</footer>

      <style>{`
        @keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
        .animate-marquee { display: inline-flex; animation: marquee 30s linear infinite; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
};

export default App;
