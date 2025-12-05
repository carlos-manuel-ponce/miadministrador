import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, KeyRound } from 'lucide-react';

interface LoginProps {
  onSuccess: () => void;
}

const CORRECT_PIN = '451414';

export default function Login({ onSuccess }: LoginProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (pin === CORRECT_PIN) {
      localStorage.setItem('taskflow-authenticated', 'true');
      onSuccess();
    } else {
      setError(true);
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setPin('');
    }
  };

  const handlePinChange = (value: string) => {
    if (/^\d*$/.test(value) && value.length <= 6) {
      setPin(value);
      setError(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-8">
          <motion.div 
            className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(6,182,212,0.3)]"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", duration: 0.6 }}
          >
            <Lock className="w-10 h-10 text-white" />
          </motion.div>
          <h1 className="text-2xl font-bold text-white mb-2">Administrador de Tareas</h1>
          <p className="text-white/40 text-sm">Ingresa tu PIN para continuar</p>
        </div>

        <motion.form 
          onSubmit={handleSubmit}
          animate={shake ? { x: [-10, 10, -10, 10, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          <div className="relative">
            <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pin}
              onChange={(e) => handlePinChange(e.target.value)}
              placeholder="••••••"
              className={`
                w-full bg-white/[0.03] border rounded-xl pl-12 pr-4 py-4 text-center text-2xl tracking-[0.5em] font-mono
                focus:outline-none transition-all duration-300
                ${error 
                  ? 'border-red-500/50 focus:border-red-500' 
                  : 'border-white/10 focus:border-cyan-500/50 focus:shadow-[0_0_20px_rgba(6,182,212,0.15)]'}
              `}
              autoFocus
              data-testid="input-pin"
            />
          </div>

          {error && (
            <motion.p 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-red-400 text-sm text-center"
            >
              PIN incorrecto. Intenta de nuevo.
            </motion.p>
          )}

          <button
            type="submit"
            disabled={pin.length < 6}
            className={`
              w-full py-4 rounded-xl font-semibold text-sm transition-all duration-300
              ${pin.length === 6
                ? 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-[0_0_25px_rgba(6,182,212,0.4)] hover:shadow-[0_0_30px_rgba(6,182,212,0.6)]'
                : 'bg-white/10 text-white/30 cursor-not-allowed'}
            `}
            data-testid="button-login"
          >
            Ingresar
          </button>
        </motion.form>

        <div className="mt-8 flex justify-center gap-2">
          {[...Array(6)].map((_, i) => (
            <div 
              key={i}
              className={`w-2 h-2 rounded-full transition-all duration-200 ${
                i < pin.length ? 'bg-cyan-400 scale-125' : 'bg-white/20'
              }`}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
