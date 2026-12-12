export const capabilities = {
  codex: {
    entry: "AGENTS.md",
    discovery: "ancestor project instructions",
    scope: "directory",
    skills: false,
    hooks: false,
    commandTriggers: false,
  },
  claude: {
    entry: "CLAUDE.md",
    discovery: "project memory and relative imports",
    scope: "project",
    skills: false,
    hooks: false,
    commandTriggers: false,
  },
  generic: {
    entry: "AGENT-GUIDE.md",
    discovery: "manual",
    scope: "explicit",
    skills: false,
    hooks: false,
    commandTriggers: false,
  },
};
export function entry(agent: keyof typeof capabilities, workflow: string) {
  const nav =
    agent === "claude"
      ? "@.acs/workflows/" + workflow + ".md"
      : "Read .acs/workflows/" + workflow + ".md before making changes.";
  return [
    nav,
    "Read .acs/index.json and .acs/rules/ for the locked project standards.",
    "Select the relevant rules with acs context . --task feature --paths <files>.",
    "Run acs verify . --preset ci and review its evidence before committing.",
  ].join("\n");
}
