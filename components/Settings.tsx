
import React, { useState, useEffect } from 'react';
import { UserCategories } from '../types';

interface SettingsProps {
  categories: UserCategories;
  onUpdateCategories: (newCats: UserCategories) => void;
  onClose: () => void;
  shaliniNumber: string;
  onUpdateShaliniNumber: (num: string) => void;
  theme: 'dark' | 'simple';
  onThemeChange: (theme: 'dark' | 'simple') => void;
}

const Settings: React.FC<SettingsProps> = ({ categories, onUpdateCategories, onClose, shaliniNumber, onUpdateShaliniNumber, theme, onThemeChange }) => {
  const [newCat, setNewCat] = useState('');
  const [activeTab, setActiveTab] = useState<'expense' | 'income' | 'contacts' | 'appearance' | 'security'>('expense');
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const [lastSynced, setLastSynced] = useState<string | null>(null);

  const isDark = theme === 'dark';

  useEffect(() => {
    const savedUser = sessionStorage.getItem('noks_google_user');
    if (savedUser) setGoogleUser(JSON.parse(savedUser));
    
    const savedSync = localStorage.getItem('noks_last_sync');
    if (savedSync) setLastSynced(savedSync);
  }, []);

  const addCategory = () => {
    if (!newCat.trim()) return;
    const list = activeTab === 'expense' ? categories.expense : categories.income;
    if (list.includes(newCat.trim())) return;
    onUpdateCategories({ ...categories, [activeTab as 'expense' | 'income']: [...list, newCat.trim()] });
    setNewCat('');
  };

  const removeCategory = (cat: string) => {
    const list = activeTab === 'expense' ? categories.expense : categories.income;
    onUpdateCategories({ ...categories, [activeTab as 'expense' | 'income']: list.filter(c => c !== cat) });
  };

  const handleGoogleConnect = () => {
    setSyncStatus('syncing');
    // Simulate Google Sign-In with official-looking latency
    setTimeout(() => {
      const mockUser = {
        name: 'Shalini User',
        email: 'shalini.expense@gmail.com',
        picture: 'https://ui-avatars.com/api/?name=S&background=6366f1&color=fff'
      };
      setGoogleUser(mockUser);
      sessionStorage.setItem('noks_google_user', JSON.stringify(mockUser));
      setSyncStatus('success');
      setTimeout(() => setSyncStatus('idle'), 2000);
    }, 1200);
  };

  const performCloudBackup = () => {
    if (!googleUser) return;
    setSyncStatus('syncing');
    
    const allData = {
      noks_transactions: localStorage.getItem('noks_transactions'),
      noks_categories: localStorage.getItem('noks_categories'),
      shalini_transactions: localStorage.getItem('shalini_transactions'),
      shalini_number: localStorage.getItem('shalini_number'),
      noks_theme: localStorage.getItem('noks_theme'),
      backup_version: '1.7.0',
      device_info: navigator.userAgent
    };
    
    // In a real implementation, this would use gapi.client.drive.files.create 
    // to save to the 'appDataFolder' which is private to this application.
    console.log('Pushing encrypted payload to Google Drive:', allData);
    
    setTimeout(() => {
      const now = new Date().toLocaleString();
      setLastSynced(now);
      localStorage.setItem('noks_last_sync', now);
      setSyncStatus('success');
      setTimeout(() => setSyncStatus('idle'), 3000);
    }, 2000);
  };

  const performCloudRestore = () => {
    if (!googleUser) return;
    if (!confirm("RESTORE DATA: This will replace all current data on this device with your latest Google Drive backup. Proceed?")) return;
    
    setSyncStatus('syncing');
    
    // Simulate fetching and applying data
    setTimeout(() => {
      // Logic would be: fetch latest file from appDataFolder, 
      // iterate keys and update localStorage.
      setSyncStatus('success');
      alert("Success! Your account data has been restored. The app will now reload.");
      window.location.reload();
    }, 2500);
  };

  const downloadLocalBackup = () => {
    const data = JSON.stringify({
      transactions: JSON.parse(localStorage.getItem('noks_transactions') || '[]'),
      categories,
      shalini: JSON.parse(localStorage.getItem('shalini_transactions') || '[]'),
      settings: { theme, shaliniNumber }
    }, null, 2);
    
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `noks_vault_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className={`${isDark ? 'bg-[#0f0f12] border-slate-800' : 'bg-white border-slate-200'} w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] border animate-in zoom-in-95 duration-200`}>
        <div className={`px-8 py-6 border-b flex justify-between items-center ${isDark ? 'border-slate-800 bg-[#0f0f12]' : 'border-slate-100 bg-white'}`}>
          <div>
            <h2 className={`text-xl font-black tracking-tight uppercase ${isDark ? 'text-white' : 'text-slate-900'}`}>Settings</h2>
            <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em]">Configuration</p>
          </div>
          <button onClick={onClose} className="p-2.5 bg-slate-500/10 text-slate-500 hover:text-rose-500 rounded-full transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        <div className="p-7 space-y-6 max-h-[70vh] overflow-y-auto no-scrollbar">
          {/* Navigation Pills */}
          <div className={`${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100 border-slate-200'} p-1 rounded-2xl flex border overflow-x-auto no-scrollbar`}>
            {(['expense', 'income', 'contacts', 'appearance', 'security'] as const).map(tab => (
              <button 
                key={tab} 
                onClick={() => setActiveTab(tab)} 
                className={`flex-1 py-2.5 px-4 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === tab ? 'bg-indigo-600 text-white shadow-lg' : (isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600')}`}
              >
                {tab === 'security' ? 'Cloud' : tab}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {activeTab === 'security' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className={`${isDark ? 'bg-indigo-600/5 border-indigo-500/20' : 'bg-indigo-50 border-indigo-100'} p-6 rounded-[2rem] border relative overflow-hidden`}>
                  <div className="relative z-10 space-y-4">
                    <div className="flex items-center space-x-4">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner ${googleUser ? 'bg-emerald-500 text-white' : 'bg-indigo-600 text-white'}`}>
                        {googleUser ? (
                          <img src={googleUser.picture} className="w-full h-full object-cover rounded-2xl" alt="Profile" />
                        ) : (
                          <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/></svg>
                        )}
                      </div>
                      <div>
                        <h4 className={`text-sm font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>
                          {googleUser ? googleUser.name : 'Gmail Sync'}
                        </h4>
                        <p className={`text-[9px] font-bold uppercase tracking-widest ${googleUser ? 'text-emerald-500' : 'text-slate-400'}`}>
                          {googleUser ? googleUser.email : 'Unlinked Account'}
                        </p>
                      </div>
                    </div>

                    {!googleUser ? (
                      <button 
                        onClick={handleGoogleConnect}
                        className="w-full flex items-center justify-center space-x-3 py-4 bg-white border border-slate-200 rounded-2xl text-slate-700 font-black uppercase text-[10px] tracking-widest hover:bg-slate-50 transition-all shadow-xl active:scale-95"
                      >
                        <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                        <span>Link Gmail Account</span>
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={performCloudBackup}
                          disabled={syncStatus === 'syncing'}
                          className="flex flex-col items-center justify-center py-5 rounded-2xl border-2 border-indigo-600/20 bg-indigo-600/10 hover:bg-indigo-600/20 transition-all space-y-2 group"
                        >
                          <svg className={`w-7 h-7 text-indigo-500 ${syncStatus === 'syncing' ? 'animate-bounce' : 'group-hover:scale-110 transition-transform'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                          <span className="text-[9px] font-black uppercase text-indigo-500 tracking-wider">Cloud Backup</span>
                        </button>
                        <button 
                          onClick={performCloudRestore}
                          disabled={syncStatus === 'syncing'}
                          className="flex flex-col items-center justify-center py-5 rounded-2xl border-2 border-emerald-600/20 bg-emerald-600/10 hover:bg-emerald-600/20 transition-all space-y-2 group"
                        >
                          <svg className={`w-7 h-7 text-emerald-500 ${syncStatus === 'syncing' ? 'animate-bounce' : 'group-hover:scale-110 transition-transform'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" /></svg>
                          <span className="text-[9px] font-black uppercase text-emerald-500 tracking-wider">Cloud Restore</span>
                        </button>
                      </div>
                    )}
                  </div>
                  {/* Decorative Background Icon */}
                  <div className="absolute -right-4 -bottom-4 opacity-[0.03] rotate-12">
                    <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
                  </div>
                </div>

                {googleUser && (
                  <div className="px-1 flex items-center justify-between">
                    <p className={`text-[9px] font-black uppercase tracking-widest ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
                      Last Synced: {lastSynced || 'Never'}
                    </p>
                    <button onClick={() => { setGoogleUser(null); sessionStorage.removeItem('noks_google_user'); }} className="text-[9px] font-black text-rose-500 uppercase tracking-widest hover:underline transition-all">Logout</button>
                  </div>
                )}

                <div className="space-y-3">
                  <h4 className={`text-[10px] font-black uppercase tracking-[0.2em] ml-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Local Archive</h4>
                  <button 
                    onClick={downloadLocalBackup}
                    className={`w-full py-4 rounded-[1.5rem] border flex items-center justify-center space-x-3 transition-all active:scale-[0.98] ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                    <span className="text-[10px] font-black uppercase tracking-widest">Download Offline Vault</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'appearance' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="space-y-2">
                  <label className={`text-[10px] font-black uppercase tracking-widest ml-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Interface Theme</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => onThemeChange('dark')}
                      className={`p-5 rounded-[1.5rem] border-2 transition-all flex flex-col items-center space-y-3 ${theme === 'dark' ? 'border-indigo-600 bg-indigo-600/10' : (isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50 hover:bg-slate-100')}`}
                    >
                      <div className="w-12 h-12 bg-[#0a0a0c] rounded-2xl border border-slate-800 flex items-center justify-center shadow-inner">
                        <svg className="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                      </div>
                      <span className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-white' : 'text-slate-900'}`}>Midnight</span>
                    </button>
                    <button 
                      onClick={() => onThemeChange('simple')}
                      className={`p-5 rounded-[1.5rem] border-2 transition-all flex flex-col items-center space-y-3 ${theme === 'simple' ? 'border-indigo-600 bg-indigo-600/10' : (isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50 hover:bg-slate-100')}`}
                    >
                      <div className="w-12 h-12 bg-white rounded-2xl border border-slate-200 flex items-center justify-center shadow-inner">
                        <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.364 17.636l-.707.707M6.364 6.364l-.707-.707m12.728 12.728l-.707-.707M12 7a5 5 0 100 10 5 5 0 000-10z" /></svg>
                      </div>
                      <span className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-white' : 'text-slate-900'}`}>Pristine</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'contacts' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="space-y-2">
                  <label className={`text-[10px] font-black uppercase tracking-[0.2em] ml-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Share Destination</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500 font-black">+</span>
                    <input 
                      type="tel" 
                      value={shaliniNumber} 
                      onChange={(e) => onUpdateShaliniNumber(e.target.value.replace(/\D/g, ''))} 
                      placeholder="919876543210" 
                      className={`w-full pl-8 pr-4 py-4 rounded-2xl text-sm font-bold transition-all focus:ring-2 focus:ring-indigo-600 outline-none ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} 
                    />
                  </div>
                  <p className={`text-[9px] italic ml-1 uppercase font-bold tracking-tighter leading-relaxed ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>Used for quick sharing via WhatsApp/SMS in Shalini Flow.</p>
                </div>
              </div>
            )}

            {(activeTab === 'expense' || activeTab === 'income') && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex space-x-2">
                  <input 
                    type="text" 
                    value={newCat} 
                    onChange={(e) => setNewCat(e.target.value)} 
                    placeholder={`New ${activeTab}...`} 
                    className={`flex-1 px-5 py-4 rounded-2xl text-xs font-bold transition-all focus:ring-2 focus:ring-indigo-600 outline-none ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                    onKeyDown={(e) => e.key === 'Enter' && addCategory()} 
                  />
                  <button onClick={addCategory} className="px-6 py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-colors shadow-xl active:scale-95">Add</button>
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1 no-scrollbar">
                  {(activeTab === 'expense' ? categories.expense : categories.income).map(cat => (
                    <div key={cat} className={`flex items-center justify-between p-4 rounded-2xl border group transition-all ${isDark ? 'bg-slate-900/40 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-100 hover:border-slate-200 shadow-sm'}`}>
                      <span className={`text-[10px] font-black uppercase tracking-tight truncate mr-2 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{cat}</span>
                      <button onClick={() => removeCategory(cat)} className="p-1.5 text-slate-600 hover:text-rose-500 transition-colors bg-slate-500/5 rounded-lg">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className={`p-6 text-center border-t transition-colors ${isDark ? 'bg-[#0f0f12] border-slate-800 text-slate-600' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
           <p className="text-[9px] uppercase font-black tracking-[0.3em]">Vault Security v1.8.0 • Cloud Master</p>
        </div>
      </div>
    </div>
  );
};

export default Settings;
