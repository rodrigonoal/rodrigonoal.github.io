import { metals, weaponProperties } from './gear'
import { metalsEn, weaponPropertiesEn } from './gear-en'
import { englishSkills, englishSkillDescriptions, englishStats } from './locale'
import { castingLimitReference } from './magic'
import { englishAlchemyItemUse, englishAlchemyUseRules, englishCastingRules, englishDeliveries, englishTrinketRules } from './magic-en'
import { guideContent, guideRule as rule, playerGuide } from './player-guide'
import type { GuideParagraph } from './player-guide'
import { statusRules } from './status'
import { skillIds, skills } from '../domain/choices'

const categoryTitles: Record<string, string> = {
  testes: 'Checks and Luck', personagem: 'Stats, Skills and Saves', saude: 'HP, damage and recovery',
  combate: 'Combat, movement and distances', armas: 'Weapons and attacks', condicoes: 'Statuses',
  exploracao: 'Exploration, travel and downtime', inventario: 'Inventory and equipment',
  magia: 'Casting, Mana and Focus', alquimia: 'Alchemical Items', progressao: 'Experience and advancement',
  classes: 'Class features and creatures',
}

type TopicCopy = ReturnType<typeof guideContent> & { title: string; keywords?: string }
const topic = (title: string, paragraphs: readonly GuideParagraph[], keywords?: string): TopicCopy => ({
  title, ...guideContent(paragraphs), keywords,
})

