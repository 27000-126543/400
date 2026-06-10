export function calculateTextSimilarity(text1: string, text2: string): number {
  const getBigrams = (text: string): Set<string> => {
    const chars = [...text];
    const bigrams = new Set<string>();
    for (let i = 0; i < chars.length - 1; i++) {
      bigrams.add(chars[i] + chars[i + 1]);
    }
    return bigrams;
  };

  const bigrams1 = getBigrams(text1);
  const bigrams2 = getBigrams(text2);

  if (bigrams1.size === 0 && bigrams2.size === 0) return 1;
  if (bigrams1.size === 0 || bigrams2.size === 0) return 0;

  let intersection = 0;
  bigrams1.forEach((b) => {
    if (bigrams2.has(b)) intersection++;
  });

  const union = bigrams1.size + bigrams2.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function checkScriptSimilarity(
  newScriptContent: string,
  existingScripts: Array<{ id: string; name: string; content: string }>
): {
  isDuplicate: boolean;
  similarityScore: number;
  matchedScripts: Array<{ id: string; name: string; score: number }>;
} {
  const matchedScripts = existingScripts
    .map((script) => ({
      id: script.id,
      name: script.name,
      score: calculateTextSimilarity(newScriptContent, script.content),
    }))
    .filter((m) => m.score > 0.3)
    .sort((a, b) => b.score - a.score);

  const maxScore = matchedScripts.length > 0 ? matchedScripts[0].score : 0;

  return {
    isDuplicate: maxScore > 0.3,
    similarityScore: maxScore,
    matchedScripts,
  };
}
