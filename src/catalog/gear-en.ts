import type { gearRulings, WeaponProperty } from './gear'

export const gearCategoriesEn: Record<string, string> = {
  'Armas': 'Weapons',
  'Armaduras': 'Armor',
  'Munição': 'Ammunition',
  'Alquimia e medicina': 'Alchemy and medicine',
  'Astronomia e navegação': 'Astronomy and navigation',
  'Animais, montarias e transporte': 'Animals, mounts and transport',
  'Embarcações': 'Watercraft',
  'Livros e magia': 'Books and magic',
  'Roupas, higiene e tecidos': 'Clothing, hygiene and textiles',
  'Recipientes': 'Containers',
  'Culinária e comida': 'Cooking and food',
  'Jogos e brinquedos': 'Games and toys',
  'Gemas, joias e metalurgia': 'Gems, jewelry and smithing',
  'Ferragens': 'Hardware',
  'Bebidas': 'Drinks',
  'Música': 'Music',
  'Expedição': 'Outdoors',
  'Itens pessoais': 'Personal items',
  'Ferraria': 'Smithy',
  'Estadia': 'Lodging',
  'Itens fornecidos por pacote': 'Starting pack items',
}

export const gearUnitsEn: Record<string, string> = {
  'unidade': 'piece',
  'lote de 1 ouro': 'lot worth 1 gold',
  'dia': 'day',
  'saco com 20': 'bag of 20',
  'vareta': 'stick',
  'onça': 'ounce',
  'folha': 'sheet',
  'jarda quadrada': 'square yard',
  'rolo de 100 pés': '100-foot roll',
  'pão inteiro': 'loaf',
  'saco de 1 libra': '1-pound bag',
  'dúzia': 'dozen',
  'pessoa': 'person',
  'frasco': 'flask',
  'libra': 'pound',
  'conjunto de 3': 'set of 3',
  'trecho de 10 pés': '10-foot length',
  'pé': 'foot',
  '10 pés': '10 feet',
  'conjunto de 50': 'set of 50',
  'trecho de 50 pés': '50-foot length',
  'conjunto de 10': 'set of 10',
  'saco com 10': 'bag of 10',
}

export const gearDescriptionsEn: Record<string, string> = {
  'glass-bottle': 'Holds 1½ pints.',
  'quiver': 'A container of mundane ammunition. While you have it, you do not have to count individual shots.',
  'bolt-case': 'A container of mundane ammunition. While you have it, you do not have to count individual shots.',
  'bullet-box': 'A container of mundane ammunition. While you have it, you do not have to count individual shots.',
  'shell-box': 'A container of mundane ammunition. While you have it, you do not have to count individual shots.',
  'sling-pouch': 'A container of mundane ammunition. While you have it, you do not have to count individual shots.',
  'alchemy-tools': 'Tools suitable for crafting alchemical items. Crafting also requires materials worth at least half the value of the item.',
  'bucket': 'Holds 1 gallon.',
  'cauldron': 'Holds 30 gallons.',
  'flask': 'Holds 1 pint.',
  'graduate': 'Holds ¼ pint.',
  'clay-jar': 'Holds 1 pint.',
  'glass-jar': 'Holds 1 pint.',
  'metal-jar': 'Holds 1 pint.',
  'clay-jug': 'Holds 1 gallon.',
  'percolator': 'Holds 1 pint.',
  'materials': 'Use materials worth at least half the total value of the items you craft, with suitable tools or a suitable workspace.',
  'clay-pot': 'Holds 1 gallon.',
  'iron-pot': 'Holds 1 gallon.',
  'clay-vial': 'Holds 4 ounces.',
  'glass-vial': 'Holds 4 ounces.',
  'metal-vial': 'Holds 4 ounces.',
  'gold-inlaid-vial': 'Holds 4 ounces.',
  'saddle-and-tack': 'Adds 5 Slots to the mount’s carrying capacity.',
  'spellbook': 'A relic and a spellcasting trinket. A reader can Cast a Spell in the book as if they know it. A crafter must know each Spell they write into it and can create it with the Study activity. Its value starts at 30 gold and is multiplied by ten for each additional Spell.',
  'trinket': 'Hold the trinket in one hand to meet the requirement for an open hand when you Cast. Choose its appearance as part of your character description.',
  'backpack': 'A worn backpack adds 2 Slots to your capacity and occupies 0 Slots. Carrying it unworn takes 1 Slot. You can benefit from one backpack at a time.',
  'rations': 'One ration is a day of food. Once per Shift, you can take a Breather, eat a ration and drink water to regain HP equal to your Might.',
  'lockpick': 'Hold a lockpick or similar tool to pick a lock with a Finesse Check. On a failure, the lockpick breaks and you make noise.',
  'hooded-lantern': 'A full flask of basic oil fuels a lit lantern for one Shift of six hours.',
  'ingredients': 'The Cook pack contains a lot of cooking ingredients worth 1 gold.',
  'garrote': 'The Spy pack contains a garrote. Agree with the GM on its Slots and weapon profile before using it.',
}

