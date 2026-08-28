import { GoogleGenAI } from '@google/genai';
import { Card, Suit, PlayerId, GameState } from '../types/euchre';
import { SUIT_SYMBOLS } from '../engine/euchre';

export class EuchreGeminiCoach {
  private ai: GoogleGenAI | null = null;

  constructor() {
    this.init();
  }

  private init() {
    try {
      const apiKey = (typeof process !== 'undefined' && process.env?.['API_KEY']) ||
                     (typeof window !== 'undefined' && window.localStorage?.getItem('GEMINI_API_KEY')) ||
                     '';
      if (apiKey) {
        this.ai = new GoogleGenAI({ apiKey });
      } else {
        this.ai = new GoogleGenAI({});
      }
    } catch (e) {
      console.warn('Gemini client initialized with fallback.');
    }
  }

  async getTableCommentary(event: string, state: GameState): Promise<string> {
    try {
      if (!this.ai) this.init();
      const prompt = `
You are a witty, friendly, and expert Midwestern Euchre card partner seated at the card table with the player.
Current Score: Team (You & Partner) ${state.scores[0]} - ${state.scores[1]} Opponents.
Trump: ${state.trumpSuit ? state.trumpSuit + ' ' + SUIT_SYMBOLS[state.trumpSuit] : 'None yet'}.
Recent Action: ${event}

Provide 1 short, cheerful sentence (under 15 words) of authentic card table commentary or encouragement. Keep it warm, sharp, and good-natured.
`;

      const res = await this.ai!.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
      });

      return res.text?.trim() || "Good lead, partner! Let's march for the sweep.";
    } catch (e) {
      const fallbacks = [
        "Nice card! We've got them right where we want them.",
        "Keep the pressure on—we're hunting for all five tricks!",
        "Smart lead, partner. Let's make this trump count.",
        "Watch the Left Bower, they might be holding the off-suit Ace."
      ];
      return fallbacks[Math.floor(Math.random() * fallbacks.length)];
    }
  }

  async getHandAnalysis(hand: Card[], trump: Suit | null): Promise<string> {
    try {
      if (!this.ai) this.init();
      const handStr = hand.map(c => `${c.rank}${SUIT_SYMBOLS[c.suit]}`).join(' ');
      const prompt = `
Analyze this 5-card Euchre hand: ${handStr}.
Trump: ${trump || 'Pending'}.
Give 2 brief strategic bullet points on how to play this hand to maximize trick yield.
`;

      const res = await this.ai!.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
      });

      return res.text?.trim() || "Lead high trump early to pull opponents' stoppers, then cash your off-suit Aces.";
    } catch (e) {
      return "Pull opposing trump early to protect your partner's high cards, and save your stoppers for the final tricks.";
    }
  }
}
