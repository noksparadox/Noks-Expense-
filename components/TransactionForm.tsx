
import React, { useState, useEffect } from 'react';
import { Transaction, TransactionType, UserCategories, PaymentMethod } from '../types';
import { analyzeReceipt } from '../services/geminiService';

interface TransactionFormProps {
  categories: UserCategories;
  onClose: () => void;
  onSubmit: (data: any) => void;
  initialData?: Transaction;
  onNavigateToSettings: () => void;
  theme: 'dark' | 'simple';
}

const TransactionForm: React.FC<TransactionFormProps> = ({ categories, onClose, onSubmit, initialData, onNavigateToSettings, theme }) => {
  const [type, setType] = useState<TransactionType>(initialData?.type || 'EXPENSE');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialData?.paymentMethod || 'ONLINE');
  const [amount, setAmount] = useState(initialData?.amount?.toString() || '');
  const [category, setCategory] = useState(initialData?.category || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [date, setDate] = useState(initialData ? initialData.date.split('T')[0] : new Date().toISOString().split('T')[0]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [preview, setPreview] = useState<string | null>(initialData?.receiptImage || null);

  const isDark = theme === 'dark';
  const currentCategories = type === 'EXPENSE' ? categories.expense : categories.income;

  useEffect(() => {
    if (!category && currentCategories.length > 0) setCategory(currentCategories[0]);
  }, [type, currentCategories]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setPreview(base64);
        if (type === 'EXPENSE' && categories.expense.length > 0) {
          setIsAnalyzing(true);
          const result = await analyzeReceipt(base64, categories.expense);
          if (result) {
            setAmount(result.amount?.toString() || amount);
            setDescription(result.description || description);
            if (categories.expense.includes(result.category)) setCategory(result.category);
          }
          setIsAnalyzing(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category || !date) return;
    const data = {
      ...(initialData || {}),
      type, paymentMethod, amount: parseFloat(amount), category, description,
      date: new Date(date).toISOString(), receiptImage: preview || undefined
    };
    onSubmit(data);
  };

  const inputClass = `w-full px-4 py-3 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold transition-all ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 shadow-sm'} border`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className={`${isDark ? 'bg-[#141417] border-slate-800' : 'bg-white border-slate-200 shadow-2xl'} w-full max-w-lg rounded-3xl overflow-hidden animate-in zoom-in-95 duration-200 border`}>
        <div className={`px-6 py-5 border-b flex justify-between items-center ${isDark ? 'border-slate-800 bg-[#141417]' : 'border-slate-100 bg-white'}`}>
          <h2 className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{initialData ? 'Edit Entry' : 'New Entry'}</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-indigo-600 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto custom-scrollbar">
          <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'} flex p-1 rounded-2xl border`}>
            <button type="button" onClick={() => setType('EXPENSE')} className={`flex-1 py-2.5 px-4 rounded-xl text-[10px] font-black uppercase transition-all ${type === 'EXPENSE' ? (isDark ? 'bg-slate-800 text-rose-500 shadow-lg' : 'bg-white text-rose-600 shadow-md') : 'text-slate-500'}`}>Expense</button>
            <button type="button" onClick={() => setType('INCOME')} className={`flex-1 py-2.5 px-4 rounded-xl text-[10px] font-black uppercase transition-all ${type === 'INCOME' ? (isDark ? 'bg-slate-800 text-emerald-500 shadow-lg' : 'bg-white text-emerald-600 shadow-md') : 'text-slate-500'}`}>Income</button>
          </div>

          <div className="space-y-1.5">
            <label className={`text-[9px] font-black uppercase tracking-widest ml-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Payment Mode</label>
            <div className={`${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'} flex p-1 rounded-2xl border`}>
              <button type="button" onClick={() => setPaymentMethod('ONLINE')} className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase transition-all flex items-center justify-center space-x-2 ${paymentMethod === 'ONLINE' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500'}`}>Online</button>
              <button type="button" onClick={() => setPaymentMethod('CASH')} className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase transition-all flex items-center justify-center space-x-2 ${paymentMethod === 'CASH' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500'}`}>Cash</button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className={`text-[9px] font-black uppercase tracking-widest ml-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                <input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className={`${inputClass} pl-10 text-lg`} placeholder="0.00" />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className={`text-[9px] font-black uppercase tracking-widest ml-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputClass} text-sm appearance-none`}>
                {currentCategories.map(cat => <option key={cat} value={cat} className={isDark ? "bg-slate-900" : "bg-white"}>{cat}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className={`text-[9px] font-black uppercase tracking-widest ml-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Date</label>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={`${inputClass} text-sm`} />
            </div>
            <div className="space-y-1.5">
              <label className={`text-[9px] font-black uppercase tracking-widest ml-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Description</label>
              <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputClass} text-sm`} placeholder="Notes..." />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className={`text-[9px] font-black uppercase tracking-widest ml-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Receipt / Photo</label>
            <div className="flex items-center space-x-4">
              <label className={`flex-1 flex flex-col items-center justify-center h-28 border-2 border-dashed rounded-2xl transition-all cursor-pointer relative overflow-hidden group ${isDark ? 'bg-slate-900/50 border-slate-800 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'}`}>
                {preview ? <img src={preview} alt="Receipt" className="w-full h-full object-cover" /> : (
                  <>
                    <svg className="h-10 w-10 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /></svg>
                    <span className="mt-2 text-[9px] text-slate-500 font-black uppercase tracking-widest">Scan or Take Photo</span>
                  </>
                )}
                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
              </label>
              {isAnalyzing && (
                <div className="w-20 flex flex-col items-center justify-center text-indigo-500">
                   <div className="w-6 h-6 border-4 border-current border-t-transparent rounded-full animate-spin"></div>
                   <span className="text-[8px] mt-2 font-black uppercase">Scanning</span>
                </div>
              )}
            </div>
          </div>

          <button type="submit" className="w-full py-4 px-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-2xl hover:bg-indigo-700 active:scale-[0.98] transition-all text-xs">
            {initialData ? 'Update Record' : 'Save Transaction'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default TransactionForm;
