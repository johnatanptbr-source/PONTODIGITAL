import React, { useState, useRef } from 'react';
import { Employee, EmployeeStatus, AbsenceRecord } from '../types';

interface EmployeeManagerProps {
  employees: Employee[];
  records: AbsenceRecord[];
  onAdd: (emp: Omit<Employee, 'id'>) => void;
  onEdit: (emp: Employee) => void;
  onDeleteAll: () => void;
  onUpdateStatus: (id: string, status: EmployeeStatus, vStart?: string, vEnd?: string, aDate?: string, aReason?: string) => void;
  onDelete: (id: string) => void;
}

const EmployeeManager: React.FC<EmployeeManagerProps> = ({ employees, records, onAdd, onEdit, onDeleteAll, onUpdateStatus, onDelete }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [statusType, setStatusType] = useState<EmployeeStatus>(EmployeeStatus.VACATION);
  const [statusDates, setStatusDates] = useState({ start: '', end: '', reason: '' });

  const [formData, setFormData] = useState<Omit<Employee, 'id'> & { id?: string }>({ 
    name: '', 
    role: '', 
    code: '', 
    status: EmployeeStatus.ACTIVE,
    avatar: '',
    dailyWorkHours: 8
  });

  const avatarUploadRef = useRef<HTMLInputElement>(null);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === '2303') {
      setIsAuthenticated(true);
      setPinInput('');
    } else {
      alert('PIN Incorreto!');
      setPinInput('');
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFormData({ ...formData, avatar: reader.result as string });
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditMode && formData.id) onEdit(formData as Employee);
    else onAdd(formData);
    setIsModalOpen(false);
    setFormData({ name: '', role: '', code: '', status: EmployeeStatus.ACTIVE, avatar: '', dailyWorkHours: 8 });
  };

  const handleOpenStatus = (emp: Employee, type: EmployeeStatus) => {
    setSelectedEmp(emp);
    setStatusType(type);
    setStatusDates({ 
      start: new Date().toISOString().split('T')[0], 
      end: type === EmployeeStatus.VACATION ? new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0] : new Date().toISOString().split('T')[0], 
      reason: '' 
    });
    setIsStatusModalOpen(true);
  };

  const handleSaveStatus = () => {
    if (selectedEmp) {
      onUpdateStatus(selectedEmp.id, statusType, statusDates.start, statusDates.end, statusDates.start, statusDates.reason);
      setIsStatusModalOpen(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 animate-fade-in">
        <form onSubmit={handleAuth} className="bg-white dark:bg-slate-900 p-8 md:p-12 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 text-center space-y-6 w-full max-w-sm">
          <div className="w-20 h-20 bg-indigo-600 rounded-3xl mx-auto flex items-center justify-center shadow-indigo-500/30 shadow-lg mb-2">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black uppercase tracking-tight text-slate-800 dark:text-white">Admin Access</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Introduza o PIN de Gestão</p>
          </div>
          <input 
            type="password" 
            value={pinInput} 
            onChange={e => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))} 
            placeholder="••••" 
            className="w-full bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl text-center text-4xl font-mono tracking-[0.4em] outline-none border-2 border-transparent focus:border-indigo-500 text-slate-900 dark:text-white transition-all shadow-inner" 
            autoFocus 
          />
          <button type="submit" className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black text-xs uppercase shadow-xl hover:bg-indigo-500 active:scale-95 transition-all">Entrar no Painel</button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 uppercase tracking-tight">Equipa do Armazém</h2>
          <p className="text-slate-500 text-xs font-medium uppercase tracking-widest">Gestão de {employees.length} Colaboradores</p>
        </div>
        <button 
          onClick={() => { setFormData({ name: '', role: '', code: '', status: EmployeeStatus.ACTIVE, avatar: '', dailyWorkHours: 8 }); setIsEditMode(false); setIsModalOpen(true); }} 
          className="w-full md:w-auto bg-indigo-600 text-white px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
          Novo Funcionário
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
        <div className="relative">
          <input 
            type="text" 
            placeholder="Procurar por nome ou cargo..." 
            value={searchTerm} 
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold outline-none border border-transparent focus:border-indigo-500 dark:text-white"
          />
          <svg className="w-5 h-5 absolute left-4 top-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {employees.filter(emp => emp.name.toLowerCase().includes(searchTerm.toLowerCase()) || emp.role.toLowerCase().includes(searchTerm.toLowerCase())).map(emp => (
          <div key={emp.id} className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-slate-800 hover:shadow-xl hover:-translate-y-1 transition-all group overflow-hidden relative">
            <div className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 rounded-full opacity-5 ${emp.status === EmployeeStatus.ACTIVE ? 'bg-green-500' : emp.status === EmployeeStatus.VACATION ? 'bg-amber-500' : 'bg-rose-500'}`}></div>
            
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 overflow-hidden border-2 border-slate-100 dark:border-slate-700 flex-shrink-0 shadow-inner">
                {emp.avatar ? (
                  <img src={emp.avatar} alt={emp.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl bg-indigo-50 text-indigo-200 uppercase font-black">{emp.name.charAt(0)}</div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-black text-slate-800 dark:text-slate-100 uppercase text-xs tracking-tight truncate">{emp.name}</h3>
                <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest truncate">{emp.role}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${emp.status === EmployeeStatus.ACTIVE ? 'bg-green-500' : emp.status === EmployeeStatus.VACATION ? 'bg-amber-500' : 'bg-rose-500'}`}></span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                    {emp.status === EmployeeStatus.ACTIVE ? 'Ao Serviço' : emp.status === EmployeeStatus.VACATION ? 'Em Férias' : 'Ausente'}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2 mb-4">
               <div className="bg-slate-50 dark:bg-slate-800 p-2 rounded-xl text-center">
                 <p className="text-[8px] font-black text-slate-400 uppercase">PIN</p>
                 <p className="text-xs font-black font-mono tracking-widest text-slate-700 dark:text-slate-300">{emp.code}</p>
               </div>
               <div className="bg-slate-50 dark:bg-slate-800 p-2 rounded-xl text-center">
                 <p className="text-[8px] font-black text-slate-400 uppercase">Horário</p>
                 <p className="text-xs font-black text-slate-700 dark:text-slate-300">{emp.dailyWorkHours || 8}h/dia</p>
               </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <button 
                  onClick={() => handleOpenStatus(emp, EmployeeStatus.VACATION)} 
                  className={`flex-1 py-3 text-[9px] font-black uppercase rounded-xl transition-all ${emp.status === EmployeeStatus.VACATION ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/20' : 'bg-amber-50 dark:bg-amber-900/10 text-amber-600 hover:bg-amber-100'}`}
                >
                  🌴 Férias
                </button>
                <button 
                  onClick={() => handleOpenStatus(emp, EmployeeStatus.ABSENT)} 
                  className={`flex-1 py-3 text-[9px] font-black uppercase rounded-xl transition-all ${emp.status === EmployeeStatus.ABSENT ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/20' : 'bg-rose-50 dark:bg-rose-900/10 text-rose-600 hover:bg-rose-100'}`}
                >
                  ⚠️ Falta
                </button>
              </div>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => onUpdateStatus(emp.id, EmployeeStatus.ACTIVE)} 
                  className="flex-1 py-2 text-[8px] font-black uppercase text-slate-400 border border-slate-100 dark:border-slate-800 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Ativar
                </button>
                <button 
                  onClick={() => { setFormData(emp); setIsEditMode(true); setIsModalOpen(true); }} 
                  className="px-4 py-2 text-[8px] font-black uppercase text-indigo-500 border border-indigo-100 dark:border-indigo-900/30 rounded-xl hover:bg-indigo-50 transition-colors"
                >
                  Editar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* MODAL ADICIONAR FUNCIONÁRIO (A CAIXA) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl max-w-md w-full p-8 md:p-10 animate-in slide-in-from-bottom-8 duration-500 max-h-[95vh] overflow-y-auto custom-scrollbar">
            <header className="flex justify-between items-start mb-8">
              <div>
                <h3 className="text-2xl font-black uppercase tracking-tight text-slate-800 dark:text-white leading-none">
                  {isEditMode ? 'Editar Perfil' : 'Novo Membro'}
                </h3>
                <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mt-2">Configuração de acesso e dados</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="bg-slate-100 dark:bg-slate-800 p-2 rounded-xl text-slate-400 hover:text-rose-500 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </header>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex flex-col items-center gap-4 mb-2">
                <div 
                  className="w-28 h-28 rounded-[2.5rem] bg-slate-50 dark:bg-slate-800 border-4 border-indigo-500/10 overflow-hidden relative group cursor-pointer shadow-inner"
                  onClick={() => avatarUploadRef.current?.click()}
                >
                  {formData.avatar ? (
                    <img src={formData.avatar} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
                      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      <span className="text-[8px] font-black uppercase mt-1">Foto</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-indigo-600/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-black text-white uppercase p-4 text-center">Trocar Imagem</div>
                </div>
                <input type="file" ref={avatarUploadRef} className="hidden" accept="image/*" onChange={handleAvatarChange} />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Nome Completo</label>
                <input type="text" placeholder="Ex: João Silva" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl text-xs font-bold dark:text-white shadow-inner focus:ring-2 ring-indigo-500/20 transition-all" />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Cargo / Função</label>
                <input type="text" placeholder="Ex: Operador de Armazém" required value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl text-xs font-bold dark:text-white shadow-inner focus:ring-2 ring-indigo-500/20 transition-all" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">PIN de Acesso</label>
                  <input type="text" placeholder="4 Dígitos" maxLength={4} required value={formData.code} onChange={e => setFormData({ ...formData, code: e.target.value.replace(/\D/g, '') })} className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl text-xs font-black text-center font-mono tracking-[0.4em] dark:text-white shadow-inner" />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2 tracking-widest">Carga Diária</label>
                  <div className="relative">
                    <input type="number" value={formData.dailyWorkHours} onChange={e => setFormData({ ...formData, dailyWorkHours: Number(e.target.value) })} className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl text-xs font-black text-center dark:text-white shadow-inner" />
                    <span className="absolute right-4 top-4 text-[9px] font-black text-slate-300">HRS</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-6">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 text-[10px] font-black uppercase text-slate-400 hover:text-slate-600 transition-colors">Cancelar</button>
                <button type="submit" className="flex-[2] bg-indigo-600 text-white py-4 rounded-2xl text-[10px] font-black uppercase shadow-xl shadow-indigo-600/20 hover:bg-indigo-500 active:scale-95 transition-all">Guardar Informação</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL FÉRIAS E FALTAS */}
      {isStatusModalOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[110] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl max-w-md w-full p-8 md:p-10 animate-in slide-in-from-top-4">
            <h3 className="text-xl font-black mb-6 uppercase tracking-tight text-slate-800 dark:text-white flex items-center gap-3">
              <span className={`w-3 h-3 rounded-full ${statusType === EmployeeStatus.VACATION ? 'bg-amber-500' : 'bg-rose-500'}`}></span>
              {statusType === EmployeeStatus.VACATION ? 'Marcar Férias' : 'Registar Falta'}
            </h3>
            
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Data Início</label>
                  <input type="date" value={statusDates.start} onChange={e => setStatusDates({...statusDates, start: e.target.value})} className="w-full px-4 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl text-xs font-bold dark:text-white shadow-inner" />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Data Fim</label>
                  <input type="date" value={statusDates.end} onChange={e => setStatusDates({...statusDates, end: e.target.value})} className="w-full px-4 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl text-xs font-bold dark:text-white shadow-inner" />
                </div>
              </div>
              
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-2">Motivo / Notas</label>
                <textarea 
                  value={statusDates.reason} 
                  onChange={e => setStatusDates({...statusDates, reason: e.target.value})} 
                  className="w-full px-4 py-4 bg-slate-50 dark:bg-slate-800 rounded-2xl text-xs font-bold h-24 dark:text-white shadow-inner resize-none focus:ring-2 ring-indigo-500/20" 
                  placeholder="Justificação ou observação interna..." 
                />
              </div>

              <div className="flex gap-3 pt-6">
                <button type="button" onClick={() => setIsStatusModalOpen(false)} className="flex-1 py-4 text-[10px] font-black uppercase text-slate-400">Cancelar</button>
                <button 
                  onClick={handleSaveStatus} 
                  className={`flex-[2] py-4 rounded-2xl text-[10px] font-black uppercase shadow-lg transition-all active:scale-95 text-white ${statusType === EmployeeStatus.VACATION ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/20' : 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/20'}`}
                >
                  Confirmar Registo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeManager;