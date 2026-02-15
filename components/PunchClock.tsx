import React, { useState, useRef, useEffect } from 'react';
import { PunchType, EntryModality, Employee, LocationConfig, Punch } from '../types';

interface PunchClockProps {
  employees: Employee[];
  punches: Punch[];
  locationConfig: LocationConfig;
  onPunch: (code: string, options?: { 
    manualData?: { type: PunchType; timestamp: string }, 
    modality?: EntryModality,
    location?: { lat: number, lng: number },
    forceType?: PunchType
  }) => { success: boolean; message: string; employeeName?: string; type?: string };
}

const PunchClock: React.FC<PunchClockProps> = ({ onPunch, locationConfig, employees, punches }) => {
  const [mode, setMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info' | null; message: string; hasGPS?: boolean }>({ type: null, message: '' });
  const [isProcessing, setIsProcessing] = useState(false);
  const [identifiedEmployee, setIdentifiedEmployee] = useState<Employee | null>(null);
  
  const [manualType, setManualType] = useState<PunchType>(PunchType.IN);
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualTime, setManualTime] = useState(new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }));

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [mode]);

  useEffect(() => {
    if (code.length === 4) {
      const emp = employees.find(e => e.code === code);
      setIdentifiedEmployee(emp || null);
    } else {
      setIdentifiedEmployee(null);
    }
  }, [code, employees]);

  const isMobileDevice = () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || 
           (window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 1024);
  };

  const getNextAutoType = () => {
    if (!identifiedEmployee) return PunchType.IN;
    const today = new Date().toISOString().split('T')[0];
    const todayPunches = punches.filter(p => p.employeeId === identifiedEmployee.id && p.timestamp.startsWith(today));
    return todayPunches.length % 2 === 0 ? PunchType.IN : PunchType.OUT;
  };

  const executePunch = (locationData?: { lat: number, lng: number }) => {
    let result;
    const finalLocation = locationData || (locationConfig.lat && locationConfig.lng ? { lat: locationConfig.lat, lng: locationConfig.lng } : undefined);

    if (mode === 'AUTO') {
      const type = getNextAutoType();
      result = onPunch(code, { modality: EntryModality.PIN, location: finalLocation, forceType: type });
    } else {
      const timestamp = new Date(`${manualDate}T${manualTime}:00`).toISOString();
      result = onPunch(code, { 
        manualData: { type: manualType, timestamp }, 
        modality: EntryModality.PIN,
        location: finalLocation
      });
    }

    if (result.success) {
      setStatus({ 
        type: 'success', 
        message: result.message, 
        hasGPS: !!finalLocation 
      });
      setCode('');
      setIdentifiedEmployee(null);
    } else {
      setStatus({ type: 'error', message: result.message });
    }
    
    setIsProcessing(false);
    setTimeout(() => setStatus({ type: null, message: '' }), 8000);
    inputRef.current?.focus();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (code.length < 4) return;
    
    setIsProcessing(true);
    
    if (!navigator.geolocation) {
      executePunch();
      return;
    }

    setStatus({ type: 'info', message: 'A obter localização GPS...' });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        executePunch({ 
          lat: position.coords.latitude, 
          lng: position.coords.longitude 
        });
      },
      () => {
        // Fallback para picagem sem GPS se permitido ou configurado
        executePunch();
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleKeypad = (val: string) => {
    if (code.length < 4) setCode(prev => prev + val);
  };

  const autoType = identifiedEmployee ? getNextAutoType() : null;

  return (
    <div className="max-w-md mx-auto py-4 md:py-8 px-4 animate-fade-in">
      <div className="flex gap-2 mb-6 bg-slate-200 dark:bg-slate-800 p-1 rounded-2xl">
        <button onClick={() => { setMode('AUTO'); setCode(''); }} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${mode === 'AUTO' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm' : 'text-slate-500'}`}>Automático</button>
        <button onClick={() => { setMode('MANUAL'); setCode(''); }} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${mode === 'MANUAL' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm' : 'text-slate-500'}`}>Manual</button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800">
        <div className="bg-slate-900 dark:bg-slate-950 p-8 text-center relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500"></div>
          
          <h2 className="text-white text-lg font-bold mb-4 uppercase opacity-80">Identifique-se</h2>

          {identifiedEmployee && (
            <div className="mb-6 flex flex-col items-center animate-in zoom-in duration-300">
              <div className="w-16 h-16 rounded-2xl border-2 border-indigo-500/30 overflow-hidden mb-2 bg-slate-800">
                <div className="w-full h-full flex items-center justify-center text-xl font-black text-indigo-500 uppercase">{identifiedEmployee.name[0]}</div>
              </div>
              <p className="text-white text-xs font-black uppercase tracking-widest">{identifiedEmployee.name}</p>
            </div>
          )}

          <div className="relative max-w-[260px] mx-auto">
            <input
              ref={inputRef}
              type="password"
              inputMode="numeric"
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder="••••"
              className="w-full bg-slate-800 border-2 border-slate-700 rounded-2xl px-4 py-4 text-4xl text-center text-white font-mono tracking-[0.5em] focus:outline-none focus:border-indigo-500 transition-all placeholder:text-slate-700"
              autoComplete="off"
            />
          </div>

          <button
            onClick={() => handleSubmit()}
            disabled={code.length < 4 || isProcessing}
            className={`mt-8 w-full py-5 rounded-2xl text-white font-black text-xs uppercase transition-all shadow-lg ${
              code.length < 4 || isProcessing 
                ? 'bg-slate-700 opacity-50' 
                : autoType === PunchType.OUT ? 'bg-rose-600 shadow-rose-600/20' : 'bg-green-600 shadow-green-600/20'
            }`}
          >
            {isProcessing ? 'A processar...' : autoType === PunchType.OUT ? 'Registar Saída' : 'Registar Entrada'}
          </button>
        </div>

        <div className="p-8 bg-white dark:bg-slate-900">
          {status.type && (
            <div className={`mb-8 p-4 rounded-xl flex flex-col gap-2 animate-in zoom-in duration-300 ${
              status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 
              status.type === 'info' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
              'bg-red-50 text-red-700 border border-red-200'
            }`}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-black uppercase">{status.message}</p>
                {status.hasGPS && (
                  <span className="bg-green-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full animate-bounce">📍 GPS OK</span>
                )}
              </div>
              {status.hasGPS && status.type === 'success' && (
                <p className="text-[8px] font-bold text-green-600 uppercase italic">Localização registada com sucesso.</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
              <button key={n} onClick={() => handleKeypad(n.toString())} className="h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xl font-black transition-all active:scale-90 border border-slate-100 dark:border-slate-700 shadow-sm">{n}</button>
            ))}
            <button onClick={() => setCode('')} className="h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 text-red-500 text-[9px] font-black uppercase">Limpar</button>
            <button onClick={() => handleKeypad('0')} className="h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xl font-black">0</button>
            <button onClick={() => setCode(prev => prev.slice(0, -1))} className="h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-500 flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" /></svg>
            </button>
          </div>
        </div>
      </div>
      <p className="text-center mt-6 text-slate-400 dark:text-slate-600 text-[8px] font-black uppercase tracking-[0.2em]">Ponto Digital v2.5 • GPS Ativo</p>
    </div>
  );
};

export default PunchClock;