export const gearRulingsEn: Record<keyof typeof gearRulings, { name: string; description: string }> = {
  bucket: {
    name: 'Bucket price',
    description: 'The same 1-Slot bucket costs 5 silver in the alchemy and hardware lists and 5 copper in the containers list. Confirm which price your campaign uses.',
  },
  sack: {
    name: 'Sack Slots',
    description: 'The 1-copper sack has 0 Slots in the cooking list and 1 Slot in hardware. The GM decides which entry applies to the sack you buy.',
  },
  candle: {
    name: 'Ordinary candle',
    description: 'The books and magic list prices a candle at 50 copper and 0 Slots. The alchemy table prices a basic candle at 1 copper, and the general alchemy rule says 1 Slot. Confirm whether these describe two variants or conflicting entries.',
  },
  oil: {
    name: 'Flask of oil',
    description: 'The alchemy and medicine price list charges 1 silver for a flask of oil. The alchemical item table charges 10 silver for basic oil, and only the basic oil describes fuel use. Confirm whether the flask contains the same oil if the effect matters.',
  },
  garrote: {
    name: 'Garrote profile',
    description: 'The Spy pack contains a garrote. The weapons table gives no item profile. The garrote attack in a creature’s profile follows enemy rules. Agree on the item’s Slots and weapon profile with the GM before using it.',
  },
  canOpener: {
    name: 'Can opener Slots',
    description: 'The cooking table prints a dash instead of a Slot count. Ask the GM whether the can opener occupies Slots and whether the grouping rule applies.',
  },
  nobleBullets: {
    name: 'Noble pack ammunition',
    description: 'The Noble pack includes a handgun and bullets. It specifies neither a quantity nor a container. Ask the GM whether the bullets come in a box or as a stated quantity of loose ammunition.',
  },
  materials: {
    name: 'Fractional lots of materials',
    description: 'The purchase list prices materials at 1 gold for 1 Slot. Some starting packs contain lots worth 50 silver and other rules grant materials by varying values. The book gives no general conversion between any value and Slots.',
  },
  metal: {
    name: 'Metal construction',
    description: 'The metal price applies to weapons made of that metal. This weapon’s table does not specify a metal construction. Confirm the variant with your GM before buying it.',
  },
  spellbook: {
    name: 'Spellbook availability',
    description: 'The price row for 30 gold includes an asterisk. The inscribed Spells change the book’s value. The GM determines what spellbooks are available and which Spells they contain.',
  },
}

export const weaponPropertiesEn: Record<WeaponProperty, { name: string; description: string }> = {
  cleave: { name: 'Cleave', description: 'When attacking, ignore the effects of being flanked. Each step you reduce the die size lets you hit one additional target within reach.' },
  defense: { name: 'Defense', description: 'Make an Attack Check in place of a Reflex Save. On a pass, reduce the damage by the damage dice of each equipped Defense weapon. On a Crit, you can add the Stat to the damage reduction.' },
  grapple: { name: 'Grapple', description: 'Use an Attack Check to grapple without dealing damage. The Target must be within reach and at most one Size larger. It becomes Restrained until out of reach. You can move with a smaller Target. Spend double movement to move yourself and a Target of your Size or larger. A grappled Hero can take an Action to make an Endure or Reflex Save. On a pass, the Hero escapes and regains half their Speed. A grappled enemy can take an Action to force the Hero to repeat the Check. On a failure, the enemy escapes and regains half its Speed.' },
  keen: { name: 'Keen', description: 'Lower by 1 the unmodified roll needed to Crit on your Attack Check.' },
  long: { name: 'Long', description: 'Double the weapon’s Range.' },
  thrown: { name: 'Thrown', description: 'Throw the weapon at a Near Target, or at a Far Target with Hinder. You can draw the weapon from inventory as part of the attack and can use this property even without Training.' },
  vicious: { name: 'Vicious', description: 'A Crit with this weapon deals one extra damage die.' },
}

