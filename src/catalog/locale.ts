export const englishCoreRules = [
  { name: 'Checks and crits', text: 'Roll a d20 and compare it with the Difficulty. Meet or exceed it to pass. A natural 20 is a Crit. Choose one Crit benefit: gain 1 Luck for any Check, add the Stat to damage or use the spell’s Crit for an attack or cast, or ignore the triggering effect and take an Action for a Save.' },
  { name: 'Favor, Hinder and Luck', text: 'Favor adds d6 and Hinder subtracts d6. They cancel one for one and do not stack. Spend 1 Luck to Favor a d20 roll or reroll an unresolved die you rolled. A Rest resets your Luck pool to your Luck Stat. When it is unclear which Hero an effect hits, it typically affects the Hero with the lowest current Luck.' },
  { name: 'Rest and Breather', text: 'Eat and rest for a Shift (6 hours) to restore HP and Mana to their maximums and reset Luck. If your HP is already at its maximum, remove 1 Fatigue instead. Once per Shift, eat a ration and drink water during a Breather to regain HP equal to your Might.' },
  { name: 'Damage and dice', text: 'Subtract damage from HP. Damage has a minimum of 0. Roll damage once for all Targets. Armor reduces damage except damage from Statuses. Immunity prevents damage of that kind. Weakness ignores Armor and Immunity and adds a damage die. A being dies at 0 HP. Dead beings cannot regain HP. A die marked with !, as in 1d6!, explodes on the highest result. Keep the roll and add another roll of the same size, repeating if that roll also explodes. Abilities may change the result that explodes. Roll a countdown die (Cd) each Round unless stated otherwise. A 1 steps it down one die size, or ends the countdown on a d4.' },
  { name: 'Checks without an assigned Skill', text: 'Use an appropriate Skill if the ability does not name one. Melee or Brawl often fits an attack. Arcana generally fits a cast.' },
  { name: 'Rituals and time', text: 'A Ritual takes 10 minutes (1 Scene) and may require an item or the presence of a being. A Round is about 10 seconds, a Scene about 10 minutes, and a Shift 6 hours. A day has 4 Shifts.' },
  { name: 'Study', text: 'Spend a Shift to gain a Studied die (d6). Spend it in the next day to Favor a d20 roll. When you Study you may also change a choice offered by a feature, such as a known spell.' },
  { name: 'Focus and continual effects', text: 'An effect requiring Focus stays active until you drop it, take at least 5 damage from a single instance, or Focus on another effect. A continual effect ends when dismissed or when the Being that caused it dies.' },
  { name: 'Actions and Move', text: 'Use your Action and Move in either order. Speed refreshes at the start of your turn. You can only skip your Move if you can Move and have not already used it. Skipping does not use any Speed. Difficult Terrain costs 2 feet per foot moved and makes you Vulnerable.' },
  { name: 'Hold, Jump and Rush', text: 'Hold lets you use an Action or Move during the opposing side’s Turn. To Jump, spend half your Speed to leap up to that distance horizontally or one quarter of it vertically. Rush gives you an extra Move equal to your Speed this Turn.' },
  { name: 'Flanking', text: 'When at least two Allies are Close to a Foe no more than one Size larger than them, that Foe is Vulnerable and takes 2 extra damage from attacks.' },
  { name: 'Distances', text: 'Each grid square measures 5 feet. Close is within 1 square. Near is beyond Close and up to 6 squares. Far is beyond Near and within sight in the Scene.' },
  { name: 'Vision and Targets', text: 'If any part of a Being is in a targetable area, it is affected. In darkness, a Being without a suitable Sense acts as Blinded. A blind swing at an unseen Target is made as if you were Vulnerable. Even on a pass, you only hit if the Target is in the area you attacked.' },
  { name: 'Travel and extreme temperatures', text: 'After a Rest, you can Travel for two Shifts. Each extra Travel Shift before another Rest gives you 1 Fatigue. Each Shift in Bitter Cold or Sweltering Heat calls for an Endure Save. Gain 1 Fatigue on a failure. Immunity to Cold or Fire, respectively, guarantees a pass. In extreme temperatures, the GM can require more frequent saves.' },
]

export const englishStats = { might: 'Might', dexterity: 'Dexterity', awareness: 'Awareness', reason: 'Reason', presence: 'Presence', luck: 'Luck' }
export const englishSkills = {
  melee: 'Melee', brawl: 'Brawl', finesse: 'Finesse', sneak: 'Sneak', detect: 'Detect', mysticism: 'Mysticism',
  survival: 'Survival', ranged: 'Ranged', arcana: 'Arcana', craft: 'Craft', medicine: 'Medicine',
  influence: 'Influence', leadership: 'Leadership', performance: 'Performance',
}
export const englishElements = { acid: 'Acid', cold: 'Cold', fire: 'Fire', shock: 'Shock' }
export const englishTypes: Record<string, string> = { Humanoide: 'Humanlike', Feérico: 'Fae', Criptídeo: 'Cryptid', Médio: 'Medium' }

export const englishSkillDescriptions = {
  melee: 'Attack with melee weapons.', brawl: 'Attack with brawl weapons, grapple or shove. On a successful shove, push a target up to one size larger 5 feet or knock it prone.',
  finesse: 'Attack with finesse weapons, pick locks, or pickpocket items of 1 slot or less.', sneak: 'Approach a being unnoticed. Being illuminated hinders the check against enemies that can see.',
  detect: 'Sense danger and avoid surprise.', mysticism: 'Understand the supernatural. Casting skill for Luminaries and Witches.',
  survival: 'Track and understand beasts, plants, and the natural world. Casting skill for Druids.', ranged: 'Attack with ranged weapons. Ranged attacks against Close targets are hindered.',
  arcana: 'Understand and apply magic. Casting skill for Maguses and Wizards.', craft: 'Appraise and create items, and attack with unconventional weapons. Difficulty determines the value you can craft per Shift.',
  medicine: 'Apply non-magical healing.', influence: 'Coerce, deceive, negotiate, or parley. Casting skill for Sorcerers.',
  leadership: 'Motivate, practice diplomacy and command willing followers. Casting skill for Revelators.', performance: 'Perform and inspire awe.',
}
