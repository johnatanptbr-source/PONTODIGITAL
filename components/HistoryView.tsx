import React, { useState } from 'react';
import { Punch, Employee, PunchType, AbsenceRecord, EntryMethod, EntryModality, LocationConfig } from '../types';

interface HistoryViewProps {
  punches: Punch[];
  employees: Employee[];
  records: AbsenceRecord[];
  locationConfig: LocationConfig;
  onEditPunch: (punch: Punch) => void;
  onAddPunch: (punch: Punch) => void;
  onDeletePunch: (punchId: string) => void;
  onDeleteRecord: (recordId: string) => void;
  onEditRecord: (record: AbsenceRecord) => void;
  onIgnoreAbsence: (empId: string, date: string) => void;
  onDeleteAllPunches: () => void;
  onDeleteAllRecords: () => void;
}

const HistoryView: React.FC<HistoryViewProps> = ({ 
  punches, employees, records, 
  onEditPunch, onAddPunch, onDeletePunch, onDeleteRecord 
}) => {
  const [activeTab, setActiveTab] = useState<'PUNCHES' | 'OCCURRENCES'>('PUNCHES');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editPunchData, setEditPunchData] = useState<Punch | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const checkAuth = (action: () => void) => {
    setPendingAction(() => action);
    setPinInput('');
    setIsAuthModalOpen(true);
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === '2303') {
      const action = pendingAction;
      setIsAuthModalOpen(false);
      setPendingAction(null);
      if (action) action();
    } else {
      alert('PIN Incorreto!');
      setPinInput('');
    }
  };

  const handleAddSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ts = new Date(`${fd.get('date')}T${fd.get('time')}:00`).toISOString();
    
    onAddPunch({
      id: Math.random().toString(36).substr(2, 9),
      employeeId: fd.get('employeeId') as string,
      type: fd.get('type') as PunchType,
      timestamp: ts,
      entryMethod: fd.get('entryMethod') as EntryMethod,
      modality: EntryModality.PIN
    });
    setIsAddModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editPunchData) return;
    const fd = new FormData(e.currentTarget);
    const ts = new Date(`${fd.get('date')}T${fd.get('time')}:00`).toISOString();

    onEditPunch({
      ...editPunchData,
      type: fd.get('type') as PunchType,
      timestamp: ts,
      entryMethod: fd.get('entryMethod') as EntryMethod
    });
    setIsEditModalOpen(false);
  };

  const setQuickFilter = (type: 'TODAY' | 'WEEK' | 'MONTH') => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    if (type === 'TODAY') {
      setStartDate(today);
      setEndDate(today);
    } else if (type === 'WEEK') {
      const first = now.getDate() - now.getDay();
      const firstDay = new Date(now.setDate(first)).toISOString().split('T')[0];
      setStartDate(firstDay);
      setEndDate(today);
    } else if (type === 'MONTH') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      setStartDate(firstDay);
      setEndDate(today);
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
  };

  const getPunchEmployee = (p: Punch) => employees.find(e => e.id === p.employeeId);
  const getRecordEmployee = (r: AbsenceRecord) => employees.find(e => e.id === r.employeeId);

  const filterByRange = (dateStr: string) => {
    const d = dateStr.split('T')[0];
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  };

  const filteredPunches = punches.filter(p => {
    const matchesSearch = !searchTerm || getPunchEmployee(p)?.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch && filterByRange(p.timestamp);
  }).sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const filteredRecords = records.filter(r => {
    const matchesSearch = !searchTerm || getRecordEmployee(r)?.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch && filterByRange(r.date);
  }).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const exportRecordsToCSV = () => {
    const BOM = '\uFEFF';
    let csvContent = "Data;Colaborador;Tipo;Motivo/Notas\n";
    
    filteredRecords.forEach(r => {
      const empName = getRecordEmployee(r)?.name || '---';
      const typeLabel = r.type === 'VACATION' ? 'Férias' : r.type === 'ABSENCE' ? 'Falta' : 'Limpo';
      const dateStr = r.endDate 
        ? `${new Date(r.date).toLocaleDateString('pt-PT')} a ${new Date(r.endDate).toLocaleDateString('pt-PT')}` 
        : new Date(r.date).toLocaleDateString('pt-PT');
      const reason = r.reason?.replace(/;/g, ',').replace(/\n/g, ' ') || '---';
      
      csvContent += `${dateStr};${empName};${typeLabel};${reason}\n`;
    });

    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Ocorrencias_Filtradas_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold uppercase tracking-tight text-slate-800 dark:text-slate-100">Gestão de Histórico</h2>
          <p className="text-slate-500 text-sm italic">Consulta e edição de registos de assiduidade</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          {activeTab === 'OCCURRENCES' && filteredRecords.length > 0 && (
            <button 
              onClick={exportRecordsToCSV}
              className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase shadow-lg hover:bg-emerald-500 transition-all flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1M12 12h.01M16 12h.01M8 12h.01M12 16h.01M12 8h.01M12 4v4m0 0l-3-3m3 3l3-3" /></svg>
              Exportar Lista
            </button>
          )}
          <button onClick={() => checkAuth(() => setIsAddModalOpen(true))} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase shadow-lg hover:bg-indigo-500 transition-all">+ Lançar Manual</button>
        </div>
      </header>

      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-8">
        <button onClick={() => setActiveTab('PUNCHES')} className={`pb-4 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all ${activeTab === 'PUNCHES' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}>Registos de Ponto</button>
        <button onClick={() => setActiveTab('OCCURRENCES')} className={`pb-4 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all ${activeTab === 'OCCURRENCES' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}>Férias e Faltas</button>
      </div>

      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-wrap gap-2">
           <button onClick={() => setQuickFilter('TODAY')} className="px-4 py-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-lg text-[9px] font-black uppercase hover:bg-indigo-100 transition-colors">Hoje</button>
           <button onClick={() => setQuickFilter('WEEK')} className="px-4 py-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-lg text-[9px] font-black uppercase hover:bg-indigo-100 transition-colors">Esta Semana</button>
           <button onClick={() => setQuickFilter('MONTH')} className="px-4 py-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-lg text-[9px] font-black uppercase hover:bg-indigo-100 transition-colors">Este Mês</button>
        </div>

        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-2 mb-1 block">Pesquisar Colaborador</label>
            <input 
              type="text" 
              placeholder="Nome do colaborador..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)} 
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-[11px] font-black uppercase outline-none focus:ring-2 ring-indigo-500/20 dark:text-white" 
            />
          </div>
          <div className="flex-1">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-2 mb-1 block">Data Inicial</label>
            <input 
              type="date" 
              value={startDate} 
              onChange={e => setStartDate(e.target.value)} 
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-[11px] font-black uppercase outline-none focus:ring-2 ring-indigo-500/20 dark:text-white" 
            />
          </div>
          <div className="flex-1">
            <label className="text-[9px] font-black text-slate-400 uppercase ml-2 mb-1 block">Data Final</label>
            <input 
              type="date" 
              value={endDate} 
              onChange={e => setEndDate(e.target.value)} 
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-[11px] font-black uppercase outline-none focus:ring-2 ring-indigo-500/20 dark:text-white" 
            />
          </div>
          <div className="flex items-end">
            <button 
              onClick={clearFilters}
              className="h-[46px] px-6 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-xl text-[10px] font-black uppercase hover:bg-slate-200 transition-all"
            >
              Limpar
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
        {activeTab === 'PUNCHES' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-400 text-[9px] font-black uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Data/Hora</th>
                  <th className="px-6 py-4">Colaborador</th>
                  <th className="px-6 py-4 text-center">Tipo</th>
                  <th className="px-6 py-4 text-center">Método</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPunches.map(p => {
                  const emp = getPunchEmployee(p);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-6 py-4 font-mono text-indigo-600 font-bold text-[10px]">{new Date(p.timestamp).toLocaleString('pt-PT')}</td>
                      <td className="px-6 py-4 font-bold uppercase text-[10px] text-slate-700 dark:text-slate-300">{emp?.name || '---'}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${p.type === PunchType.IN ? 'bg-green-100 text-green-700' : 'bg-rose-100 text-rose-700'}`}>{p.type === PunchType.IN ? 'Entrada' : 'Saída'}</span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${p.entryMethod === 'MANUAL' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-slate-50 text-slate-400 border-slate-100'}`}>
                          {p.entryMethod === 'MANUAL' ? 'Manual' : 'Automático'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-3">
                          <button onClick={() => checkAuth(() => { setEditPunchData(p); setIsEditModalOpen(true); })} className="text-indigo-500 text-[9px] font-black uppercase hover:underline">Editar</button>
                          <button onClick={() => checkAuth(() => onDeletePunch(p.id))} className="text-rose-400 text-[9px] font-black uppercase hover:underline">Apagar</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredPunches.length === 0 && (
                   <tr><td colSpan={5} className="p-12 text-center text-[10px] font-black text-slate-300 uppercase italic">Nenhum ponto encontrado para os filtros selecionados</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-400 text-[9px] font-black uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4">Período / Data</th>
                  <th className="px-6 py-4">Colaborador</th>
                  <th className="px-6 py-4 text-center">Tipo</th>
                  <th className="px-6 py-4">Motivo / Notas</th>
                  <th className="px-6 py-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRecords.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col text-[10px] font-mono font-bold">
                        <span>{new Date(r.date).toLocaleDateString('pt-PT')}</span>
                        {r.endDate && <span className="text-slate-400 italic">até {new Date(r.endDate).toLocaleDateString('pt-PT')}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-[10px] uppercase text-slate-700 dark:text-slate-300">{getRecordEmployee(r)?.name || '---'}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                        r.type === 'VACATION' ? 'bg-amber-100 text-amber-700' : 
                        r.type === 'ABSENCE' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {r.type === 'VACATION' ? 'Férias' : r.type === 'ABSENCE' ? 'Falta' : 'Limpo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[10px] text-slate-500 italic max-w-xs truncate">{r.reason || 'Sem descrição'}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-3">
                        <button onClick={() => checkAuth(() => onDeleteRecord(r.id))} className="text-rose-400 text-[9px] font-black uppercase hover:underline text-rose-500">Apagar</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredRecords.length === 0 && (
                   <tr><td colSpan={5} className="p-12 text-center text-[10px] font-black text-slate-300 uppercase italic">Nenhuma ocorrência encontrada</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL AUTH PIN */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <form onSubmit={handleAuthSubmit} className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] w-full max-w-sm text-center shadow-2xl border border-slate-100 dark:border-slate-800">
            <h3 className="text-lg font-black uppercase mb-6 text-slate-800 dark:text-white">Acesso Restrito</h3>
            <input 
              type="password" 
              value={pinInput} 
              onChange={e => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))} 
              placeholder="••••" 
              className="w-full bg-slate-50 dark:bg-slate-800 p-6 rounded-3xl text-center text-3xl font-mono tracking-[0.4em] outline-none focus:ring-2 ring-indigo-500/50 text-slate-900 dark:text-white" 
              autoFocus 
            />
            <div className="flex gap-2 mt-6">
              <button type="button" onClick={() => setIsAuthModalOpen(false)} className="flex-1 py-4 text-xs font-black uppercase text-slate-400">Cancelar</button>
              <button type="submit" className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl text-xs font-black uppercase">Desbloquear</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ADICIONAR / EDITAR PONTO */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl max-w-md w-full p-8">
            <h3 className="text-xl font-black uppercase mb-6 text-slate-800 dark:text-white">{isEditModalOpen ? 'Editar Registo' : 'Novo Registo Manual'}</h3>
            <form onSubmit={isEditModalOpen ? handleEditSubmit : handleAddSubmit} className="space-y-4">
              {!isEditModalOpen && (
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Colaborador</label>
                  <select name="employeeId" required className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold dark:text-white">
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Data</label>
                  <input type="date" name="date" required defaultValue={isEditModalOpen ? new Date(editPunchData!.timestamp).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold dark:text-white" />
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Hora</label>
                  <input type="time" name="time" required defaultValue={isEditModalOpen ? new Date(editPunchData!.timestamp).toLocaleTimeString('pt-PT', {hour:'2-digit', minute:'2-digit'}) : new Date().toLocaleTimeString('pt-PT', {hour:'2-digit', minute:'2-digit'})} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold dark:text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Tipo</label>
                  <select name="type" defaultValue={isEditModalOpen ? editPunchData!.type : PunchType.IN} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold dark:text-white">
                    <option value={PunchType.IN}>Entrada</option>
                    <option value={PunchType.OUT}>Saída</option>
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Método</label>
                  <select name="entryMethod" defaultValue={isEditModalOpen ? editPunchData!.entryMethod : 'MANUAL'} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold dark:text-white">
                    <option value="MANUAL">Manual</option>
                    <option value="AUTO">Automático</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }} className="flex-1 py-4 text-[10px] font-black uppercase text-slate-400">Cancelar</button>
                <button type="submit" className="flex-[2] bg-indigo-600 text-white py-4 rounded-2xl text-[10px] font-black uppercase shadow-xl hover:bg-indigo-500 transition-all">Guardar Registo</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryView;