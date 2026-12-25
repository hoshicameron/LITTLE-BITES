export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_serve', name: 'First Bite', desc: 'Serve your very first customer.', icon: 'star' },
  { id: 'perfect_10', name: 'In The Zone', desc: 'Cook 10 perfect components.', icon: 'sparkle' },
  { id: 'perfect_50', name: 'Golden Spatula', desc: 'Cook 50 perfect components.', icon: 'spatula' },
  { id: 'tip_50', name: 'Tip Jar Hero', desc: 'Earn 50 coins in tips.', icon: 'coin' },
  { id: 'day_3', name: 'Getting Cozy', desc: 'Finish three working days.', icon: 'sun' },
  { id: 'day_8', name: 'Local Legend', desc: 'Finish eight working days.', icon: 'map' },
  { id: 'day_15', name: 'The Finale', desc: 'Complete the fifteenth day.', icon: 'crown' },
  { id: 'rep_80', name: 'Five Star Truck', desc: 'Reach 80 reputation.', icon: 'heart' },
  { id: 'tier_4', name: 'Star Bistro', desc: 'Upgrade the truck to its final tier.', icon: 'truck' },
  { id: 'all_recipes', name: 'Full Menu', desc: 'Unlock every recipe.', icon: 'menu' },
  { id: 'critic_5', name: 'Critic Approved', desc: 'Serve Chef Marigold a five-star meal.', icon: 'hat' },
  { id: 'combo_5', name: 'Hot Streak', desc: 'Serve 5 customers in a row with 5 stars.', icon: 'fire' },
  { id: 'no_burn', name: 'Clean Grill', desc: 'Finish a day with 12+ served and nothing burnt.', icon: 'shield' },
  { id: 'rich', name: 'Comfortable', desc: 'Hold 1000 coins at once.', icon: 'gem' },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
