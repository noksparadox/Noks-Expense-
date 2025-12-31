
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Transaction } from '../types';

interface TransactionListProps {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  onEdit: (t: Transaction) => void;
  shaliniNumber?: string;
  theme?: 'dark' | 'simple';
}

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc' | 'category-asc';

const TransactionList: React.FC<TransactionListProps> = ({ transactions, onDelete, onEdit, shaliniNumber, theme = 'dark' }) => {
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');
  const [methodFilter, setMethodFilter] = useState<'ALL' | 'ONLINE' | 'CASH'>('ALL');
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const isDark = theme === 'dark';

  // Debounce search query to prevent excessive re-filtering on every keystroke
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(localSearchQuery);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [localSearchQuery]);

  const filteredAndSorted = useMemo(() => {
    let result = transactions.filter(t => {
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (methodFilter !== 'ALL' && t.paymentMethod !== methodFilter) return false;
      
      const query = debouncedSearchQuery.toLowerCase();
      const matchesSearch = t.category.toLowerCase().includes(query) || 
                          t.description.toLowerCase().includes(query);
      if (!matchesSearch) return false;
      
      if (minAmount && t.amount < parseFloat(minAmount)) return false;
      if (maxAmount && t.amount > parseFloat(maxAmount)) return false;
      
      const tDate = new Date(t.date).toISOString().split('T')[0];
      if (startDate && tDate < startDate) return false;
      if (endDate && tDate > endDate) return false;
      
      return true;
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': return new Date(b.date).getTime() - new Date(a.date).getTime();
        case 'date-asc': return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'amount-desc': return b.amount - a.amount;
        case 'amount-asc': return a.amount - b.amount;
        case 'category-asc': return a.category.localeCompare(b.category);
        default: return 0;
      }
    });

    return result;
  }, [transactions, typeFilter, methodFilter, debouncedSearchQuery, minAmount, maxAmount, startDate, endDate, sortBy]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(undefined, { 
      month: 'short', day: 'numeric'
    });
  };

  const generateMessage = (t: Transaction) => {
    return `*Noks Expense Update* 💸\n------------------\n*Type:* ${t.type}\n*Amount:* ₹${t.amount.toLocaleString('en-IN')}\n*Method:* ${t.paymentMethod}\n*Category:* ${t.category}\n*Notes:* ${t.description || 'N/A'}\n\n_Shared from Noks Expense_`;
  };

  const shareWhatsApp = (t: Transaction) => {
    const text = encodeURIComponent(generateMessage(t));
    window.open(shaliniNumber ? `https://wa.me/${shaliniNumber}?text=${text}` : `https://wa.me/?text=${text}`, '_blank');
  };

  const shareSMS = (t: Transaction) => {
    const text = encodeURIComponent(generateMessage(t));
    window.location.href = shaliniNumber ? `sms:${shaliniNumber}?body=${text}` : `sms:?body=${text}`;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent, id: string) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.touches[0].clientX;
    if (diff > 50) {
      setRevealedId(id);
      touchStartX.current = null;
    } else if (diff < -50) {
      setRevealedId(null);
      touchStartX.current = null;
    }
  };

  const clearFilters = () => {
    setLocalSearchQuery(''); setMinAmount(''); setMaxAmount(''); setStartDate(''); setEndDate('');
    setTypeFilter('ALL'); setMethodFilter('ALL'); setSortBy('date-desc');
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <span className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </span>
            <input 
              type="text"
              placeholder="Filter transactions..."
              value={localSearchQuery}
              onChange={(e) => setLocalSearchQuery(e.target.value)}
              className={`w-full pl-9 pr-4 py-2.5 rounded-2xl text-xs focus:ring-2 focus:ring-indigo-600 outline-none transition-all ${isDark ? 'bg-[#141417] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-sm'}`}
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className={`pl-8 pr-4 py-2 border rounded-xl text-[10px] font-bold uppercase appearance-none focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer ${isDark ? 'bg-[#141417] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-700 shadow-sm'}`}
              >
                <option value="date-desc">Newest</option>
                <option value="amount-desc">High</option>
                <option value="amount-asc">Low</option>
              </select>
            </div>
            
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 rounded-lg border transition-all ${showFilters ? 'bg-indigo-600 text-white border-indigo-600' : (isDark ? 'bg-slate-900 text-slate-500 border-slate-800' : 'bg-white text-slate-500 border-slate-200')}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="space-y-1.5">
            <div className={`flex p-0.5 rounded-xl border ${isDark ? 'bg-slate-900/50 border-slate-800/50' : 'bg-slate-200/50 border-slate-200'}`}>
              {(['ALL', 'INCOME', 'EXPENSE'] as const).map(f => (
                <button key={f} onClick={() => setTypeFilter(f)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${typeFilter === f ? 'bg-indigo-600 text-white shadow-lg' : (isDark ? 'text-slate-500' : 'text-slate-500 hover:bg-slate-200')}`}>{f}</button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <div className={`flex p-0.5 rounded-xl border ${isDark ? 'bg-slate-900/50 border-slate-800/50' : 'bg-slate-200/50 border-slate-200'}`}>
              {(['ALL', 'ONLINE', 'CASH'] as const).map(m => (
                <button key={m} onClick={() => setMethodFilter(m)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${methodFilter === m ? 'bg-indigo-600 text-white shadow-lg' : (isDark ? 'text-slate-500' : 'text-slate-500 hover:bg-slate-200')}`}>{m}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl shadow-xl border overflow-hidden transition-colors duration-300 ${isDark ? 'bg-[#141417] border-slate-800 divide-y divide-slate-800' : 'bg-white border-slate-200 divide-y divide-slate-100'}`}>
        {filteredAndSorted.length === 0 ? (
          <div className={`p-12 text-center font-bold text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No entries matched filters.</div>
        ) : (
          filteredAndSorted.map(t => (
            <div 
              key={t.id} 
              className="relative overflow-hidden group"
              onTouchStart={handleTouchStart}
              onTouchMove={(e) => handleTouchMove(e, t.id)}
            >
              <div 
                className={`flex items-center justify-between p-4 transition-transform duration-300 relative z-10 ${revealedId === t.id ? '-translate-x-[180px]' : 'translate-x-0'} ${isDark ? 'bg-[#141417]' : 'bg-white'}`}
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 border border-white/5 ${t.type === 'INCOME' ? (isDark ? 'bg-emerald-500/10 text-emerald-500' : 'bg-emerald-50 text-emerald-600') : (isDark ? 'bg-rose-500/10 text-rose-500' : 'bg-rose-50 text-rose-600')}`}>
                    {t.receiptImage ? <img src={t.receiptImage} className="w-full h-full object-cover rounded-2xl" alt="Receipt" /> : <span className="font-black text-lg">{t.category.charAt(0)}</span>}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className={`font-bold text-sm tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{t.category}</h4>
                      <span className={`flex items-center space-x-1 text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md border transition-colors ${
                        t.paymentMethod === 'ONLINE' 
                          ? (isDark ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' : 'bg-indigo-50 text-indigo-600 border-indigo-100')
                          : (isDark ? 'bg-amber-500/10 text-amber-500 border-amber-500/30' : 'bg-amber-50 text-amber-600 border-amber-100')
                      }`}>
                        {t.paymentMethod === 'ONLINE' ? (
                          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" /></svg>
                        ) : (
                          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                        )}
                        <span>{t.paymentMethod}</span>
                      </span>
                    </div>
                    <p className={`text-[10px] font-medium mt-1 truncate max-w-[120px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{t.description || 'No notes'}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="text-right mr-2">
                    <p className={`font-black text-sm ${t.type === 'INCOME' ? 'text-emerald-500' : 'text-rose-500'}`}>{t.type === 'INCOME' ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}</p>
                    <p className={`text-[9px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>{formatDate(t.date)}</p>
                  </div>
                  
                  <button 
                    onClick={() => setRevealedId(revealedId === t.id ? null : t.id)}
                    className={`p-2 rounded-full transition-all ${revealedId === t.id ? 'rotate-180 bg-indigo-600 text-white' : (isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500')}`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              </div>

              <div className={`absolute inset-y-0 right-0 flex items-center px-4 space-x-2 border-l transition-opacity duration-300 ${isDark ? 'bg-indigo-600/10 border-slate-800' : 'bg-slate-50 border-slate-100'} ${revealedId === t.id ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                <button onClick={() => shareWhatsApp(t)} className="w-9 h-9 flex items-center justify-center bg-emerald-500/20 text-emerald-500 rounded-xl hover:bg-emerald-500/30 transition-colors" title="WhatsApp">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                </button>
                <button onClick={() => shareSMS(t)} className="w-9 h-9 flex items-center justify-center bg-blue-500/20 text-blue-500 rounded-xl hover:bg-blue-500/30 transition-colors" title="SMS">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                </button>
                <button onClick={() => { onEdit(t); setRevealedId(null); }} className="w-9 h-9 flex items-center justify-center bg-indigo-500/20 text-indigo-500 rounded-xl hover:bg-indigo-500/30 transition-colors" title="Edit">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                <button onClick={() => { onDelete(t.id); setRevealedId(null); }} className="w-9 h-9 flex items-center justify-center bg-rose-500/20 text-rose-500 rounded-xl hover:bg-rose-500/30 transition-colors" title="Delete">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TransactionList;
