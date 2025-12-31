
import React, { useState, useEffect, useMemo } from 'react';
import { Transaction, UserCategories, PaymentMethod } from './types';
import Dashboard from './components/Dashboard';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import Header from './components/Header';
import SummaryCards from './components/SummaryCards';
import Settings from './components/Settings';
import ShaliniFlow from './components/ShaliniFlow';

const App: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<UserCategories>({
    expense: [],
    income: []
  });
  const [theme, setTheme] = useState<'dark' | 'simple'>('dark');
  const [shaliniNumber, setShaliniNumber] = useState<string>('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>(undefined);
  const [view, setView] = useState<'dashboard' | 'history'>('dashboard');
  const [isShaliniFlowOpen, setIsShaliniFlowOpen] = useState(false);

  // Security Deletion States
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState(false);

  // Load from local storage
  useEffect(() => {
    const savedTransactions = localStorage.getItem('noks_transactions');
    if (savedTransactions) {
      try { setTransactions(JSON.parse(savedTransactions)); } catch (e) { console.error('Failed to load transactions'); }
    }

    const savedCategories = localStorage.getItem('noks_categories');
    if (savedCategories) {
      try { setCategories(JSON.parse(savedCategories)); } catch (e) { console.error('Failed to load categories'); }
    } else {
      setCategories({
        expense: ['Food', 'Rent', 'Transport', 'Shopping', 'Bills'],
        income: ['Salary', 'Freelance', 'Investment', 'Gift']
      });
    }

    const savedNumber = localStorage.getItem('shalini_number');
    if (savedNumber) setShaliniNumber(savedNumber);

    const savedTheme = localStorage.getItem('noks_theme') as 'dark' | 'simple';
    if (savedTheme) setTheme(savedTheme);
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('noks_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('noks_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('shalini_number', shaliniNumber);
  }, [shaliniNumber]);

  useEffect(() => {
    localStorage.setItem('noks_theme', theme);
  }, [theme]);

  const addTransaction = (t: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...t,
      id: crypto.randomUUID(),
    };
    setTransactions(prev => [newTransaction, ...prev]);
    setIsFormOpen(false);
  };

  const updateTransaction = (updated: Transaction) => {
    setTransactions(prev => prev.map(t => t.id === updated.id ? updated : t));
    setEditingTransaction(undefined);
    setIsFormOpen(false);
  };

  const initiateDelete = (id: string) => {
    setConfirmDeleteId(id);
    setDeletePassword('');
    setDeleteError(false);
  };

  const handleFinalizeDelete = (e: React.FormEvent) => {
    e.preventDefault();
    
    const getCodes = (date: Date) => {
      const h24 = date.getHours();
      const h12 = h24 % 12 || 12;
      const mm = date.getMinutes().toString().padStart(2, '0');
      return [
        h24.toString().padStart(2, '0') + mm,
        h12.toString().padStart(2, '0') + mm
      ];
    };

    const now = new Date();
    const prevMinute = new Date(now.getTime() - 60000);
    const validCodes = [...getCodes(now), ...getCodes(prevMinute)];

    if (validCodes.includes(deletePassword)) {
      setTransactions(prev => prev.filter(t => t.id !== confirmDeleteId));
      setConfirmDeleteId(null);
      setDeletePassword('');
      setDeleteError(false);
    } else {
      setDeleteError(true);
      setDeletePassword('');
    }
  };

  const handleEdit = (t: Transaction) => {
    setEditingTransaction(t);
    setIsFormOpen(true);
  };

  const totals = useMemo(() => {
    return transactions.reduce((acc, t) => {
      const isIncome = t.type === 'INCOME';
      if (isIncome) acc.totalIncome += t.amount;
      else acc.totalExpense += t.amount;

      if (t.paymentMethod === 'ONLINE') {
        if (isIncome) acc.onlineBalance += t.amount;
        else acc.onlineBalance -= t.amount;
      } else {
        if (isIncome) acc.cashBalance += t.amount;
        else acc.cashBalance -= t.amount;
      }
      return acc;
    }, { 
      totalIncome: 0, 
      totalExpense: 0, 
      onlineBalance: 0, 
      cashBalance: 0 
    });
  }, [transactions]);

  const handleDoubleClick = () => {
    setIsShaliniFlowOpen(true);
  };

  const isDark = theme === 'dark';

  return (
    <div 
      className={`min-h-screen flex flex-col pb-20 md:pb-0 select-none transition-colors duration-300 ${isDark ? 'bg-[#0a0a0c] text-slate-100' : 'bg-slate-50 text-slate-900'}`}
      onDoubleClick={handleDoubleClick}
    >
      <Header onOpenSettings={() => setIsSettingsOpen(true)} theme={theme} />
      
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6 space-y-6">
        <SummaryCards 
          income={totals.totalIncome} 
          expense={totals.totalExpense} 
          onlineBalance={totals.onlineBalance}
          cashBalance={totals.cashBalance}
          transactions={transactions}
          theme={theme}
        />

        <div className={`flex space-x-2 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          {(['dashboard', 'history'] as const).map((v) => (
            <button 
              key={v}
              onClick={() => setView(v)}
              className={`pb-2 px-4 font-bold text-xs uppercase tracking-wider transition-colors ${view === v ? (isDark ? 'text-indigo-400 border-b-2 border-indigo-500' : 'text-indigo-600 border-b-2 border-indigo-600') : (isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600')}`}
            >
              {v}
            </button>
          ))}
        </div>

        {view === 'dashboard' && <Dashboard transactions={transactions} theme={theme} />}
        {view === 'history' && (
          <TransactionList 
            transactions={transactions} 
            onDelete={initiateDelete} 
            onEdit={handleEdit}
            shaliniNumber={shaliniNumber}
            theme={theme}
          />
        )}
      </main>

      {/* Floating Action Button */}
      <button 
        onClick={() => {
          setEditingTransaction(undefined);
          setIsFormOpen(true);
        }}
        className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:bg-indigo-700 transition-transform active:scale-95 z-40"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </button>

      {isFormOpen && (
        <TransactionForm 
          categories={categories}
          onClose={() => {
            setIsFormOpen(false);
            setEditingTransaction(undefined);
          }}
          onSubmit={editingTransaction ? updateTransaction : addTransaction}
          initialData={editingTransaction}
          onNavigateToSettings={() => {
            setIsFormOpen(false);
            setIsSettingsOpen(true);
          }}
          theme={theme}
        />
      )}

      {isSettingsOpen && (
        <Settings 
          categories={categories} 
          onUpdateCategories={setCategories} 
          onClose={() => setIsSettingsOpen(false)}
          shaliniNumber={shaliniNumber}
          onUpdateShaliniNumber={setShaliniNumber}
          theme={theme}
          onThemeChange={setTheme}
        />
      )}

      {isShaliniFlowOpen && (
        <ShaliniFlow 
          onClose={() => setIsShaliniFlowOpen(false)} 
          shaliniNumber={shaliniNumber}
          globalTheme={theme}
        />
      )}

      {/* Security Delete Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`${isDark ? 'bg-[#141417] border-slate-800' : 'bg-white border-slate-200'} w-full max-sm rounded-[2rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 border`}>
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
              </div>
              <h3 className={`text-xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Security Check</h3>
              <p className={`text-[10px] font-bold mt-2 uppercase tracking-widest leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Enter 4-digit time from your phone</p>
              
              <form onSubmit={handleFinalizeDelete} className="mt-8 space-y-6">
                <input 
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  autoFocus
                  placeholder="----"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value.replace(/\D/g, ''))}
                  className={`w-full text-center text-4xl font-black tracking-[0.5em] py-5 rounded-2xl outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 focus:border-indigo-500 focus:bg-slate-800 text-white' : 'bg-slate-50 border-slate-200 focus:border-indigo-600 focus:bg-white text-slate-900'} border-2 ${deleteError ? 'border-rose-500 text-rose-500 bg-rose-500/5' : ''}`}
                />
                
                {deleteError && (
                  <p className="text-[10px] font-black text-rose-500 uppercase animate-bounce">Access Denied: Wrong Code!</p>
                )}

                <div className="flex space-x-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className={`flex-1 py-4 text-[10px] font-black uppercase transition-colors ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    Keep Record
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase shadow-xl hover:bg-indigo-700 transition-all active:scale-95"
                  >
                    Confirm Delete
                  </button>
                </div>
              </form>
            </div>
            <div className={`${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'} p-4 text-center border-t`}>
               <p className={`text-[9px] font-bold uppercase tracking-widest italic ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Hint: Current Time on your device</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
