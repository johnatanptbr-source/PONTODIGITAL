import React from 'react';
import { Employee, Punch, AbsenceRecord, EmployeeStatus, PunchType, EntryMethod } from '../types';
import { StorageService } from '../services/storage';

interface DashboardProps {
  employees: Employee[];
  punches: Punch[];
  records: AbsenceRecord[];
  theme: 'light' | 'dark';
}

const Dashboard: React.FC<DashboardProps> = ({ employees, punches }) => {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  const dayOfWeek = now.getDay(); 
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  
  const locationConfig = StorageService.getLocationConfig();
  const todayPunches = punches.filter(p => p.timestamp.startsWith(today));
  const clockedInIds = Array.from(new Set(todayPunches.filter(p => p.type === PunchType.IN).map(p => p.employeeId)));
  const vacationEmployees = employees.filter(e => e.status === EmployeeStatus.VACATION);
  const absentEmployees = employees.filter(e => e.status === EmployeeStatus.ABSENT);
  
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-PT');
  };

  const automaticAbsences = (!isWeekend) 
    ? employees.filter(e => e.status === EmployeeStatus.ACTIVE && !clockedInIds.includes(e.id)) 
    : [];

  const EntryMethodBadge = ({ method }: { method?: EntryMethod }) => {
    if (!method) return null;
    const isManual = method === EntryMethod.MANUAL;
    return (
      <span className={`text-[6px] font-black uppercase px-1.5 py-0.5 rounded border mb-1 ${isManual ? 'bg-amber-50 border-amber-200 text-amber-600' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
        {isManual ? 'Manual' : 'Auto'}
      </span>
    );
  };

  const LocationIndicator = ({ punch }: { punch?: Punch }) => {
    if (!punch?.location) return null;
    let isNearby = false;
    if (locationConfig.lat && locationConfig.lng) {
      const dist = calculateDistance(punch.location.lat, punch.location.lng, locationConfig.lat, locationConfig.lng);
      isNearby = dist <= 300;
    }

    return (
      <div className="mt-1 flex flex-col items-center gap-1 w-full max-w-[150px]">
        <div className={`text-[7px] font-black uppercase px-2 py-0.5 rounded-full shadow-sm border ${isNearby ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-orange-50 border-orange-200 text-orange-600'}`}>
          {isNearby ? 'No Posto' : 'Fora do Posto'}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 uppercase tracking-tight">Painel de Assiduidade</h2>
          </div>
          <p className="text-sm text-slate-500 font-medium uppercase">{new Date().toLocaleDateString('pt-PT', { weekday:'long', day:'numeric', month:'long' })}</p>
        </div>
        
        {locationConfig.lat && locationConfig.lng && (
          <div className="bg-white dark:bg-slate-900 px-4 py-2 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center gap-3 shadow-sm">
            <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /></svg>
            </div>
            <div>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Posto Configurado</p>
              <p className="text-[10px] font-bold text-slate-700 dark:text-slate-300 font-mono">Monitorização Ativa</p>
            </div>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Funcionários', value: employees.length, icon: '👥' },
          { label: 'Presentes Hoje', value: clockedInIds.length, icon: '✅' },
          { label: 'Ausências de Hoje', value: automaticAbsences.length + absentEmployees.length, icon: '⚠️' },
          { label: 'Em Férias', value: vacationEmployees.length, icon: '🌴' },
        ].map((s, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm transition-transform hover:scale-[1.02]">
            <div className="text-2xl mb-2">{s.icon}</div>
            <div className="text-3xl font-black dark:text-white">{s.value}</div>
            <div className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 flex justify-between items-center">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Controlo Diário de Picagem</h3>
            <span className="text-[9px] font-black text-indigo-500 uppercase bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1 rounded-full">Auditoria de Registos</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-[9px] font-black uppercase text-slate-400">
                <tr>
                  <th className="px-6 py-4">Colaborador</th>
                  <th className="px-6 py-4 text-center">Entrada</th>
                  <th className="px-6 py-4 text-center">Saída</th>
                  <th className="px-6 py-4">Estado / Período</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {employees.map(emp => {
                  const dayPunches = todayPunches.filter(p => p.employeeId === emp.id)
                    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
                  const firstIn = dayPunches.find(p => p.type === PunchType.IN);
                  const lastOut = [...dayPunches].reverse().find(p => p.type === PunchType.OUT);
                  const isPresent = clockedInIds.includes(emp.id);
                  const isVacation = emp.status === EmployeeStatus.VACATION;
                  const isAbsentStatus = emp.status === EmployeeStatus.ABSENT;
                  const isAutoMissing = !isPresent && !isVacation && !isAbsentStatus && !isWeekend;

                  return (
                    <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-6 py-4 align-top">
                        <p className="font-bold text-xs text-slate-800 dark:text-white uppercase">{emp.name}</p>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter truncate max-w-[150px]">{emp.role}</p>
                        {isVacation && (
                          <div className="mt-2 flex flex-col gap-1">
                            <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-md text-[7px] font-black uppercase w-fit">Férias Ativas</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center align-top min-w-[120px]">
                        <div className="flex flex-col items-center">
                          <EntryMethodBadge method={firstIn?.entryMethod} />
                          <span className={`font-mono text-[11px] font-black ${firstIn ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-300'}`}>
                            {firstIn ? new Date(firstIn.timestamp).toLocaleTimeString('pt-PT', {hour:'2-digit', minute:'2-digit'}) : '--:--'}
                          </span>
                          <LocationIndicator punch={firstIn} />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center align-top min-w-[120px]">
                        <div className="flex flex-col items-center">
                          <EntryMethodBadge method={lastOut?.entryMethod} />
                          <span className={`font-mono text-[11px] font-black ${lastOut ? 'text-rose-600 dark:text-rose-400' : 'text-slate-300'}`}>
                            {lastOut ? new Date(lastOut.timestamp).toLocaleTimeString('pt-PT', {hour:'2-digit', minute:'2-digit'}) : '--:--'}
                          </span>
                          <LocationIndicator punch={lastOut} />
                        </div>
                      </td>
                      <td className="px-6 py-4 align-top">
                         {isVacation ? (
                           <div className="flex flex-col gap-1.5">
                             <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-3 py-1 rounded-full text-[8px] font-black uppercase flex items-center gap-1 w-fit">🌴 Férias</span>
                             <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest pl-1">
                               Fim: {formatDate(emp.vacationEnd)}
                             </p>
                           </div>
                         ) : isAbsentStatus || isAutoMissing ? (
                           <span className="bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 px-2 py-0.5 rounded-full text-[8px] font-black uppercase">⚠️ Ausente</span>
                         ) : isPresent ? (
                           <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full text-[8px] font-black uppercase">● Presente</span>
                         ) : isWeekend ? (
                           <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-full text-[8px] font-black uppercase flex items-center gap-1 w-fit">☕ Descanso</span>
                         ) : (
                           <span className="text-[8px] text-slate-300 font-black uppercase tracking-widest">A aguardar</span>
                         )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
      </div>
    </div>
  );
};

export default Dashboard;