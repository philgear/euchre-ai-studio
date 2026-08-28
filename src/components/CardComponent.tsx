import React from 'react';
import { Card as CardType, Suit } from '../types/euchre';
import { SUIT_SYMBOLS, isRightBower, isLeftBower } from '../engine/euchre';

interface CardProps {
  card: CardType;
  trump: Suit | null;
  isPlayable?: boolean;
  isSelected?: boolean;
  isFaceDown?: boolean;
  onClick?: () => void;
}

export const CardComponent: React.FC<CardProps> = ({
  card,
  trump,
  isPlayable = true,
  isSelected = false,
  isFaceDown = false,
  onClick
}) => {
  if (isFaceDown) {
    return (
      <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-lg bg-gradient-to-br from-blue-900 via-indigo-950 to-slate-900 border-2 border-yellow-400/60 shadow-lg flex items-center justify-center select-none transform transition-transform hover:-translate-y-1">
        <div className="w-12 h-20 sm:w-16 sm:h-24 rounded border border-yellow-300/30 bg-blue-950/40 flex items-center justify-center">
          <span className="text-xl sm:text-2xl text-yellow-400/80 font-cinzel">⚜</span>
        </div>
      </div>
    );
  }

  const isRed = card.suit === 'HEARTS' || card.suit === 'DIAMONDS';
  const right = isRightBower(card, trump);
  const left = isLeftBower(card, trump);
  const isTrump = right || left || card.suit === trump;

  return (
    <button
      type="button"
      onClick={isPlayable ? onClick : undefined}
      disabled={!isPlayable}
      className={`
        relative w-16 h-24 sm:w-20 sm:h-28 rounded-lg bg-slate-50 dark:bg-zinc-100 text-zinc-950 border-2 shadow-md
        flex flex-col justify-between p-1.5 sm:p-2 select-none transition-all duration-200
        ${isSelected ? '-translate-y-3 ring-4 ring-yellow-400 shadow-xl' : ''}
        ${isPlayable ? 'hover:-translate-y-2 hover:shadow-xl cursor-pointer' : 'opacity-60 cursor-not-allowed'}
        ${isTrump ? 'border-amber-400 shadow-amber-500/20' : 'border-zinc-300 dark:border-zinc-400'}
      `}
    >
      {/* Top Left Corner */}
      <div className="flex flex-col items-start leading-none">
        <span className={`font-black text-sm sm:text-base font-cinzel ${isRed ? 'text-red-600' : 'text-zinc-950'}`}>
          {card.rank}
        </span>
        <span className={`text-xs sm:text-sm ${isRed ? 'text-red-600' : 'text-zinc-950'}`}>
          {SUIT_SYMBOLS[card.suit]}
        </span>
      </div>

      {/* Center Glyph & Bower Badge */}
      <div className="flex flex-col items-center justify-center my-auto">
        <span className={`text-2xl sm:text-3xl ${isRed ? 'text-red-600' : 'text-zinc-950'}`}>
          {SUIT_SYMBOLS[card.suit]}
        </span>
        {right && (
          <span className="text-[9px] font-black uppercase tracking-tighter bg-amber-400 text-black px-1 rounded shadow-sm">
            RIGHT
          </span>
        )}
        {left && (
          <span className="text-[9px] font-black uppercase tracking-tighter bg-amber-300 text-black px-1 rounded shadow-sm">
            LEFT
          </span>
        )}
      </div>

      {/* Bottom Right Corner (Inverted) */}
      <div className="flex flex-col items-end leading-none rotate-180">
        <span className={`font-black text-sm sm:text-base font-cinzel ${isRed ? 'text-red-600' : 'text-zinc-950'}`}>
          {card.rank}
        </span>
        <span className={`text-xs sm:text-sm ${isRed ? 'text-red-600' : 'text-zinc-950'}`}>
          {SUIT_SYMBOLS[card.suit]}
        </span>
      </div>
    </button>
  );
};