const topics: Record<string, TopicCopy> = {
  'testes-basicos': topic('Checks, Difficulty and Crits', [
    rule('When to roll', 'Roll 1d20 when the outcome of an Action is uncertain. You pass if the total meets or exceeds the Difficulty.'),
    rule('Calculate the Difficulty', 'Without training, subtract the Skill’s Stat from 20. With training, subtract twice the Stat. Dexterity 5 and training in Sneak give Difficulty 10.'),
    rule('Crit benefit', 'A natural 20 is a Crit unless a rule changes the threshold. Choose one benefit.', [
      'On any Check, gain 1 Luck.',
      'On an attack or cast, add the Stat to damage or apply the Spell’s Crit benefit.',
      'On a Save, ignore the triggering effect and take an Action.',
    ]),
    rule('Choose a Skill', 'If an ability calls for a Check without naming a Skill, use a suitable one. Attacks often use Melee or Brawl. Casts often use Arcana.'),
  ]),
  modificadores: topic('Favor and Hinder', [
    'With Favor, add 1d6 to the d20. With Hinder, subtract 1d6. Sources cancel one for one, and a Check uses at most one d6.',
    rule('Example', 'With two sources of Favor and one of Hinder, roll d20 + d6.'),
  ], 'Favored Hindered bonus penalty'),
  sorte: topic('Luck Points', [
    rule('Pool and spending', 'Your pool starts at your Luck Stat. A Rest resets the pool to that value. Spend 1 Luck to Favor a d20 roll or reroll a die you rolled that has not resolved yet.'),
    rule('Crits and targeting', 'A Crit can grant 1 Luck. If an effect has no clear Target, it usually hits the Hero with the least current Luck.'),
    rule('Optional rule', 'If the table uses the Plot Armor variant, when you fall to 0 HP you can spend 1 Luck to regain HP equal to your remaining Luck.'),
  ]),
  dados: topic('Dice, Exploding Dice and Countdowns', [
    rule('Read the notation', 'The dice are d4, d6, d8, d10, d12 and d20. For 2d6, add two six-sided dice. For d66, roll two d6. Use the first for the tens digit and the second for the ones digit. HD stands for Hit Dice, used for creatures and some Objects.'),
    rule('Die size', 'The sequence runs from d4 to d12. Below d4, the result is 1 and cannot explode. Above d12, apply a +1 bonus.'),
    rule('Exploding dice', 'In 1d6!, the die explodes on its highest result. Add the result and roll another die of the same size. Repeat for each explosion. An ability can change which result explodes.'),
    rule('Countdown dice', 'Roll a countdown die (Cd) each Round unless stated otherwise. A 1 steps it down one die size. A 1 on a Cd4 ends the countdown. Round divisions down unless stated otherwise.'),
  ]),
  atributos: topic('Stats and Training', [
    'Might measures physical power, Dexterity agility, Awareness attention and aim, Reason deduction and logic, Presence charisma, and Luck the pool you can spend. Character Stats range from 2 to 7.',
    'Your Class grants starting training, and Ancestries and Perks can grant more. You gain additional trainings equal to half your Reason, rounded up. Training the same Skill again does not double its benefit.',
  ]),
  pericias: topic('Skills', skillIds.map((id) => rule(`${englishSkills[id]} · ${englishStats[skills[id].stat]}`, englishSkillDescriptions[id]))),
  salvaguardas: topic('Endure, Reflex and Will', [
    rule('Endure', 'Difficulty = 20 − (2 × Might). Use against poisons, extreme temperatures, restraint, petrification and other physical hazards.'),
    rule('Reflex', 'Difficulty = 20 − (Dexterity + Awareness) + the Slots of worn Armor. Use against explosions, sudden traps and attacks that call for a Save. Passing a Reflex Save usually avoids the enemy Action, unless a rule says otherwise.'),
    rule('Will', 'Difficulty = 20 − (Reason + Presence). Use against enchantment, terror and mental control.'),
  ], 'Save Saving Throw Fortitude'),
  'vida-dano': topic('Hit Points, Armor, Immunities and Weaknesses', [
    rule('HP and damage rolls', 'Maximum HP is Might × Level, with adjustments from abilities. Roll damage once for every Target of the effect. Subtract damage from each Target’s HP, to a minimum of 0 damage. A Being dies at 0 HP and cannot regain HP.'),
    rule('Protection and weaknesses', 'Armor reduces damage except damage from Statuses. Immunity prevents the matching damage. Weakness ignores Armor and Immunity and adds a damage die.'),
    rule('Damage source', 'Describe how the weapon hits, for example with its point or edge. Spells usually specify the source in their text. The table decides which abilities apply to it.'),
  ]),
  descansar: topic('Rest, Breather and Fatigue', [
    rule('Rest · one Shift', 'Eat and rest for 6 hours. Restore all HP and Mana and reset Luck to its Stat. If you already had full HP, remove 1 Fatigue.'),
    rule('Breather · one Scene', 'Once per Shift, spend a Scene eating a ration and drinking water. Regain HP equal to your Might.'),
    rule('Fatigue', statusRules.fatigued.en.text),
  ], 'healing sleep'),
  temperaturas: topic('Bitter Cold and Sweltering Heat', [
    'Each Shift spent in bitter cold or sweltering heat calls for an Endure Save. On a failure, gain 1 Fatigue. Immunity to Cold or Fire, respectively, guarantees a pass. In more extreme temperatures, the GM can require more frequent Saves.',
  ]),
  turnos: topic('Rounds, Turns and Actions', [
    rule('Who acts first', 'Each side gets one Turn per Round, which lasts about 10 seconds. Heroes act first. If surprised, each Hero rolls Detect. A failure costs their first Turn.'),
    rule('Action and Move', 'Use your Action whenever you like during your Turn and split your Move across it. Speed refreshes at the start of your Turn. To skip your Move, you must be able to Move and must not have used it yet. Skipping uses no Speed.'),
    rule('Common actions', 'The situation may allow other actions besides these.', [
      'Attack. Make a Check with an equipped Weapon. On a pass, deal its damage. Some Actions allow more than one attack.',
      'Cast. Cast a Spell.',
      'Use. Use an Object.',
      'Hold. Use an Action or Move during the opposing side’s Turn.',
      'Jump. Spend half your Speed to jump up to that distance horizontally or one quarter of it vertically.',
      'Rush. Gain an extra Move equal to Speed on the same Turn.',
    ]),
  ], 'initiative'),
  alvos: topic('Range, Areas, Vision and Senses', [
    'A Being is affected if any part of it is inside an area you can target.',
    'In darkness without a suitable Sense, act as Blinded. A blind attack is made as if you were Vulnerable. Even on a pass, you only hit a Target within the area you attacked.',
    'Truesight sees through illusions and invisibility. Blindsight works even while Blinded. Darksight sees in darkness. Echolocation uses hearing. Tremorsense detects contact with the same ground. Telepathy detects those who can think.',
  ], 'lighting visibility target close near far squares'),
  deslocar: topic('Speed, Terrain, Falls and Mounts', [
    rule('Difficult Terrain', 'Thick brush, rubble, climbing and liquid above half your height cost double Speed. Each square you travel uses 2 squares of movement, and you are Vulnerable.'),
    'Climb ignores Difficult Terrain from climbing. Cling also lets you move on ceilings. Fly allows air movement at full Speed. Swim ignores Difficult Terrain from liquid. Phase movement passes through occupied spaces. Ending your Turn in one pushes you into the nearest free space and deals 5 damage.',
    'A fall onto a hard surface deals 1d6 per 10 feet, ignoring Armor, up to 20d6 at 200 feet. If you take damage, you fall Prone.',
    'Mount with an Action or by skipping your Move. The mount must be willing and at least one Size larger. Intelligent mounts act independently. While you control a mount, use its Speed instead of yours. It uses your relevant Skill for Checks.',
  ]),
  posicionamento: topic('Spaces, Flanking and Retreat', [
    'On the map, a space is a square occupied by a Being. On the sheet, Slots measure carried load.',
    'You can move through an enemy’s space only if it allows you, you are at least two Sizes larger, or an ability permits it. A Small Being takes up one square without impeding movement. Medium takes up one square, Large 1–4, Huge 5–9, Giant 10–16 and Colossal 17 or more.',
    'If at least two Allies are Close to the same Foe and it is no more than one Size larger than them, it is Vulnerable and takes 2 extra damage per attack.',
    'To Retreat as a group, party members spend their Action and Move. If there is no pursuit, combat ends after the Round. An accepted surrender can also end combat. A successful Influence Check to persuade a Foe to stop fighting lets you add Presence to the 2d6 reaction roll.',
  ]),
  equipar: topic('Attacks and Grips', [
    rule('Equipped Weapons', 'Equip up to 3 Slots of Weapons. Use an Action or skip your Move to swap equipped Weapons. Weapon type determines whether it takes one or two hands. When you wield a Versatile Weapon in two hands, increase the damage die one size.'),
    rule('Attacks', 'When you Attack with two Weapons equipped, you can attack with the second before the Turn ends. Use a Skill the Weapon allows for each attack. Ranged attacks against Close Targets have Hinder.'),
    rule('Properties', 'To use a Weapon property, train in one of the Skills the Weapon allows. Thrown works without that training.'),
  ]),
  ...Object.fromEntries(Object.entries(weaponProperties).map(([id]) => {
    const rule = weaponPropertiesEn[id as keyof typeof weaponPropertiesEn]
    return [`propriedade-${id}`, topic(rule.name, [rule.description], id)]
  })),
  improvisar: topic('Improvised Weapons and Ammunition', [
    'To attack with an Item that is not a conventional Weapon, use the profile of a comparable weapon, such as a club for a chair leg. You can use Craft for the Check. The improvised weapon breaks if you roll 1 on its damage die.',
    'A suitable container such as a quiver or ammo box holds ordinary ammunition without tracking individual shots. One ordinary round costs 5 copper and takes 0 Slots. The container costs 10 silver and takes 1 Slot.',
  ]),
  ...Object.fromEntries(Object.entries(statusRules).map(([id, rule]) => [`condicao-${id}`, topic(rule.en.name, [rule.en.text], 'status')])),
  tempo: topic('Time and Rituals', [
    'A minute has about 6 Rounds. An hour has 6 Scenes, and a day has 4 Shifts.',
    'A magic Ritual takes one Scene and may require an Item or the presence of another Being.',
  ]),
  investigar: topic('Searching, Opening Doors and Traps', [
    rule('Move during exploration', 'Each Move to investigate an area takes a Scene. You can reach an accessible area up to three times your base Speed away. A new Scene, loud noise or a failed Skill Check outside combat can advance the progress clock.'),
    rule('Search', 'Spend a Scene searching an area, usually a 10-foot square. You find anything hidden there.'),
    rule('Pick a lock', 'Make a Finesse Check while holding a lockpick or similar tool. On a failure, the lockpick breaks and you make noise.'),
    rule('Break in and damage Objects', 'Breaking in follows object damage rules. Without precautions, even a success makes noise. Attacks against unequipped Objects hit automatically.', [
      'Armor by material. Fragile 0, light 1, medium 2, ordinary metal 3, dense (+1) metal 4, titanic (+2) metal 5 and near-indestructible (+3) metal 6.',
      'HP by Size. Small 1, Medium 4, Large 16, Huge 50, Giant 200 and Colossal 1,000.',
      'Flammable materials are Weak to Fire. Stone is Weak to Blunt damage.',
    ]),
    rule('React to traps', 'If you trigger a trap without being surprised, choose how to react. A useful reaction can Favor the Save. Without a clear Target, the trap hits whoever has the least current Luck.'),
  ]),
  viajar: topic('Navigation, Pace and Travel Limits', [
    rule('Distance per Shift', 'At a normal pace, Travel 1 mile per square of the navigator’s Speed. A Travel hex is 6 miles. Hazardous regions such as mountains, jungles and swamps halve the distance.'),
    rule('Pace and complications', 'If a complication gets the party lost, the navigator rolls Survival. On a failure, return to the previous hex.', [
      'Slow. Travel half the distance. You can Forage. Add 1d6 to the complication roll and use the two highest dice.',
      'Normal. Keep the usual distance and complication roll.',
      'Fast. Double the distance. Add 1d6 to the complication roll and use the two lowest dice.',
    ]),
    rule('Limit before a Rest', 'You can Travel for two Shifts after a Rest. Each additional Shift of Travel before resting adds 1 Fatigue.'),
  ], 'Crawl'),
  oficio: topic('Crafting, Salvaging and Building', [
    'Crafting requires Materials worth at least half the Item’s Value and suitable tools or a workspace. You can split the work across nonconsecutive Shifts or make several Items in one Shift if their combined Value fits your limit.',
    'Value you can Craft per Shift by Craft Difficulty is 1 silver at 18–17, 20 silver at 16–15, 50 silver at 14–13, 2 gold and 50 silver at 12–11, 5 gold at 10–9, 7 gold and 50 silver at 8–7, and 10 gold at 6.',
    'Spend a Craft Shift or a dedicated hour salvaging Items for Materials worth half their Value. A structure’s Value in gold is (Armor + 1) × HP.',
  ]),
  estudo: topic('Study and Studied Dice', [
    'Spend a Shift Studying to gain a Studied die (d6). Spend the die within the next game day (four Shifts) to Favor one of your d20 rolls. For example, an 11 on the d20 and a 4 on the Favor die give a result of 15. Favor and Hinder cancel as usual.',
    'When you Study, you can also swap a choice from a Class feature, such as a known Spell.',
  ], 'Studying'),
  atividades: topic('Foraging, Hunting and Other Activities', [
    'Forage for a Shift or while Traveling at a slow pace if the surroundings offer food or Materials. On a successful Survival Check, find d6 rations or Materials worth d6 × 5 silver. A Crit doubles the find.',
    'Spend a Shift Hunting and roll Survival. On a pass, roll for the animal. On a Crit, choose it. Harvesting it during a Scene yields rations equal to its HP (three times that if it is prey) or Materials worth its HP × 5 silver.',
    'Other activities such as gathering information or making contacts can take a Shift and require an investment and a Check. Add +1 to the Check per 10 gold invested. Completing an activity with an Action through an ability does not count as spending a Shift on it.',
  ], 'downtime'),
  carga: topic('Capacity, Slots and Carried Load', [
    rule('Capacity and Slots', 'Base carrying capacity is 8 + Might Slots. Count 1 Slot per group of up to 10 copies of the same 0-Slot Item and per point of Fatigue. Coins and one worn set of clothes take 0 Slots. Armor uses its usual Slots.'),
    rule('Carrying Items', 'A 1-Slot Item usually fits in one hand. A 2-Slot Item takes two hands. A 3-Slot Item also takes two and is heavy. You cannot Rush while your inventory is full. Containers and transport have their own capacity.'),
    rule('Backpack', 'A worn Backpack adds 2 Slots of capacity and occupies 0. Carrying it unworn takes 1 Slot. Only one Backpack grants the benefit at a time.'),
    rule('Load example', 'With Might 4, you have 12 Slots. Light Armor, seven arrows and 1 Fatigue each take 1 Slot. You have 9 Slots left, or 11 with a worn Backpack.'),
    rule('Weapons and hands', 'Track carried load, your three equipped Weapon Slots and your two wielding hands separately.'),
  ]),
  armaduras: topic('Worn Armor and Might Requirements', [
    'Only worn Armor grants its Armor rating. Light Armor gives Armor 1, takes 1 Slot and requires Might 2. Medium gives Armor 2, takes 2 Slots and requires Might 4. Heavy gives Armor 3, takes 3 Slots and requires Might 6.',
    'Put on or remove Armor in a 10-minute Scene. Add its Slots to Reflex Difficulty. Wearing Armor without the required Might makes you Restrained, with Speed 0 and Vulnerable.',
  ]),
  metais: topic('Special Metal Equipment', [
    'Special metal equipment costs the base Value multiplied by the metal’s factor.',
    ...metals.map(({ original, id, multiplier }) => `${original} (×${multiplier}).${metalsEn[id] ? ` ${metalsEn[id]}` : ''}`),
  ]),
  lancar: topic('Casting a Spell', [
    rule('Requirements and delivery', englishCastingRules[0]),
    rule('Damage, effect and the Check', englishCastingRules[1]),
    rule('Unwilling Targets', 'An unwilling Being is a Target that does not agree to receive the magic.'),
  ], 'Cast Casting Upcast'),
  mana: topic('Mana, Casting Limits and Upcasting', [
    'Mana is the pool you spend to Cast, upcast damage or Delivery, and maintain Focus when specified. Your Class and other abilities determine the pool and limit. Knowing a Spell alone does not grant a Mana pool. A Rest restores Mana.',
    'Some Spells can be cast at no cost. Each time you take Mana Secret, your Mana pool increases by 2 and the limit by 1.',
    castingLimitReference.en,
    rule('Upcast damage', englishCastingRules[2]),
    rule('Upcast an effect', 'Apply effect upcasting when the Spell description offers that option.'),
    rule('Cost example', 'A Sphere with a 15-foot radius costs 4 Mana. Add 2 Mana to go from 1d6 to 3d6 damage and 1 Mana to apply the effect too. The total is 7 Mana before any Focus upkeep.'),
  ], 'Cast Max'),
  entrega: topic('Spell Deliveries', [
    ...englishDeliveries.map(({ name, cost, description, upcast }) => `${name} (${cost} Mana). ${description}${upcast ? ` ${upcast}` : ''}`),
    englishCastingRules[6],
  ], 'Deliveries area range'),
  foco: topic('Focus, Duration and Continual Effects', [
    rule('Choosing and ending Focus', englishCastingRules[3]),
    rule('Maintaining Focus on unwilling Targets', englishCastingRules[4]),
    rule('Continual duration', englishCastingRules[5]),
  ]),
  'foco-de-conjuracao': topic('Casting Trinkets', englishTrinketRules, 'wand'),
  'usar-alquimia': topic('Using, Throwing and Applying Alchemical Items', [
    'Follow the Item’s description when you take the Use Action.',
    ...englishAlchemyUseRules.map((text) => rule('Carrying and throwing', text)),
    ...Object.values(englishAlchemyItemUse).map(({ name, description }) => rule(name, description)),
  ]),
  'fabricar-alquimia': topic('Crafting and Learning Formulae', [
    'Ordinary crafting follows Craft rules and costs Materials worth at least half the Item’s Value, with suitable tools or a workspace.',
    'At Level 1, an Alchemist chooses 4 different Formulae each worth at most 50 silver. Making a known Formula costs only 5 silver in Materials and requires equipped Alchemy Tools. Catalyze lets you Craft Alchemical Items with the Use Action without spending a Shift on the Activity.',
  ]),
  experiencia: topic('Earning XP or Following Destiny', [
    rule('Session XP', 'At the end of the session, the party marks 1 XP for each yes.', [
      'Did you complete a quest?',
      'Did you fail and let the failure resolve?',
      'Did you defeat a boss Foe?',
      'Did you pass a Check with Hinder?',
      'Did you make a discovery?',
      'Did you loot at least 50 gold worth of treasure?',
    ]),
    rule('Advancement pace', 'The table chooses a cost to advance: 5 XP per Level, 5 × the next Level, 7 × the next Level, or 10 × the next Level.'),
    rule('Story milestones', 'If the table uses Destiny instead of XP, each of the 9 story milestones grants every Hero one Level when reached.'),
  ]),
  nivel: topic('What Changes When You Level Up', [
    rule('Gains by Level', 'Maximum HP increases with Might × Level, and your Class grants new or improved features.', [
      'On even Levels, increase one Stat by 1, to a maximum of 7.',
      'On odd Levels after Level 1, gain a Perk as shown in the Class table.',
      'Raising Reason can grant another training when its rounded-up half increases.',
    ]),
    rule('Duplicate grants', 'If a Trait, Class feature or Perk grants a Perk or Spell you already have, you can choose another one of the same kind for which you qualify. The game has no maximum Level.'),
  ], 'Level Up Milestone'),
  reliquias: topic('Relics and Bonding', [
    'Relics carry magical powers. Some require a one-Scene Bonding ritual before their powers can be used. Each Being can have up to three Bonds, and each Relic can only be Bound to one Being.',
    'A consumable Relic is spent when used. A Fabled Relic is unique and cannot be Combined. Combining Relics requires items of the same type, keeps any Bond requirement, and uses the highest bonus instead of adding them. A cursed Bond may require removing the curse first.',
  ]),
  'forma-druidica': topic('Polymorph and Druid Beast Forms', [
    'Polymorph changes the Target into a Beast with Hit Dice no higher than the caster’s level. The Target keeps its own HP and uses the Beast’s Speed, Armor, senses, defenses and Actions. Druid Savagery raises the Hit Dice limit at levels 2, 6 and 10.',
    'Feral Shift lets a Druid take an Action of the Beast when casting Polymorph on themself. From level 6, Beast Mode allows a continual duration when the Druid is the only Target of the casting.',
  ]),
  servos: topic('Summons, Familiars and Animal Companions', [
    'The Conjurer perk uses a one-Scene ritual to choose a Being with Hit Dice up to your level. Conjuring it costs 1 Mana per Hit Die, and keeping Focus costs 1 Mana on your Turn. Dismissing and resummoning the same profile does not replenish its limited uses.',
    'The Familiar perk allows a Small Being with 1 Hit Die. It uses your Cast Skill for Checks, and you can cast through it. Animal Companion takes a Shift training a non-hostile Beast with Hit Dice no higher than your level. The companion uses your Survival for Checks.',
    'Raise uses the original profiles of eligible corpses, with the changes described in the Spell. The total Hit Dice of the raised Beings cannot exceed your level.',
  ]),
  'mecanicas-de-classe': topic('Class Resources and Advancement', [
    'Each class has its own table of features and gains by level. Check the class entry for requirements and limits before spending a resource or choosing a benefit.',
    'Alchemists gain formulae and increase their value limit as they level up. Gunslingers can spend Grit as described in their features. Sorcerers can spend HP as Mana with Tap. Wizards can learn a temporary Spell for a Shift through Page Master.',
  ]),
}

export const englishPlayerGuide: typeof playerGuide = playerGuide.map((category) => ({
  ...category,
  title: categoryTitles[category.id],
  topics: category.topics.map(({ id, pages }) => ({ id, pages, ...topics[id] })),
}))
