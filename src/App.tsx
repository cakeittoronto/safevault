/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Minus, 
  History, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Trash2,
  ChevronDown,
  ChevronUp,
  Vault,
  Trello as Bill
} from 'lucide-react';

// --- Types ---

type TransactionType = 'deposit' | 'withdrawal';

interface Denominations {
  [key: string]: number; // bill value as string -> count
}

interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  timestamp: number;
  note: string;
  denominations: Denominations;
}

// --- Constants ---

const BILL_VALUES = [100, 50, 20, 10, 5, 2, 1];

// --- Utilities ---

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

const cn = (...classes: string[]) => classes.filter(Boolean).join(' ');

// --- Components ---

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [activeForm, setActiveForm] = useState<TransactionType | null>(null);
  
  // Form State
  const [formDenominations, setFormDenominations] = useState<Denominations>(
    BILL_VALUES.reduce((acc, val) => ({ ...acc, [val]: 0 }), {})
  );
  const [formNote, setFormNote] = useState('');

  // Persist to localStorage
  useEffect(() => {
    const saved = localStorage.getItem('safevault_transactions');
    if (saved) {
      try {
        setTransactions(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load transactions', e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('safevault_transactions', JSON.stringify(transactions));
  }, [transactions]);

  // Derived State
  const inventory = useMemo(() => {
    const inv: Denominations = BILL_VALUES.reduce((acc, val) => ({ ...acc, [val]: 0 }), {});
    transactions.forEach(t => {
      Object.entries(t.denominations).forEach(([val, count]) => {
        if (t.type === 'deposit') {
          inv[val] = (inv[val] || 0) + count;
        } else {
          inv[val] = (inv[val] || 0) - count;
        }
      });
    });
    return inv;
  }, [transactions]);

  const totalBalance = useMemo(() => {
    return Object.entries(inventory).reduce((acc, [val, count]) => acc + (Number(val) * count), 0);
  }, [inventory]);

  const formTotal = useMemo(() => {
    return Object.entries(formDenominations).reduce((acc, [val, count]) => acc + (Number(val) * count), 0);
  }, [formDenominations]);

  // Handlers
  const handleAddTransaction = () => {
    if (formTotal === 0) return;

    // For withdrawals, check if we have enough of each denomination
    if (activeForm === 'withdrawal') {
      const insufficient = Object.entries(formDenominations).some(([val, count]) => (inventory[val] || 0) < count);
      if (insufficient) {
        alert("Insufficient denominations for this withdrawal.");
        return;
      }
    }

    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      type: activeForm!,
      amount: formTotal,
      timestamp: Date.now(),
      note: formNote,
      denominations: { ...formDenominations }
    };

    setTransactions([newTransaction, ...transactions]);
    resetForm();
  };

  const resetForm = () => {
    setActiveForm(null);
    setFormDenominations(BILL_VALUES.reduce((acc, val) => ({ ...acc, [val]: 0 }), {}));
    setFormNote('');
  };

  const deleteTransaction = (id: string) => {
    if (confirm("Delete this transaction? This will update your balance and history.")) {
      setTransactions(transactions.filter(t => t.id !== id));
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex justify-between items-center bg-[#E4E3E0] sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <Vault className="w-8 h-8" strokeWidth={1.5} />
          <h1 className="text-2xl font-bold tracking-tighter uppercase italic font-serif">SafeVault</h1>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="p-2 hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors rounded-full"
            title="Toggle History"
          >
            <History className="w-6 h-6" />
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-12">
        {/* Balance Display */}
        <section className="text-center py-12 border-b border-[#141414]/10">
          <p className="text-xs uppercase tracking-widest opacity-50 mb-2 font-mono">Current Reserves</p>
          <motion.h2 
            key={totalBalance}
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-8xl md:text-9xl font-mono font-bold tracking-tight"
          >
            {formatCurrency(totalBalance)}
          </motion.h2>
        </section>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={() => setActiveForm('deposit')}
            className={cn(
              "flex flex-col items-center justify-center p-8 border border-[#141414] transition-all",
              activeForm === 'deposit' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414] hover:text-[#E4E3E0]"
            )}
          >
            <Plus className="w-8 h-8 mb-2" />
            <span className="text-xs font-bold uppercase tracking-widest">Deposit</span>
          </button>
          <button 
            onClick={() => setActiveForm('withdrawal')}
            className={cn(
              "flex flex-col items-center justify-center p-8 border border-[#141414] transition-all",
              activeForm === 'withdrawal' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414] hover:text-[#E4E3E0]"
            )}
          >
            <Minus className="w-8 h-8 mb-2" />
            <span className="text-xs font-bold uppercase tracking-widest">Withdraw</span>
          </button>
        </div>

        {/* Transaction Form */}
        <AnimatePresence mode="wait">
          {activeForm && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border border-[#141414] bg-[#E4E3E0]"
            >
              <div className="p-6 space-y-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-serif italic text-sm uppercase opacity-50">
                    {activeForm === 'deposit' ? 'Registering Deposit' : 'Registering Withdrawal'}
                  </h3>
                  <button onClick={resetForm} className="text-xs font-bold uppercase underline">Cancel</button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {BILL_VALUES.map(val => (
                    <div key={val} className="p-4 border border-[#141414]/20 flex flex-col items-center">
                      <span className="text-xs font-mono mb-2 opacity-50">${val} Bill</span>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => setFormDenominations(prev => ({ 
                            ...prev, 
                            [val]: Math.max(0, (prev[val] || 0) - 1) 
                          }))}
                          className="hover:scale-110 active:scale-95"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="text-2xl font-mono min-w-[2ch] text-center">
                          {formDenominations[val] || 0}
                        </span>
                        <button 
                          onClick={() => setFormDenominations(prev => ({ 
                            ...prev, 
                            [val]: (prev[val] || 0) + 1 
                          }))}
                          className="hover:scale-110 active:scale-95"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      {activeForm === 'withdrawal' && (
                        <span className="text-[10px] mt-1 opacity-40 font-mono">
                          (Max: {inventory[val] || 0})
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest block">Note / Memo</label>
                  <input 
                    type="text" 
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                    placeholder="e.g. Monthly rent, Gift, etc."
                    className="w-full bg-transparent border-b border-[#141414] p-2 focus:outline-none placeholder:opacity-30"
                  />
                </div>

                <div className="pt-4 flex justify-between items-center">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase opacity-50 font-mono">Total Transaction Amount</span>
                    <span className="text-4xl font-mono">{formatCurrency(formTotal)}</span>
                  </div>
                  <button 
                    onClick={handleAddTransaction}
                    disabled={formTotal === 0}
                    className="bg-[#141414] text-[#E4E3E0] px-8 py-4 font-bold uppercase tracking-widest disabled:opacity-30 disabled:cursor-not-allowed hover:invert transition-all"
                  >
                    Confirm {activeForm}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Inventory Table */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-[#141414] pb-2">
            <Bill className="w-5 h-5" />
            <h3 className="text-xs font-bold uppercase tracking-widest">Denomination Breakdown</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-px bg-[#141414]">
            {BILL_VALUES.map(val => (
              <div key={val} className="bg-[#E4E3E0] p-4 text-center">
                <div className="text-[10px] opacity-50 font-mono mb-1 uppercase tracking-tighter">${val}</div>
                <div className="text-2xl font-mono">{inventory[val] || 0}</div>
              </div>
            ))}
          </div>
        </section>

        {/* History Log */}
        {showHistory && (
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 pt-12"
          >
            <div className="flex items-center justify-between border-b-2 border-[#141414] pb-2">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5" />
                <h3 className="text-xs font-bold uppercase tracking-widest">Transaction Vault Log</h3>
              </div>
              <span className="text-[10px] font-mono opacity-50">{transactions.length} Records</span>
            </div>

            <div className="space-y-1">
              {transactions.length === 0 ? (
                <div className="p-12 text-center opacity-30 italic font-serif">Empty ledger. Start with a deposit.</div>
              ) : (
                transactions.map((t) => (
                  <div 
                    key={t.id} 
                    className="group border-b border-[#141414]/10 p-4 hover:bg-[#141414] hover:text-[#E4E3E0] transition-all flex items-center gap-4"
                  >
                    <div className={cn(
                      "p-2 border rounded-full",
                      t.type === 'deposit' ? "border-green-800 text-green-800 group-hover:bg-green-800 group-hover:text-white" : "border-red-800 text-red-800 group-hover:bg-red-800 group-hover:text-white"
                    )}>
                      {t.type === 'deposit' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <span className="font-mono text-lg">{formatCurrency(t.amount)}</span>
                        <span className="text-[10px] opacity-50 font-mono">
                          {new Date(t.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs italic font-serif opacity-70">
                          {t.note || (t.type === 'deposit' ? 'Personal Deposit' : 'Personal Withdrawal')}
                        </span>
                        <div className="flex gap-2 items-center">
                          <span className="text-[9px] font-mono opacity-40">
                            {Object.entries(t.denominations)
                              .filter(([, count]) => count > 0)
                              .map(([v, c]) => `${c}x$${v}`)
                              .join(' ')}
                          </span>
                          <button 
                            onClick={() => deleteTransaction(t.id)}
                            className="p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-400"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.section>
        )}
      </main>

      {/* Footer Meta */}
      <footer className="max-w-4xl mx-auto p-12 text-center opacity-30 border-t border-[#141414]/10 mt-12 pb-24">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Vault className="w-4 h-4" />
          <span className="text-[10px] uppercase tracking-[0.3em] font-bold">SafeVault System v1.0</span>
        </div>
        <p className="text-[9px] font-mono">Local Persistence Active • End-to-End Encryption Placeholder • Property of User</p>
      </footer>
    </div>
  );
}

