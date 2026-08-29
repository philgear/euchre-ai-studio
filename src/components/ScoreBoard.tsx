import React from 'react';
import { GameState } from '../types/euchre';
import { SUIT_SYMBOLS } from '../engine/euchre';
import { Trophy, Shield } from 'lucide-react';

interface ScoreBoardProps {
  state: GameState;
}

export const ScoreBoard: React.FC<ScoreBoardProps> = ({ state }) => {
  return (
    <div className="bg-slate-900/90 backdrop-blur-md border-2 border-yellow-500/40 rounded-xl p-3 sm:p-4 shadow-xl flex flex-wrap items-center justify-between gap-4 font-cinzel">
      {/* Team 0 (You & Partner) */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-yellow-400 text-black rounded-lg shadow-md font-black">
          <Trophy className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs text-yellow-300 font-bold uppercase tracking-wider">You & Partner</div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-white">{state.scores[0]}</span>
            <span className="text-xs text-zinc-400 font-mono">/ 10 pts</span>
          </div>
        </div>
      </div>

      {/* Center Round / Trump Telemetry */}
      <div className="flex items-center gap-4 px-4 py-1.5 bg-black/50 border border-yellow-400/20 rounded-lg">
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400">Trump</div>
          <div className="text-lg font-black text-yellow-400 flex items-center justify-center gap-1">
            {state.trumpSuit ? (
              <>
                <span className={state.trumpSuit === 'HEARTS' || state.trumpSuit === 'DIAMONDS' ? 'text-red-500' : 'text-white'}>
                  {SUIT_SYMBOLS[state.trumpSuit]}
                </span>
                <span className="text-xs font-mono">{state.trumpSuit}</span>
              </>
            ) : (
              <span className="text-xs text-zinc-500 italic">Bidding...</span>
            )}
          </div>
        </div>

        <div className="w-px h-8 bg-zinc-700" />

        <div className="text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400">Tricks</div>
          <div className="text-sm font-mono font-bold text-white flex items-center justify-center gap-1">
            <span className="text-yellow-400">{state.tricksWon[0]}</span>
            <span className="text-zinc-600">-</span>
            <span className="text-rose-400">{state.tricksWon[1]}</span>
          </div>
        </div>
      </div>

      {/* Team 1 (Opponents) */}
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-xs text-rose-300 font-bold uppercase tracking-wider">Opponents</div>
          <div className="flex items-baseline justify-end gap-2">
            <span className="text-2xl sm:text-3xl font-black text-white">{state.scores[1]}</span>
            <span className="text-xs text-zinc-400 font-mono">/ 10 pts</span>
          </div>
        </div>
        <div className="p-2 bg-rose-600 text-white rounded-lg shadow-md font-black">
          <Shield className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
