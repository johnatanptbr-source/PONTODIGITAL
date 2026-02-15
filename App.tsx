import React, { useState, useEffect } from 'react';
import { AppView, Employee, Punch, AbsenceRecord, EmployeeStatus, PunchType, EntryMethod, EntryModality, EmailConfig, LocationConfig } from './types';
import { StorageService } from './services/storage';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import PunchClock from './components/PunchClock';
import EmployeeManager from './components/EmployeeManager';
import HistoryView from './components/HistoryView';
import SettingsView from './components/SettingsView';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('DASHBOARD');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [punches, setPunches] = useState<Punch[]>([]);
  const [records, setRecords] = useState<AbsenceRecord[]>([]);
  const [emailConfig, setEmailConfig] = useState<EmailConfig>(StorageService.getEmailConfig());
  const [locationConfig, setLocationConfig] = useState<LocationConfig>(StorageService.getLocationConfig());
  const [theme, setTheme] = useState<'light' | 'dark'>(StorageService.getTheme());

  useEffect(() => {
    setEmployees(StorageService.getEmployees());
    setPunches(StorageService.getPunches());
    setRecords(StorageService.getRecords());
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    StorageService.saveTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleSaveEmailConfig = (config: EmailConfig) => {
    setEmailConfig(config);
    StorageService.saveEmailConfig(config);
  };

  const handleImportData = (data: { employees: Employee[], punches: Punch[], records: AbsenceRecord[] }) => {
    setEmployees(data.employees);
    setPunches(data.punches);
    setRecords(data.records);
    StorageService.saveEmployees(data.employees);
    StorageService.savePunches(data.punches);
    StorageService.saveRecords(data.records);
  };

  const handleAddEmployee = (emp: Omit<Employee, 'id'>) => {
    const newEmp: Employee = {
      ...emp,
      id: Math.random().toString(36).substr(2, 9),
    };
    const updated = [...employees, newEmp];
    setEmployees(updated);
    StorageService.saveEmployees(updated);
  };

  const handleEditEmployee = (updatedEmp: Employee) => {
    const updated = employees.map(e => e.id === updatedEmp.id ? updatedEmp : e);
    setEmployees(updated);
    StorageService.saveEmployees(updated);
  };

  const handleDeleteAllEmployees = () => {
    if (confirm("Deseja apagar TUDO (Colaboradores, Pontos e Registos)?")) {
      setEmployees([]);
      setPunches([]);
      setRecords([]);
      StorageService.saveEmployees([]);
      StorageService.savePunches([]);
      StorageService.saveRecords([]);
      setView('DASHBOARD');
    }
  };

  const handleDeleteAllPunches = () => {
    if (confirm("Deseja apagar TODO o histórico de pontos registados?")) {
      setPunches([]);
      StorageService.savePunches([]);
    }
  };

  const handleDeleteAllRecords = () => {
    if (confirm("Deseja apagar TODOS os registos de faltas e férias?")) {
      setRecords([]);
      StorageService.saveRecords([]);
      const resetEmployees = employees.map(e => ({...e, status: EmployeeStatus.ACTIVE, vacationStart: undefined, vacationEnd: undefined, absenceDate: undefined, absenceReason: undefined}));
      setEmployees(resetEmployees);
      StorageService.saveEmployees(resetEmployees);
    }
  };

  const handleDeleteRecord = (recordId: string) => {
    const recordToDelete = records.find(r => r.id === recordId);
    const updatedRecords = records.filter(r => r.id !== recordId);
    setRecords(updatedRecords);
    StorageService.saveRecords(updatedRecords);

    if (recordToDelete) {
      const updatedEmployees = employees.map(emp => {
        if (emp.id === recordToDelete.employeeId) {
          return {
            ...emp,
            status: EmployeeStatus.ACTIVE,
            vacationStart: undefined,
            vacationEnd: undefined,
            absenceDate: undefined,
            absenceReason: undefined
          };
        }
        return emp;
      });
      setEmployees(updatedEmployees);
      StorageService.saveEmployees(updatedEmployees);
    }
  };

  const handleEditRecord = (updatedRecord: AbsenceRecord) => {
    const updatedRecords = records.map(r => r.id === updatedRecord.id ? updatedRecord : r);
    setRecords(updatedRecords);
    StorageService.saveRecords(updatedRecords);

    const updatedEmployees = employees.map(emp => {
      if (emp.id === updatedRecord.employeeId) {
        if (updatedRecord.type === 'VACATION') {
          return {
            ...emp,
            status: EmployeeStatus.VACATION,
            vacationStart: updatedRecord.date,
            vacationEnd: updatedRecord.endDate,
            absenceDate: undefined,
            absenceReason: undefined
          };
        } else if (updatedRecord.type === 'ABSENCE') {
          return {
            ...emp,
            status: EmployeeStatus.ABSENT,
            absenceDate: updatedRecord.date,
            absenceReason: updatedRecord.reason,
            vacationStart: undefined,
            vacationEnd: undefined
          };
        }
      }
      return emp;
    });
    setEmployees(updatedEmployees);
    StorageService.saveEmployees(updatedEmployees);
  };

  const handleIgnoreAbsence = (empId: string, date: string) => {
    const newRecord: AbsenceRecord = {
      id: Math.random().toString(36).substr(2, 9),
      employeeId: empId,
      date: date,
      type: 'IGNORED_ABSENCE',
      reason: 'Falta Limpa pelo Admin'
    };
    const updated = [...records, newRecord];
    setRecords(updated);
    StorageService.saveRecords(updated);
  };

  const handleUpdateStatus = (
    id: string, 
    status: EmployeeStatus, 
    vStart?: string, 
    vEnd?: string,
    aDate?: string,
    aReason?: string
  ) => {
    const updatedEmployees = employees.map(e => {
      if (e.id !== id) return e;
      if (status === EmployeeStatus.ACTIVE) {
        return { 
          ...e, 
          status, 
          vacationStart: undefined, 
          vacationEnd: undefined,
          absenceDate: undefined,
          absenceReason: undefined
        };
      }
      return { 
        ...e, 
        status, 
        vacationStart: status === EmployeeStatus.VACATION ? vStart : undefined, 
        vacationEnd: status === EmployeeStatus.VACATION ? vEnd : undefined,
        absenceDate: status === EmployeeStatus.ABSENT ? aDate : undefined,
        absenceReason: status === EmployeeStatus.ABSENT ? aReason : undefined
      };
    });
    setEmployees(updatedEmployees);
    StorageService.saveEmployees(updatedEmployees);

    if (status !== EmployeeStatus.ACTIVE) {
      const newRecord: AbsenceRecord = {
        id: Math.random().toString(36).substr(2, 9),
        employeeId: id,
        date: status === EmployeeStatus.VACATION ? (vStart || new Date().toISOString().split('T')[0]) : (aDate || new Date().toISOString().split('T')[0]),
        endDate: status === EmployeeStatus.VACATION ? vEnd : undefined,
        type: status === EmployeeStatus.VACATION ? 'VACATION' : 'ABSENCE',
        reason: status === EmployeeStatus.VACATION ? `Período de Férias: ${vStart} até ${vEnd}` : aReason
      };
      const updatedRecords = [...records, newRecord];
      setRecords(updatedRecords);
      StorageService.saveRecords(updatedRecords);
    }
  };

  const handlePunch = (code: string, options?: { 
    manualData?: { type: PunchType; timestamp: string, method?: EntryMethod }, 
    modality?: EntryModality,
    location?: { lat: number, lng: number },
    forceType?: PunchType
  }) => {
    const employee = employees.find(e => e.code === code);
    if (!employee) return { success: false, message: 'Identificação não reconhecida!' };
    
    if (employee.status === EmployeeStatus.VACATION) {
      return { success: false, message: `ACESSO NEGADO: ${employee.name} está em FÉRIAS.` };
    }

    const { manualData, modality = EntryModality.PIN, location, forceType } = options || {};
    const method = manualData?.method || (manualData ? EntryMethod.MANUAL : EntryMethod.AUTO);
    const now = manualData ? new Date(manualData.timestamp) : new Date();
    const todayStr = now.toISOString().split('T')[0];

    const todayPunches = punches.filter(p => p.employeeId === employee.id && p.timestamp.startsWith(todayStr));
    
    const finalType = forceType || (manualData ? manualData.type : (todayPunches.length % 2 === 0 ? PunchType.IN : PunchType.OUT));

    if (method === EntryMethod.AUTO) {
      const alreadyExists = todayPunches.find(p => p.type === finalType && p.entryMethod === EntryMethod.AUTO);
      if (alreadyExists) {
        return { success: false, message: `Já existe uma ${finalType === PunchType.IN ? 'entrada' : 'saída'} automática hoje.` };
      }
    }
    
    const newPunch: Punch = {
      id: Math.random().toString(36).substr(2, 9),
      employeeId: employee.id,
      type: finalType,
      timestamp: now.toISOString(),
      entryMethod: method,
      modality: modality,
      location: location
    };

    const updatedPunches = [...punches, newPunch];
    setPunches(updatedPunches);
    StorageService.savePunches(updatedPunches);

    let baseMsg = `${newPunch.type === 'IN' ? 'ENTRADA' : 'SAÍDA'} registada para ${employee.name}.`;
    if (location) {
      baseMsg += ` [Localização GPS registada com sucesso]`;
    }

    return { success: true, message: baseMsg };
  };

  const handleEditPunch = (updatedPunch: Punch) => {
    const updated = punches.map(p => p.id === updatedPunch.id ? updatedPunch : p);
    setPunches(updated);
    StorageService.savePunches(updated);
  };

  const handleAddPunchDirect = (punch: Punch) => {
    const updated = [...punches, punch];
    setPunches(updated);
    StorageService.savePunches(updated);
  };

  const handleDeletePunch = (punchId: string) => {
    const updated = punches.filter(p => p.id !== punchId);
    setPunches(updated);
    StorageService.savePunches(updated);
  };

  const renderView = () => {
    switch (view) {
      case 'DASHBOARD': return <Dashboard employees={employees} punches={punches} records={records} theme={theme} />;
      case 'PUNCH': return <PunchClock employees={employees} punches={punches} onPunch={handlePunch} locationConfig={locationConfig} />;
      case 'EMPLOYEES': return <EmployeeManager employees={employees} records={records} onAdd={handleAddEmployee} onEdit={handleEditEmployee} onDeleteAll={handleDeleteAllEmployees} onUpdateStatus={handleUpdateStatus} onDelete={(id) => setEmployees(employees.filter(e => e.id !== id))} />;
      case 'HISTORY': return (
        <HistoryView 
          employees={employees} 
          punches={punches} 
          records={records}
          locationConfig={locationConfig}
          onEditPunch={handleEditPunch}
          onAddPunch={handleAddPunchDirect}
          onDeletePunch={handleDeletePunch}
          onDeleteRecord={handleDeleteRecord}
          onEditRecord={handleEditRecord}
          onIgnoreAbsence={handleIgnoreAbsence}
          onDeleteAllPunches={handleDeleteAllPunches}
          onDeleteAllRecords={handleDeleteAllRecords}
        />
      );
      case 'SETTINGS': return <SettingsView emailConfig={emailConfig} onSaveEmailConfig={handleSaveEmailConfig} onImportData={handleImportData} employees={employees} punches={punches} records={records} />;
      default: return <Dashboard employees={employees} punches={punches} records={records} theme={theme} />;
    }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      <Sidebar currentView={view} setView={(v) => { setView(v); }} theme={theme} toggleTheme={toggleTheme} />
      <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 md:p-8">
        <div className="max-w-6xl mx-auto">{renderView()}</div>
      </main>
    </div>
  );
};

export default App;