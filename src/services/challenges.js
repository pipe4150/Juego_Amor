import { LEVELS } from "../constants.js";

export function getAvailableChallenges(state) {
  return LEVELS.flatMap(level => state.accounts.flatMap(account => {
    const ideas = state.ideas[account.id] && state.ideas[account.id][level]
      ? state.ideas[account.id][level]
      : [];
    return ideas.map(idea => ({ ...idea, level, ownerName: account.name }));
  })).filter(idea => !state.restraint || !idea.restraint);
}
