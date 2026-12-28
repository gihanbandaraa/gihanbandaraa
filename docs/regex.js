self.onmessage = ({ data: [pattern, flags, text] }) => {
  try {
    const regex = new RegExp(pattern, flags);
    const matches = [];
    for (const match of text.matchAll(regex.global ? regex : new RegExp(pattern, flags + "g"))) {
      matches.push(match.index + ": " + JSON.stringify(match[0]));
      if (!regex.global) break;
      if (matches.length === 100) {
        matches.push("Showing the first 100 matches.");
        break;
      }
    }
    self.postMessage({ output: matches.join("\n") || "No matches" });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
