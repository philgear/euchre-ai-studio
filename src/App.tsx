import React, { useState, useEffect } from 'react';
import { GameState, Card, Suit, PlayerId, GamePhase } from './types/euchre';
import {
  createDeck,
  SUITS,
  SUIT_SYMBOLS,
  isLegalPlay,
  determineTrickWinner,
  chooseAiBid,
  chooseAiCardToPlay,
  getEffectiveSuit
} from './engine/euchre';
import { CardComponent } from './components/CardComponent';
import { ScoreBoard } from './components/ScoreBoard';
import { EuchreGeminiCoach } from './services/gemini';
import { Sparkles, RefreshCw, Volume2, VolumeX, MessageSquare, Play } from 'lucide-react';

const coach = new EuchreGeminiCoach();

const INITIAL_PLAYERS = [
  { id: 0 as PlayerId, name: 'You (South)', isHuman: true, hand: [], team: 0 as const },
  { id: 1 as PlayerId, name: 'West (AI)', isHuman: false, hand: [], team: 1 as const },
  { id: 2 as PlayerId, name: 'Partner (North AI)', isHuman: false, hand: [], team: 0 as const },
  { id: 3 as PlayerId, name: 'East (AI)', isHuman: false, hand: [], team: 1 as const },
];

export const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    deck: [],
    players: INITIAL_PLAYERS,
    dealer: 0,
    currentTurn: 1,
    phase: 'DEALING',
    upCard: null,
    trumpSuit: null,
    makerPlayer: null,
    isGoingAlone: false,
    alonePlayer: null,
    currentTrick: { leadSuit: null, cards: [], winner: null },
    trickHistory: [],
    tricksWon: [0, 0],
    scores: [0, 0],
    messageLog: ['Welcome to Euchre AI Studio! Deal the cards to begin.']
  });

  const [aiComment, setAiComment] = useState<string>("Welcome partner! Ready to take 5 tricks?");
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Start fresh hand
  const startNewHand = () => {
    const deck = createDeck();
    const p0Hand = deck.slice(0, 5);
    const p1Hand = deck.slice(5, 10);
    const p2Hand = deck.slice(10, 15);
    const p3Hand = deck.slice(15, 20);
    const upCard = deck[20];

    const nextDealer = ((gameState.dealer + 1) % 4) as PlayerId;
    const firstBidder = ((nextDealer + 1) % 4) as PlayerId;

    const newPlayers = [
      { ...INITIAL_PLAYERS[0], hand: p0Hand },
      { ...INITIAL_PLAYERS[1], hand: p1Hand },
      { ...INITIAL_PLAYERS[2], hand: p2Hand },
      { ...INITIAL_PLAYERS[3], hand: p3Hand }
    ];

    setGameState(prev => ({
      ...prev,
      deck,
      players: newPlayers,
      dealer: nextDealer,
      currentTurn: firstBidder,
      phase: 'BID_ROUND_1',
      upCard,
      trumpSuit: null,
      makerPlayer: null,
      isGoingAlone: false,
      alonePlayer: null,
      currentTrick: { leadSuit: null, cards: [], winner: null },
      trickHistory: [],
      tricksWon: [0, 0],
      messageLog: [`Dealer is ${newPlayers[nextDealer].name}. ${upCard.rank}${SUIT_SYMBOLS[upCard.suit]} turned up.`]
    }));
  };

  useEffect(() => {
    startNewHand();
  }, []);

  // Handle AI Turns
  useEffect(() => {
    if (gameState.phase === 'BID_ROUND_1') {
      const player = gameState.players[gameState.currentTurn];
      if (!player.isHuman) {
        const timer = setTimeout(() => {
          const isPartner = (gameState.currentTurn === 2 && gameState.dealer === 0) || (gameState.currentTurn === 0 && gameState.dealer === 2);
          const isDealer = gameState.currentTurn === gameState.dealer;
          const { orderUp, goAlone } = chooseAiBid(player.hand, gameState.upCard!.suit, isDealer, isPartner);

          if (orderUp) {
            handleOrderUp(gameState.currentTurn, goAlone);
          } else {
            handlePassBid(gameState.currentTurn);
          }
        }, 900);
        return () => clearTimeout(timer);
      }
    } else if (gameState.phase === 'BID_ROUND_2') {
      const player = gameState.players[gameState.currentTurn];
      if (!player.isHuman) {
        const timer = setTimeout(() => {
          const otherSuits = SUITS.filter(s => s !== gameState.upCard!.suit);
          let chosenSuit: Suit | null = null;

          for (const s of otherSuits) {
            const { orderUp } = chooseAiBid(player.hand, s, false, false);
            if (orderUp) {
              chosenSuit = s;
              break;
            }
          }

          // Stick the dealer
          if (!chosenSuit && gameState.currentTurn === gameState.dealer) {
            chosenSuit = otherSuits[0];
          }

          if (chosenSuit) {
            handleNameTrump(gameState.currentTurn, chosenSuit, false);
          } else {
            handlePassBidRound2(gameState.currentTurn);
          }
        }, 900);
        return () => clearTimeout(timer);
      }
    } else if (gameState.phase === 'PLAYING_TRICK') {
      const player = gameState.players[gameState.currentTurn];
      if (!player.isHuman) {
        const timer = setTimeout(() => {
          const partnerId = (player.id + 2) % 4;
          const isPartnerWinning = gameState.currentTrick.cards.some(c => c.playerId === partnerId);
          const cardToPlay = chooseAiCardToPlay(player.hand, gameState.currentTrick, gameState.trumpSuit, isPartnerWinning);
          playCard(player.id, cardToPlay);
        }, 800);
        return () => clearTimeout(timer);
      }
    }
  }, [gameState.phase, gameState.currentTurn]);

  // Player Actions
  const handleOrderUp = (bidder: PlayerId, goAlone: boolean) => {
    const trump = gameState.upCard!.suit;
    // Dealer picks up card
    const dealerPlayer = gameState.players[gameState.dealer];
    const newDealerHand = [...dealerPlayer.hand, gameState.upCard!];

    // If dealer is AI, discard lowest card
    let finalDealerHand = newDealerHand;
    if (!dealerPlayer.isHuman) {
      const nonTrumps = newDealerHand.filter(c => getEffectiveSuit(c, trump) !== trump);
      const discard = nonTrumps.length > 0 ? nonTrumps[0] : newDealerHand[0];
      finalDealerHand = newDealerHand.filter(c => c.id !== discard.id);
    }

    const updatedPlayers = gameState.players.map(p => {
      if (p.id === gameState.dealer) return { ...p, hand: finalDealerHand };
      return p;
    });

    const makerName = gameState.players[bidder].name;
    const firstLeader = ((gameState.dealer + 1) % 4) as PlayerId;

    setGameState(prev => ({
      ...prev,
      players: updatedPlayers,
      phase: dealerPlayer.isHuman ? 'DEALER_DISCARD' : 'PLAYING_TRICK',
      trumpSuit: trump,
      makerPlayer: bidder,
      isGoingAlone: goAlone,
      alonePlayer: goAlone ? bidder : null,
      currentTurn: dealerPlayer.isHuman ? gameState.dealer : firstLeader,
      messageLog: [`${makerName} ordered up the ${trump}!`, ...prev.messageLog]
    }));

    coach.getTableCommentary(`${makerName} ordered up trump ${trump}`, gameState).then(setAiComment);
  };

  const handlePassBid = (bidder: PlayerId) => {
    const nextBidder = ((bidder + 1) % 4) as PlayerId;
    if (bidder === gameState.dealer) {
      setGameState(prev => ({
        ...prev,
        phase: 'BID_ROUND_2',
        currentTurn: nextBidder,
        messageLog: ['All passed on the turned card. Naming trump open!', ...prev.messageLog]
      }));
    } else {
      setGameState(prev => ({
        ...prev,
        currentTurn: nextBidder,
        messageLog: [`${prev.players[bidder].name} passed.`, ...prev.messageLog]
      }));
    }
  };

  const handleNameTrump = (bidder: PlayerId, suit: Suit, goAlone: boolean) => {
    const firstLeader = ((gameState.dealer + 1) % 4) as PlayerId;
    const makerName = gameState.players[bidder].name;

    setGameState(prev => ({
      ...prev,
      phase: 'PLAYING_TRICK',
      trumpSuit: suit,
      makerPlayer: bidder,
      isGoingAlone: goAlone,
      alonePlayer: goAlone ? bidder : null,
      currentTurn: firstLeader,
      messageLog: [`${makerName} named ${suit} as Trump!`, ...prev.messageLog]
    }));

    coach.getTableCommentary(`${makerName} named trump ${suit}`, gameState).then(setAiComment);
  };

  const handlePassBidRound2 = (bidder: PlayerId) => {
    const nextBidder = ((bidder + 1) % 4) as PlayerId;
    setGameState(prev => ({
      ...prev,
      currentTurn: nextBidder,
      messageLog: [`${prev.players[bidder].name} passed on naming trump.`, ...prev.messageLog]
    }));
  };

  const handleHumanDealerDiscard = (card: Card) => {
    const newHand = gameState.players[0].hand.filter(c => c.id !== card.id);
    const updatedPlayers = gameState.players.map(p => p.id === 0 ? { ...p, hand: newHand } : p);
    const firstLeader = ((gameState.dealer + 1) % 4) as PlayerId;

    setGameState(prev => ({
      ...prev,
      players: updatedPlayers,
      phase: 'PLAYING_TRICK',
      currentTurn: firstLeader,
      messageLog: ['You discarded and picked up the trump card.', ...prev.messageLog]
    }));
  };

  const playCard = (playerId: PlayerId, card: Card) => {
    const player = gameState.players[playerId];
    const newHand = player.hand.filter(c => c.id !== card.id);
    const updatedPlayers = gameState.players.map(p => p.id === playerId ? { ...p, hand: newHand } : p);

    const leadSuit = gameState.currentTrick.leadSuit || getEffectiveSuit(card, gameState.trumpSuit);
    const newTrickCards = [...gameState.currentTrick.cards, { playerId, card }];

    // Check if trick is complete (4 cards, or 3 if someone is going alone)
    const expectedCards = gameState.isGoingAlone ? 3 : 4;

    if (newTrickCards.length === expectedCards) {
      const fullTrick = { leadSuit, cards: newTrickCards, winner: null };
      const winner = determineTrickWinner(fullTrick, gameState.trumpSuit);
      const winnerTeam = gameState.players[winner].team;

      const newTricksWon: [number, number] = [
        gameState.tricksWon[0] + (winnerTeam === 0 ? 1 : 0),
        gameState.tricksWon[1] + (winnerTeam === 1 ? 1 : 0)
      ];

      setGameState(prev => ({
        ...prev,
        players: updatedPlayers,
        currentTrick: { leadSuit, cards: newTrickCards, winner },
        tricksWon: newTricksWon,
        messageLog: [`${prev.players[winner].name} took the trick!`, ...prev.messageLog]
      }));

      setTimeout(() => {
        // Check if hand is complete (5 tricks)
        const totalTricks = newTricksWon[0] + newTricksWon[1];
        if (totalTricks === 5) {
          scoreHand(newTricksWon);
        } else {
          // Next trick
          setGameState(prev => ({
            ...prev,
            currentTurn: winner,
            currentTrick: { leadSuit: null, cards: [], winner: null }
          }));
        }
      }, 1500);

    } else {
      let nextTurn = ((playerId + 1) % 4) as PlayerId;
      // Skip alone partner
      if (gameState.isGoingAlone && nextTurn === ((gameState.alonePlayer! + 2) % 4)) {
        nextTurn = ((nextTurn + 1) % 4) as PlayerId;
      }

      setGameState(prev => ({
        ...prev,
        players: updatedPlayers,
        currentTurn: nextTurn,
        currentTrick: { leadSuit, cards: newTrickCards, winner: null }
      }));
    }
  };

  const scoreHand = (tricks: [number, number]) => {
    const makerTeam = gameState.players[gameState.makerPlayer!].team;
    const makerTricks = tricks[makerTeam];
    let pointsAwarded = 0;
    let winningTeam = makerTeam;

    if (makerTricks >= 3) {
      if (makerTricks === 5) {
        pointsAwarded = gameState.isGoingAlone ? 4 : 2;
      } else {
        pointsAwarded = 1;
      }
    } else {
      // Euchred!
      winningTeam = makerTeam === 0 ? 1 : 0;
      pointsAwarded = 2;
    }

    const newScores: [number, number] = [
      gameState.scores[0] + (winningTeam === 0 ? pointsAwarded : 0),
      gameState.scores[1] + (winningTeam === 1 ? pointsAwarded : 0)
    ];

    const isGameOver = newScores[0] >= 10 || newScores[1] >= 10;

    setGameState(prev => ({
      ...prev,
      scores: newScores,
      phase: isGameOver ? 'GAME_OVER' : 'HAND_SUMMARY',
      messageLog: [
        isGameOver
          ? `🏆 GAME OVER! Team ${winningTeam === 0 ? 'You & Partner' : 'Opponents'} Won the Match!`
          : `Hand complete. ${winningTeam === 0 ? 'Your team' : 'Opponents'} scored ${pointsAwarded} point(s)!`,
        ...prev.messageLog
      ]
    }));
  };

  const humanPlayer = gameState.players[0];

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6 bg-slate-950 text-white font-sans selection:bg-yellow-400 selection:text-black">
      {/* Header & Scoreboard */}
      <header className="max-w-6xl mx-auto w-full space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🃏</span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black font-cinzel tracking-tight text-yellow-400">
                Euchre AI Studio
              </h1>
              <p className="text-xs text-zinc-400 font-mono">Powered by Google Gemini 3.7 Strategic Intelligence</p>
            </div>
          </div>

          <button
            onClick={() => {
              setGameState(prev => ({ ...prev, scores: [0, 0] }));
              startNewHand();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold text-yellow-300 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>New Game</span>
          </button>
        </div>

        <ScoreBoard state={gameState} />
      </header>

      {/* Main Card Table Area */}
      <main className="max-w-6xl mx-auto w-full my-auto py-6">
        <div className="felt-table rounded-3xl border-8 border-amber-950 p-6 sm:p-10 relative min-h-[500px] flex flex-col justify-between items-center shadow-2xl">
          
          {/* North Seat: Partner */}
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1 bg-black/60 rounded-full border border-yellow-400/40 text-xs font-cinzel">
              <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
              <span className="font-bold text-yellow-300">Partner (North AI)</span>
              {gameState.currentTurn === 2 && <span className="text-[10px] bg-yellow-400 text-black px-1 rounded font-mono">TURN</span>}
            </div>
            <div className="flex -space-x-8 sm:-space-x-10">
              {gameState.players[2].hand.map(c => (
                <CardComponent key={c.id} card={c} trump={gameState.trumpSuit} isFaceDown={true} />
              ))}
            </div>
          </div>

          {/* West Seat vs Center Trick Arena vs East Seat */}
          <div className="w-full flex items-center justify-between my-4">
            
            {/* West Seat */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-1 px-2.5 py-1 bg-black/60 rounded-full border border-rose-400/40 text-xs font-cinzel">
                <span className="font-bold text-rose-300">West</span>
                {gameState.currentTurn === 1 && <span className="text-[10px] bg-yellow-400 text-black px-1 rounded font-mono">TURN</span>}
              </div>
              <div className="flex flex-col -space-y-16">
                {gameState.players[1].hand.map(c => (
                  <CardComponent key={c.id} card={c} trump={gameState.trumpSuit} isFaceDown={true} />
                ))}
              </div>
            </div>

            {/* Center Trick Arena & Bidding Box */}
            <div className="flex flex-col items-center justify-center p-6 bg-black/40 border border-yellow-400/30 rounded-2xl min-w-[280px] sm:min-w-[340px] min-h-[220px] shadow-inner relative">
              
              {/* Bidding UpCard */}
              {(gameState.phase === 'BID_ROUND_1' || gameState.phase === 'BID_ROUND_2') && gameState.upCard && (
                <div className="flex flex-col items-center gap-2 animate-fade-in">
                  <div className="text-xs uppercase font-cinzel text-yellow-300 tracking-wider">Turned Card</div>
                  <CardComponent card={gameState.upCard} trump={null} isPlayable={false} />
                  
                  {gameState.phase === 'BID_ROUND_1' && gameState.currentTurn === 0 && (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => handleOrderUp(0, false)}
                        className="px-3 py-1.5 bg-yellow-400 text-black font-extrabold rounded text-xs shadow hover:bg-yellow-300 cursor-pointer"
                      >
                        Order Up
                      </button>
                      <button
                        onClick={() => handleOrderUp(0, true)}
                        className="px-3 py-1.5 bg-amber-500 text-black font-extrabold rounded text-xs shadow hover:bg-amber-400 cursor-pointer"
                      >
                        Go Alone
                      </button>
                      <button
                        onClick={() => handlePassBid(0)}
                        className="px-3 py-1.5 bg-slate-800 text-white font-bold rounded text-xs border border-slate-600 hover:bg-slate-700 cursor-pointer"
                      >
                        Pass
                      </button>
                    </div>
                  )}

                  {gameState.phase === 'BID_ROUND_2' && gameState.currentTurn === 0 && (
                    <div className="flex flex-col items-center gap-2 mt-2">
                      <div className="text-[11px] text-zinc-300">Name Trump Suit:</div>
                      <div className="flex gap-1.5">
                        {SUITS.filter(s => s !== gameState.upCard!.suit).map(suit => (
                          <button
                            key={suit}
                            onClick={() => handleNameTrump(0, suit, false)}
                            className="px-2.5 py-1 bg-yellow-400 text-black font-bold rounded text-xs hover:bg-yellow-300 cursor-pointer"
                          >
                            {SUIT_SYMBOLS[suit]} {suit}
                          </button>
                        ))}
                        <button
                          onClick={() => handlePassBidRound2(0)}
                          className="px-2.5 py-1 bg-slate-800 text-white font-bold rounded text-xs border border-slate-600 hover:bg-slate-700 cursor-pointer"
                        >
                          Pass
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Active Trick Cards */}
              {gameState.phase === 'PLAYING_TRICK' && (
                <div className="grid grid-cols-2 gap-4 place-items-center">
                  {gameState.currentTrick.cards.map(pc => (
                    <div key={pc.playerId} className="flex flex-col items-center gap-1">
                      <span className="text-[10px] font-mono text-zinc-400">{gameState.players[pc.playerId].name}</span>
                      <CardComponent card={pc.card} trump={gameState.trumpSuit} isPlayable={false} />
                    </div>
                  ))}
                  {gameState.currentTrick.cards.length === 0 && (
                    <div className="col-span-2 text-xs text-zinc-400 italic">Waiting for lead...</div>
                  )}
                </div>
              )}

              {/* Hand Summary Modal */}
              {gameState.phase === 'HAND_SUMMARY' && (
                <div className="flex flex-col items-center gap-3">
                  <div className="text-sm font-bold text-yellow-300 font-cinzel">Hand Complete!</div>
                  <button
                    onClick={startNewHand}
                    className="px-4 py-2 bg-yellow-400 text-black font-black rounded-lg text-xs shadow-lg hover:bg-yellow-300 cursor-pointer flex items-center gap-1.5"
                  >
                    <Play className="w-4 h-4" />
                    <span>Next Deal</span>
                  </button>
                </div>
              )}
            </div>

            {/* East Seat */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-1 px-2.5 py-1 bg-black/60 rounded-full border border-rose-400/40 text-xs font-cinzel">
                <span className="font-bold text-rose-300">East</span>
                {gameState.currentTurn === 3 && <span className="text-[10px] bg-yellow-400 text-black px-1 rounded font-mono">TURN</span>}
              </div>
              <div className="flex flex-col -space-y-16">
                {gameState.players[3].hand.map(c => (
                  <CardComponent key={c.id} card={c} trump={gameState.trumpSuit} isFaceDown={true} />
                ))}
              </div>
            </div>
          </div>

          {/* South Seat: You (Human) */}
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1 bg-black/60 rounded-full border border-yellow-400/40 text-xs font-cinzel">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
              <span className="font-bold text-yellow-300">You (South)</span>
              {gameState.currentTurn === 0 && <span className="text-[10px] bg-green-500 text-black font-black px-1.5 rounded font-mono animate-bounce">YOUR TURN</span>}
            </div>

            {/* Human Hand Cards */}
            <div className="flex -space-x-4 sm:-space-x-2 justify-center">
              {humanPlayer.hand.map(c => {
                const playable = gameState.phase === 'DEALER_DISCARD'
                  ? true
                  : gameState.phase === 'PLAYING_TRICK' && gameState.currentTurn === 0
                    ? isLegalPlay(c, humanPlayer.hand, gameState.currentTrick.leadSuit, gameState.trumpSuit)
                    : false;

                return (
                  <CardComponent
                    key={c.id}
                    card={c}
                    trump={gameState.trumpSuit}
                    isPlayable={playable}
                    onClick={() => {
                      if (gameState.phase === 'DEALER_DISCARD') {
                        handleHumanDealerDiscard(c);
                      } else if (gameState.phase === 'PLAYING_TRICK' && gameState.currentTurn === 0) {
                        playCard(0, c);
                      }
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Footer Coach Banner */}
      <footer className="max-w-6xl mx-auto w-full bg-slate-900/90 border border-yellow-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-yellow-400 text-black rounded-xl font-bold shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold font-cinzel text-yellow-300 flex items-center gap-1.5">
              <span>Gemini 3.7 AI Partner & Strategic Coach</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-200 italic font-sans mt-0.5">
              "{aiComment}"
            </p>
          </div>
        </div>

        <div className="text-right text-[11px] font-mono text-zinc-400">
          Standard 24-Card Midwest Rules • Right & Left Bowers Active
        </div>
      </footer>
    </div>
  );
};
