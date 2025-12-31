
import React, { useState, useEffect } from 'react';
import { getFinancialTip } from '../services/geminiService';

interface SummaryCardsProps {
  income: number;
  expense: number;
  onlineBalance: number;
  cashBalance: number;
  transactions: any[];
  theme: 'dark' | 'simple';
}

const SummaryCards: React.FC<SummaryCardsProps> = ({ income, expense, onlineBalance, cashBalance, transactions, theme }) => {
  const [tip, setTip] = useState<string | null>(null);
  const isDark = theme === 'dark';

  useEffect(() => {
    if (transactions.length > 2) {
      getFinancialTip(transactions).then(setTip);
    }
  }, [transactions]);

  const totalBalance = onlineBalance + cashBalance;

  return (
    <div className="space-y-4">
      {/* Primary Balance Section */}
      <div className="bg-indigo-600 rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden group">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-indigo-200 text-[10px] font-black uppercase tracking-widest">Net Balance</p>
            <h2 className="text-4xl font-black">₹{totalBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</h2>
          </div>
          
          <div className="flex gap-4">
            <div className="bg-white/10 backdrop-blur-lg px-4 py-3 rounded-2xl border border-white/10 flex-1 min-w-[120px]">
              <p className="text-indigo-100 text-[9px] font-black uppercase mb-1">Online</p>
              <p className="text-lg font-bold">₹{onlineBalance.toLocaleString('en-IN')}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-lg px-4 py-3 rounded-2xl border border-white/10 flex-1 min-w-[120px]">
              <p className="text-indigo-100 text-[9px] font-black uppercase mb-1">Cash</p>
              <p className="text-lg font-bold">₹{cashBalance.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>
        <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
          <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/></svg>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Income Card */}
        <div className={`${isDark ? 'bg-[#141417] border-slate-800' : 'bg-white border-slate-200'} rounded-2xl p-5 shadow-sm border flex items-center justify-between hover:shadow-md transition-all`}>
          <div>
            <p className={`${isDark ? 'text-slate-500' : 'text-slate-400'} text-[10px] font-black uppercase tracking-widest mb-1`}>Total Flow In</p>
            <h3 className="text-xl font-black text-emerald-500">₹{income.toLocaleString('en-IN')}</h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 11l5-5m0 0l5 5m-5-5v12" /></svg>
          </div>
        </div>

        {/* Expense Card */}
        <div className={`${isDark ? 'bg-[#141417] border-slate-800' : 'bg-white border-slate-200'} rounded-2xl p-5 shadow-sm border flex items-center justify-between hover:shadow-md transition-all`}>
          <div>
            <p className={`${isDark ? 'text-slate-500' : 'text-slate-400'} text-[10px] font-black uppercase tracking-widest mb-1`}>Total Flow Out</p>
            <h3 className="text-xl font-black text-rose-500">₹{expense.toLocaleString('en-IN')}</h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 13l-5 5m0 0l-5-5m5 5V6" /></svg>
          </div>
        </div>
      </div>

      {tip && (
        <div className={`${isDark ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-indigo-50 border-indigo-100'} border rounded-2xl p-4 flex items-start space-x-4 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500`}>
          <div className="flex-shrink-0 w-10 h-10 bg-indigo-600 rounded-xl shadow-sm flex items-center justify-center text-white border border-indigo-400/30">
            <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>
          </div>
          <div className="flex-1">
            <p className={`${isDark ? 'text-indigo-400' : 'text-indigo-600'} text-[10px] font-black uppercase tracking-widest mb-1`}>Daily AI Financial Insight</p>
            <p className={`${isDark ? 'text-slate-200' : 'text-slate-700'} text-xs font-semibold leading-relaxed italic`}>
              "{tip}"
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default SummaryCards;