export const equipmentRulesEn = [
  { name: 'Inventory', description: 'You can carry up to 8 + Might Slots. Between 1 and 10 units of the same 0-Slot item occupy 1 Slot. A 1-Slot item can be carried in one hand. Items of 2 or 3 Slots require both hands to carry, and 3-Slot items are heavy. Coins occupy no Slots. A worn set of clothes occupies 0 Slots. Worn armor still occupies its Slots. Each Fatigue occupies 1 Slot. You cannot take the Rush Action with full inventory or with 3 or more Fatigue. At 5 Fatigue, your current and maximum HP drop to 0.' },
  { name: 'Items outside the catalog', description: 'With the GM’s approval, use a real-world item’s price in US dollars at 1 silver per dollar.' },
  { name: 'Armor', description: 'Only one set of worn armor adds its Armor rating. Armor reduces incoming damage except damage from Statuses. If your Might is below its requirement, you are Restrained. Your Speed is 0, your attacks and Saves against attacks are Hindered, and attacks targeting you and Saves against your attacks are Favored. Putting on or taking off armor takes one Scene of ten minutes. Add the Slots of worn armor to Reflex difficulty.' },
  { name: 'Weapons and grip', description: 'Wield up to 3 Slots of equipped weapons. Switch equipped weapons with an Action or by skipping your Move. A one-handed weapon requires one hand and a two-handed weapon requires two. A versatile weapon can use one hand and increases its damage die by one size when held in two hands. When you Attack with two weapons equipped, you can make an attack with the second weapon by the end of the Turn.' },
  { name: 'Attacks and Crits', description: 'Attack with a Skill the weapon allows. On a pass, deal its damage. A Close Ranged attack has Hinder. Without Training in any of the weapon’s Skills, you cannot use its properties other than Thrown. A natural 20 is a Crit unless a property changes the threshold. Only one Crit benefit applies per roll. For an attack, add the Stat to damage or choose to gain 1 Luck. A die size increase past d12 gives a +1 bonus. A die size below d4 becomes 1 and cannot explode.' },
  { name: 'Ammunition', description: 'An appropriate mundane ammunition container provides ammunition without tracking individual shots. You can also buy loose ammunition.' },
  { name: 'Crude weapons', description: 'Use the profile of a comparable conventional weapon. You can use Craft for its Attack Check. It breaks if you roll 1 on a damage die.' },
  { name: 'Mounts', description: 'Mount a willing Being at least one Size larger than you by taking an Action or skipping a Move. An intelligent mount acts on its own. A controlled mount obeys its rider, who uses the mount’s Speed in place of their own. The mount uses its rider’s relevant Skills for Checks.' },
]

export const metalsEn: Record<string, string> = {
  adamant: 'Takes one more Slot to equip. Armor gains +1 Armor and weapons gain +1 damage.',
  'cold-iron': 'Fae are Weak to this metal’s damage. A Weakness ignores Armor and Immunity and deals one extra damage die.',
  gold: 'A weapon’s damage die becomes a countdown die. Armor loses 1 Armor after taking damage, breaking at 0.',
  silver: 'Hellspawn, Lycanthropes and Undead are Weak to this metal’s damage. A Weakness ignores Armor and Immunity and deals one extra damage die.',
  mythral: 'Takes one fewer Slot to equip. Reduce a weapon’s damage die by one size.',
  orichalcum: 'Takes one more Slot to equip. Increase a weapon’s damage die by one size.',
}
