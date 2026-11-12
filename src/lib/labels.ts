// Plain words for the possession labels in public/data/possessions.json. The play itself is
// already the possession's title, so the line under the court names only the defence and coverage.
const WORDS: Record<string, string> = {
  man: "Man-to-man",
  transition: "Transition defence",
  zone_2_3: "2-3 zone",
  drop: "Drop coverage",
  show: "Hard show",
  help_and_recover: "Help and recover",
  switch: "Switching",
  chase: "Chasing over screens",
};

export interface Labels {
  play: string;
  defence: string;
  coverage: string;
}

export function labelText(labels: Labels): string {
  return [labels.defence, labels.coverage]
    .filter(Boolean)
    .map((k) => WORDS[k] ?? k.replaceAll("_", " "))
    .join(" · ");
}
