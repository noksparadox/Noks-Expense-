
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Transaction, PaymentMethod } from '../types';
import Dashboard from './Dashboard';
import TransactionList from './TransactionList';

interface ShaliniFlowProps {
  onClose: () => void;
  shaliniNumber?: string;
  globalTheme: 'dark' | 'simple';
}

const ShaliniFlow: React.FC<ShaliniFlowProps> = ({ onClose, shaliniNumber, globalTheme }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [view, setView] = useState<'dashboard' | 'history'>('dashboard');
  const [isAdding, setIsAdding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  const [formData, setFormData] = useState({
    amount: '', description: '', date: new Date().toISOString().split('T')[0],
    type: 'EXPENSE' as 'INCOME' | 'EXPENSE', paymentMethod: 'ONLINE' as PaymentMethod, photo: null as string | null
  });

  const isDark = globalTheme === 'dark';

  useEffect(() => {
    const saved = localStorage.getItem('shalini_transactions');
    if (saved) { try { setTransactions(JSON.parse(saved)); } catch (e) { } }
  }, []);

  useEffect(() => {
    localStorage.setItem('shalini_transactions', JSON.stringify(transactions));
  }, [transactions]);

  const stats = useMemo(() => {
    return transactions.reduce((acc, t) => {
      const isIncome = t.type === 'INCOME';
      if (isIncome) acc.totalIncome += t.amount; else acc.totalExpense += t.amount;
      if (t.paymentMethod === 'ONLINE') { if (isIncome) acc.onlineBalance += t.amount; else acc.onlineBalance -= t.amount; }
      else { if (isIncome) acc.cashBalance += t.amount; else acc.cashBalance -= t.amount; }
      return acc;
    }, { totalIncome: 0, totalExpense: 0, onlineBalance: 0, cashBalance: 0 });
  }, [transactions]);

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onloadend = () => setFormData(prev => ({ ...prev, photo: reader.result as string }));
    reader.readAsDataURL(file);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTx: Transaction = {
      id: crypto.randomUUID(), amount: parseFloat(formData.amount), description: formData.description,
      category: 'Shalini Entry', paymentMethod: formData.paymentMethod, date: new Date(formData.date).toISOString(),
      type: formData.type, receiptImage: formData.photo || undefined
    };
    setTransactions(prev => [newTx, ...prev]);
    setIsAdding(false);
    setFormData({ amount: '', description: '', date: new Date().toISOString().split('T')[0], type: 'EXPENSE', paymentMethod: 'ONLINE', photo: null });
  };

  const finalizeDelete = (e: React.FormEvent) => {
    e.preventDefault();
    const getCodes = (date: Date) => {
      const h24 = date.getHours();
      const h12 = h24 % 12 || 12;
      const mm = date.getMinutes().toString().padStart(2, '0');
      return [h24.toString().padStart(2, '0') + mm, h12.toString().padStart(2, '0') + mm];
    };
    const validCodes = [...getCodes(new Date()), ...getCodes(new Date(Date.now() - 60000))];
    if (validCodes.includes(deletePassword)) {
      setTransactions(prev => prev.filter(t => t.id !== confirmDeleteId));
      setConfirmDeleteId(null); setDeletePassword(''); setDeleteError(false);
    } else { setDeleteError(true); setDeletePassword(''); }
  };

  const bgClass = isDark ? 'bg-[#050b14]' : 'bg-slate-100';

  return (
    <div className={`fixed inset-0 z-[100] flex flex-col overflow-y-auto animate-in fade-in duration-300 transition-colors ${bgClass} ${isDark ? 'text-blue-50' : 'text-slate-900'}`}>
      <header className={`${isDark ? 'bg-blue-950 border-blue-900' : 'bg-indigo-700 border-indigo-800 shadow-lg'} text-white p-4 sticky top-0 z-20 border-b`}>
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center border border-white/20">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight uppercase">Shalini</h1>
              <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest">Secure Flow</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg></button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6 space-y-6">
        <div className={`${isDark ? 'bg-blue-900 border-blue-800' : 'bg-indigo-600 border-indigo-700 shadow-xl'} rounded-[2.5rem] p-7 text-white flex flex-col md:flex-row justify-between gap-6 border transition-all`}>
           <div>
             <p className="text-[10px] font-black uppercase opacity-70 tracking-widest">Net Flow Savings</p>
             <h2 className="text-4xl font-black mt-1">₹{(stats.onlineBalance + stats.cashBalance).toLocaleString('en-IN')}</h2>
           </div>
           <div className="flex gap-4">
             <div className="bg-white/10 p-4 rounded-2xl border border-white/10 flex-1">
               <p className="text-[9px] font-black uppercase opacity-70">Online</p>
               <p className="text-lg font-bold">₹{stats.onlineBalance.toLocaleString('en-IN')}</p>
             </div>
             <div className="bg-white/10 p-4 rounded-2xl border border-white/10 flex-1">
               <p className="text-[9px] font-black uppercase opacity-70">Cash</p>
               <p className="text-lg font-bold">₹{stats.cashBalance.toLocaleString('en-IN')}</p>
             </div>
           </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className={`${isDark ? 'bg-[#0c1421] border-blue-900/50' : 'bg-white border-slate-200 shadow-sm'} rounded-3xl p-5 flex items-center justify-between border`}>
            <div><p className="text-emerald-500 text-[10px] font-black uppercase">Inflow</p><h3 className={`text-xl font-black ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>₹{stats.totalIncome.toLocaleString('en-IN')}</h3></div>
            <div className="bg-emerald-500/10 text-emerald-500 p-2 rounded-xl"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 11l5-5m0 0l5 5m-5-5v12"/></svg></div>
          </div>
          <div className={`${isDark ? 'bg-[#0c1421] border-blue-900/50' : 'bg-white border-slate-200 shadow-sm'} rounded-3xl p-5 flex items-center justify-between border`}>
            <div><p className="text-rose-500 text-[10px] font-black uppercase">Outflow</p><h3 className={`text-xl font-black ${isDark ? 'text-rose-500' : 'text-rose-600'}`}>₹{stats.totalExpense.toLocaleString('en-IN')}</h3></div>
            <div className="bg-rose-500/10 text-rose-500 p-2 rounded-xl"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 13l-5 5m0 0l-5-5m5 5V6"/></svg></div>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className={`${isDark ? 'bg-blue-950/50 border-blue-900/30' : 'bg-slate-200 border-slate-300 shadow-inner'} flex p-1 rounded-2xl border`}>
            <button onClick={() => setView('dashboard')} className={`px-4 py-2 text-[10px] font-black uppercase rounded-xl transition-all ${view === 'dashboard' ? 'bg-indigo-600 text-white shadow-lg' : (isDark ? 'text-blue-500 hover:text-blue-300' : 'text-slate-500 hover:text-slate-700')}`}>Stats</button>
            <button onClick={() => setView('history')} className={`px-4 py-2 text-[10px] font-black uppercase rounded-xl transition-all ${view === 'history' ? 'bg-indigo-600 text-white shadow-lg' : (isDark ? 'text-blue-500 hover:text-blue-300' : 'text-slate-500 hover:text-slate-700')}`}>Logs</button>
          </div>
          <button onClick={() => setIsAdding(true)} className="px-6 py-2.5 bg-indigo-600 text-white text-[10px] font-black uppercase rounded-2xl shadow-xl shadow-indigo-500/10 hover:bg-indigo-700 active:scale-95 transition-all">Add Record</button>
        </div>

        {view === 'dashboard' ? (
          <Dashboard transactions={transactions} reportTitle="Shalini Expense Details" theme={globalTheme} />
        ) : (
          <TransactionList 
            transactions={transactions} 
            onDelete={(id) => setConfirmDeleteId(id)} 
            onEdit={() => {}} 
            shaliniNumber={shaliniNumber} 
            theme={globalTheme} 
          />
        )}
      </main>

      {/* Adding Flow Modal */}
      {isAdding && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`${isDark ? 'bg-[#0c1421] border-blue-900/50' : 'bg-white border-slate-200 shadow-2xl'} w-full max-w-md rounded-[3rem] overflow-hidden border animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col`}>
            <div className={`${isDark ? 'bg-blue-950 border-blue-900' : 'bg-indigo-700 border-indigo-800'} p-6 text-white flex justify-between items-center border-b flex-shrink-0`}>
              <h2 className="text-lg font-black uppercase tracking-tight">New Flow Entry</h2>
              <button onClick={() => setIsAdding(false)} className="hover:bg-white/10 p-2 rounded-full"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"/></svg></button>
            </div>
            <form onSubmit={handleSubmit} className="p-7 space-y-5 overflow-y-auto no-scrollbar">
              <div className={`${isDark ? 'bg-blue-950/50 border-blue-900/30' : 'bg-slate-100 border-slate-200'} flex p-1 rounded-2xl border`}>
                {(['EXPENSE', 'INCOME'] as const).map(type => (
                  <button key={type} type="button" onClick={() => setFormData(prev => ({ ...prev, type }))} className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${formData.type === type ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}>{type}</button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-indigo-500 uppercase ml-1">Payment Method</label>
                <div className={`${isDark ? 'bg-blue-950/50 border-blue-900/30' : 'bg-slate-100 border-slate-200'} flex p-1 rounded-2xl border`}>
                  {(['ONLINE', 'CASH'] as const).map(m => (
                    <button key={m} type="button" onClick={() => setFormData(prev => ({ ...prev, paymentMethod: m }))} className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${formData.paymentMethod === m ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400'}`}>{m}</button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-indigo-500 uppercase ml-1">Amount</label>
                  <input type="number" required value={formData.amount} onChange={e => setFormData(prev => ({ ...prev, amount: e.target.value }))} className={`w-full border p-3.5 rounded-2xl text-lg font-black outline-none focus:ring-1 focus:ring-indigo-500 transition-all ${isDark ? 'bg-blue-950/50 border-blue-900/50 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} placeholder="0.00" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-indigo-500 uppercase ml-1">Date</label>
                  <input type="date" required value={formData.date} onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))} className={`w-full border p-3.5 rounded-2xl text-xs font-black outline-none focus:ring-1 focus:ring-indigo-500 transition-all ${isDark ? 'bg-blue-950/50 border-blue-900/50 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-indigo-500 uppercase ml-1">Description</label>
                <input type="text" value={formData.description} onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))} className={`w-full border p-3.5 rounded-2xl text-xs outline-none focus:ring-1 focus:ring-indigo-500 transition-all ${isDark ? 'bg-blue-950/50 border-blue-900/50 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} placeholder="Notes..." />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-indigo-500 uppercase ml-1">Attachment (Drag & Drop)</label>
                <div 
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`relative h-32 border-2 border-dashed rounded-[1.5rem] flex flex-col items-center justify-center transition-all overflow-hidden group ${isDragging ? 'border-indigo-500 bg-indigo-500/10' : (isDark ? 'border-blue-900/50 bg-blue-950/30' : 'border-slate-200 bg-slate-50')} ${formData.photo ? 'border-indigo-500' : ''}`}
                >
                  {formData.photo ? (
                    <div className="absolute inset-0 w-full h-full">
                      <img src={formData.photo} alt="Preview" className="w-full h-full object-cover" />
                      <button 
                        type="button" 
                        onClick={() => setFormData(prev => ({ ...prev, photo: null }))}
                        className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70 transition-all"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
                      </button>
                    </div>
                  ) : (
                    <>
                      <svg className={`w-8 h-8 mb-2 transition-transform duration-300 ${isDragging ? 'scale-125 text-indigo-500' : (isDark ? 'text-blue-900' : 'text-slate-300')}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                      </svg>
                      <p className={`text-[9px] font-black uppercase tracking-widest ${isDark ? 'text-blue-900' : 'text-slate-400'}`}>Drop Photo Here</p>
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="absolute inset-0 opacity-0 cursor-pointer" title="Click to upload" />
                    </>
                  )}
                </div>
              </div>

              <button type="submit" className="w-full bg-indigo-600 text-white py-4 mt-2 rounded-2xl font-black uppercase tracking-widest shadow-2xl hover:bg-indigo-700 transition-all text-xs active:scale-[0.98] flex-shrink-0">Save Record</button>
            </form>
          </div>
        </div>
      )}

      {/* Security Code Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-lg flex items-center justify-center p-4">
          <div className={`${isDark ? 'bg-[#0c1421] border-blue-900/50' : 'bg-white border-slate-200 shadow-2xl'} w-full max-sm rounded-[2.5rem] overflow-hidden border`}>
            <div className="p-8 text-center">
              <h3 className={`text-xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Security Code</h3>
              <p className="text-[10px] font-bold text-indigo-500 mt-2 uppercase tracking-widest">Enter device time to confirm</p>
              <form onSubmit={finalizeDelete} className="mt-8 space-y-6">
                <input 
                  type="password" 
                  inputMode="numeric" 
                  maxLength={4} 
                  required 
                  autoFocus 
                  value={deletePassword} 
                  onChange={(e) => setDeletePassword(e.target.value.replace(/\D/g, ''))} 
                  className={`w-full text-center text-4xl font-black tracking-[0.5em] py-5 border-2 rounded-2xl outline-none transition-all ${isDark ? 'bg-blue-950/50 border-blue-900 focus:border-indigo-500 text-white' : 'bg-slate-50 border-slate-200 focus:border-indigo-600 text-slate-900'} ${deleteError ? 'border-rose-500 text-rose-500' : ''}`} 
                />
                {deleteError && <p className="text-[10px] font-black text-rose-500 uppercase animate-bounce">Incorrect Code!</p>}
                <div className="flex space-x-3 pt-4">
                  <button type="button" onClick={() => setConfirmDeleteId(null)} className="flex-1 py-4 text-[10px] font-black uppercase text-slate-500 hover:text-slate-700 transition-colors">Cancel</button>
                  <button type="submit" className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase shadow-xl hover:bg-indigo-700 active:scale-95 transition-all">Confirm</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShaliniFlow;
