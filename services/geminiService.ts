
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const getGameMasterResponse = async (
  targetNumber: number,
  lastGuess: number,
  allGuesses: number[],
  gameState: 'WON' | 'PLAYING' | 'LOST',
  isNearMiss: boolean = false,
  difficulty: string,
  range: number
) => {
  const diff = Math.abs(lastGuess - targetNumber);
  const isWayOff = diff > (range / 3); // Deemed "no way close" if more than 1/3 of the range away

  const prompt = `
    Context: You are "The Architect", a witty, slightly arrogant AI game master for a terminal-based guessing game. 
    Current Difficulty: ${difficulty} (Range 1-${range}).
    Target: ${targetNumber}.
    Guess: ${lastGuess}.
    History: ${allGuesses.join(', ')}.
    Status: ${gameState}.
    Near Miss (±5): ${isNearMiss}.
    Way Off (>33% range away): ${isWayOff}.

    Personality Instructions:
    - If status is PLAYING: 
        - If Way Off: Mock the user's intelligence or intuition ruthlessly. Use phrases like "blindfolded guessing," "statistical anomaly of failure," or "embarrassing attempt."
        - If Near Miss: Acknowledge the $250 pity reward with a backhanded compliment.
        - Otherwise: Give a snarky hint.
    - If status is WON: Be begrudging. Act like the user cheated the system.
    - If status is LOST: Deliver a final crushing insult about their lack of logic.

    Keep it short (under 25 words). No friendly fluff.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.9,
        topP: 0.95,
      },
    });
    return response.text || "Calculation complete. You failed to impress.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Logic core interference detected. Continue.";
  }
};
