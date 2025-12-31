
import React, { useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Transaction } from '../types';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

interface DashboardProps {
  transactions: Transaction[];
  reportTitle?: string;
  theme?: 'dark' | 'simple';
}

type Period = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ALL_TIME';

const COLORS = ['#6366f1', '#10b981', '#f43f5e', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#94a3b8'];

const Dashboard: React.FC<DashboardProps> = ({ transactions, reportTitle, theme = 'dark' }) => {
  const [period, setPeriod] = useState<Period>('WEEKLY');
  const [distType, setDistType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [showFilters, setShowFilters] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const isDark = theme === 'dark';

  const filteredData = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    return transactions.filter(t => {
      const tDate = new Date(t.date);
      let matchesPeriod = true;
      if (period === 'DAILY') matchesPeriod = tDate >= startOfToday;
      else if (period === 'WEEKLY') {
        const lastWeek = new Date();
        lastWeek.setDate(now.getDate() - 7);
        matchesPeriod = tDate >= lastWeek;
      }
      else if (period === 'MONTHLY') {
        const lastMonth = new Date();
        lastMonth.setMonth(now.getMonth() - 1);
        matchesPeriod = tDate >= lastMonth;
      }
      if (!matchesPeriod) return false;

      const tDateStr = t.date.split('T')[0];
      if (startDate && tDateStr < startDate) return false;
      if (endDate && tDateStr > endDate) return false;

      if (minAmount && t.amount < parseFloat(minAmount)) return false;
      if (maxAmount && t.amount > parseFloat(maxAmount)) return false;

      const query = searchQuery.toLowerCase();
      if (query && !t.category.toLowerCase().includes(query) && !t.description.toLowerCase().includes(query)) return false;

      return true;
    });
  }, [transactions, period, startDate, endDate, minAmount, maxAmount, searchQuery]);

  const stats = useMemo(() => {
    return filteredData.reduce((acc, t) => {
      if (t.type === 'INCOME') acc.income += t.amount;
      else acc.expense += t.amount;
      return acc;
    }, { income: 0, expense: 0 });
  }, [filteredData]);

  const chartData = useMemo(() => {
    const totalsByDate = filteredData.reduce((acc: any, t) => {
      const date = t.date.split('T')[0];
      if (!acc[date]) acc[date] = { income: 0, expense: 0 };
      if (t.type === 'INCOME') acc[date].income += t.amount;
      else acc[date].expense += t.amount;
      return acc;
    }, {});

    return Object.keys(totalsByDate).map(date => ({
      name: new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      income: totalsByDate[date].income,
      expense: totalsByDate[date].expense,
      rawDate: date
    })).sort((a, b) => a.rawDate.localeCompare(b.rawDate));
  }, [filteredData]);

  const categoryData = useMemo(() => {
    const totals = filteredData
      .filter(t => t.type === distType)
      .reduce((acc: any, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {});

    const totalVal = Object.values(totals).reduce((a: any, b: any) => a + b, 0) as number;

    return Object.keys(totals).map(name => ({
      name,
      value: totals[name],
      percentage: totalVal > 0 ? (totals[name] / totalVal) * 100 : 0
    })).sort((a, b) => b.value - a.value);
  }, [filteredData, distType]);

  const exportPDF = () => {
    const doc = new jsPDF() as any;
    doc.setFontSize(22);
    let finalTitle = reportTitle || 'Noks Expense - Financial Report';
    doc.text(finalTitle, 14, 22);
    
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30);
    doc.text(`Period: ${period} | Type: ${distType}`, 14, 36);

    // Section 1: Category Summary
    doc.setFontSize(14);
    doc.text('Category-wise Summary', 14, 48);
    doc.autoTable({
      startY: 52,
      head: [['Category', 'Amount (Rs)', 'Percentage']],
      body: categoryData.map(c => [c.name, c.value.toFixed(2), `${c.percentage.toFixed(1)}%`]),
      foot: [['Total', (distType === 'EXPENSE' ? stats.expense : stats.income).toFixed(2), '100%']],
      theme: 'grid',
      headStyles: { fillStyle: '#4f46e5' }
    });

    // Section 2: Transaction Details
    const finalY = (doc as any).lastAutoTable.finalY;
    doc.text('Detailed Transactions', 14, finalY + 15);
    doc.autoTable({
      startY: finalY + 20,
      head: [['Date', 'Type', 'Category', 'Description', 'Amount']],
      body: filteredData.map(t => [new Date(t.date).toLocaleDateString(), t.type, t.category, t.description, `Rs. ${t.amount.toFixed(2)}`]),
      foot: [['', '', '', 'NET SAVINGS', `Rs. ${(stats.income - stats.expense).toFixed(2)}`]],
    });

    doc.save(`${finalTitle.replace(/\s+/g, '_')}.pdf`);
  };

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();

    // Summary Sheet
    const wsSummary = XLSX.utils.json_to_sheet(categoryData.map(c => ({
      Category: c.name,
      'Total Amount (Rs)': c.value,
      'Percentage (%)': c.percentage.toFixed(2)
    })));
    XLSX.utils.book_append_sheet(wb, wsSummary, "Category Summary");

    // Details Sheet
    const wsDetails = XLSX.utils.json_to_sheet(filteredData.map(t => ({
      Date: new Date(t.date).toLocaleDateString(),
      Type: t.type,
      Category: t.category,
      Description: t.description,
      'Amount (Rs)': t.amount
    })));
    XLSX.utils.book_append_sheet(wb, wsDetails, "Transaction Details");

    XLSX.writeFile(wb, `${reportTitle?.replace(/\s+/g, '_') || 'Noks_Report'}.xlsx`);
  };

  const clearFilters = () => {
    setSearchQuery(''); setMinAmount(''); setMaxAmount(''); setStartDate(''); setEndDate(''); setPeriod('WEEKLY');
  };

  if (transactions.length === 0) {
    return (
      <div className={`rounded-xl p-8 text-center border border-dashed transition-colors duration-300 ${isDark ? 'bg-[#141417] border-slate-700' : 'bg-white border-slate-200'}`}>
        <h3 className={`text-lg font-semibold ${isDark ? 'text-slate-100' : 'text-slate-700'}`}>No data available</h3>
        <p className="text-slate-500 mt-2">Add transactions to generate reports.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={`${isDark ? 'bg-[#141417] border-slate-800' : 'bg-white border-slate-200 shadow-sm'} p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 transition-colors duration-300`}>
        <div className="flex items-center space-x-2">
          <div className={`${isDark ? 'bg-slate-900' : 'bg-slate-100'} p-1 rounded-lg flex border ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
            {(['DAILY', 'WEEKLY', 'MONTHLY', 'ALL_TIME'] as Period[]).map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-md text-[10px] font-black tracking-wider uppercase transition-all ${period === p ? 'bg-indigo-600 text-white shadow-lg' : (isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600')}`}
              >
                {p.replace('_', ' ')}
              </button>
            ))}
          </div>
          
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2 rounded-lg border transition-all ${showFilters ? 'bg-indigo-600 text-white border-indigo-600' : (isDark ? 'bg-slate-900 text-slate-500 border-slate-800' : 'bg-white text-slate-400 border-slate-200')}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <button onClick={exportPDF} className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors flex items-center text-[10px] font-black uppercase">
            <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            PDF Report
          </button>
          <button onClick={exportExcel} className="p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors flex items-center text-[10px] font-black uppercase">
            <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            Excel Data
          </button>
        </div>
      </div>

      {showFilters && (
        <div className={`${isDark ? 'bg-[#141417] border-slate-800' : 'bg-white border-slate-200 shadow-sm'} p-4 rounded-xl border animate-in slide-in-from-top-2 duration-200 space-y-4`}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2 space-y-1">
              <label className="text-[10px] font-black text-slate-500 uppercase">Search Keywords</label>
              <input type="text" placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={`w-full px-3 py-2 rounded-lg text-xs outline-none focus:ring-1 focus:ring-indigo-500 ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-500 uppercase">Min Amt</label>
              <input type="number" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} className={`w-full px-3 py-2 rounded-lg text-xs outline-none focus:ring-1 focus:ring-indigo-500 ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-500 uppercase">Max Amt</label>
              <input type="number" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} className={`w-full px-3 py-2 rounded-lg text-xs outline-none focus:ring-1 focus:ring-indigo-500 ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button onClick={clearFilters} className="text-[10px] font-black text-rose-500 uppercase">Clear Filters</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className={`${isDark ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-emerald-50 border-emerald-100'} p-3 rounded-xl text-center border`}>
          <p className={`text-[9px] font-bold uppercase ${isDark ? 'text-indigo-400' : 'text-emerald-700'}`}>Income</p>
          <p className={`text-base font-black ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>₹{stats.income.toLocaleString()}</p>
        </div>
        <div className={`${isDark ? 'bg-rose-500/10 border-rose-500/20' : 'bg-rose-50 border-rose-100'} p-3 rounded-xl text-center border`}>
          <p className={`text-[9px] font-bold uppercase ${isDark ? 'text-rose-400' : 'text-rose-700'}`}>Expense</p>
          <p className={`text-base font-black ${isDark ? 'text-rose-500' : 'text-rose-600'}`}>₹{stats.expense.toLocaleString()}</p>
        </div>
        <div className={`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200 shadow-sm'} p-3 rounded-xl text-center border`}>
          <p className={`text-[9px] font-bold uppercase ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Savings</p>
          <p className={`text-base font-black ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>₹{(stats.income - stats.expense).toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Trend Chart */}
        <div className={`${isDark ? 'bg-[#141417] border-slate-800' : 'bg-white border-slate-200 shadow-sm'} p-4 rounded-xl border transition-colors duration-300`}>
          <h3 className={`text-[10px] font-black uppercase tracking-wider mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Flow Trend</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#1e293b" : "#f1f5f9"} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: isDark ? '#64748b' : '#94a3b8' }} />
                <YAxis hide />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', border: 'none', borderRadius: '8px', color: isDark ? '#fff' : '#000', fontSize: '10px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Area type="monotone" dataKey="income" stroke="#10b981" fill="#10b981" fillOpacity={0.1} strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="expense" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.1} strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distribution & Table */}
        <div className={`${isDark ? 'bg-[#141417] border-slate-800' : 'bg-white border-slate-200 shadow-sm'} p-4 rounded-xl border transition-colors duration-300 space-y-4`}>
          <div className="flex items-center justify-between">
            <h3 className={`text-[10px] font-black uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Category Breakdown</h3>
            <div className={`flex p-0.5 rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
              <button onClick={() => setDistType('EXPENSE')} className={`px-2 py-0.5 text-[9px] font-black uppercase rounded transition-all ${distType === 'EXPENSE' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Exp</button>
              <button onClick={() => setDistType('INCOME')} className={`px-2 py-0.5 text-[9px] font-black uppercase rounded transition-all ${distType === 'INCOME' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Inc</button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="value" stroke="none">
                    {categoryData.map((e, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', border: 'none', borderRadius: '8px', color: isDark ? '#fff' : '#000', fontSize: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 overflow-y-auto max-h-48 pr-1 no-scrollbar">
              {categoryData.map((c, i) => (
                <div key={c.name} className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-bold">
                    <span className={isDark ? "text-slate-300" : "text-slate-700"}>{c.name}</span>
                    <span className={isDark ? "text-slate-400" : "text-slate-500"}>₹{c.value.toLocaleString()}</span>
                  </div>
                  <div className={`w-full h-1.5 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                    <div 
                      className="h-full rounded-full transition-all duration-500" 
                      style={{ 
                        width: `${c.percentage}%`, 
                        backgroundColor: COLORS[i % COLORS.length] 
                      }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`pt-2 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
            <table className="w-full text-left text-[10px]">
              <thead>
                <tr className={isDark ? "text-slate-500" : "text-slate-400"}>
                  <th className="pb-2 font-black uppercase">Category</th>
                  <th className="pb-2 font-black uppercase text-right">Total</th>
                  <th className="pb-2 font-black uppercase text-right">%</th>
                </tr>
              </thead>
              <tbody className={isDark ? "text-slate-300" : "text-slate-700"}>
                {categoryData.map(c => (
                  <tr key={c.name} className={`border-b border-transparent hover:border-slate-800 ${isDark ? 'hover:bg-slate-900/30' : 'hover:bg-slate-50'}`}>
                    <td className="py-2 font-bold">{c.name}</td>
                    <td className="py-2 text-right font-black">₹{c.value.toLocaleString()}</td>
                    <td className="py-2 text-right font-bold text-slate-500">{c.percentage.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
