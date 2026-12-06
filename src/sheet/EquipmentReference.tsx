import { gearRulings, inventoryRules, weaponProperties } from '../catalog/gear'
import type { GearItem, Metal } from '../catalog/gear'
import { gearDescriptionsEn, gearRulingsEn, gearUnitsEn, metalsEn, weaponPropertiesEn } from '../catalog/gear-en'
import { alchemyItems } from '../catalog/magic'
import { gripNames, outsideInventory, rangeNames } from '../domain/gear'
import { distanceText, formatTravelDistance } from './distance'
import { FormulaText } from './FormulaText'
import { useLanguage, useT } from './language'
import { MechanicalText } from './MechanicalText'

const alchemyById = new Map(alchemyItems.map((item) => [item.id, item]))
const ranges = { close: 'Close', near: 'Near', far: 'Far' }
const grips = { '1h': 'One-handed', '2h': 'Two-handed', versatile: 'Versatile' }

export function groupedSlotLabel(t: ReturnType<typeof useT>) {
  const group = inventoryRules.zeroSlotGroup
  return t(`1 espaço a cada ${group} unidades ou fração`, `1 slot per ${group} units, rounded up`)
}

export function EquipmentReference({ item, metal }: { item: GearItem; metal?: Metal }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const alchemy = alchemyById.get(item.id)
  const description = english ? gearDescriptionsEn[item.id] ?? item.description : item.description
  if (alchemy) return <FormulaText entry={alchemy} />
  return <div className="spell-text">
    <p className="quiet">{item.service ? t('Serviço', 'Service') : outsideInventory(item) ? t('Fora do inventário pessoal', 'Outside personal inventory') : item.slots === null ? t('Espaços a confirmar', 'Slot cost to confirm')
      : item.slots === 0 ? groupedSlotLabel(t) : t(`${item.slots} ${item.slots === 1 ? 'espaço' : 'espaços'} por unidade`,
        `${item.slots} ${item.slots === 1 ? 'slot' : 'slots'} per unit`)}
      {item.unit && ` · ${english ? gearUnitsEn[item.unit] ?? item.unit : distanceText(item.unit, false)}`}</p>
    {description && <p><MechanicalText text={description} /></p>}
    {item.armor && <p>{t('Armadura', 'Armor')} {item.armor.rating} · {t('Força requerida', 'Might required')} {item.armor.might}.</p>}
    {item.weapon && <p>{english ? grips[item.weapon.grip] : gripNames[item.weapon.grip]} · {english ? ranges[item.weapon.range] : rangeNames[item.weapon.range]} · {t('Dano', 'Damage')} {item.weapon.die ? 'd' : ''}{item.weapon.damage}</p>}
    {item.weapon?.properties.map((id) => {
      const { name, description } = (english ? weaponPropertiesEn : weaponProperties)[id]
      return <p key={id}><strong>{name}</strong> · <MechanicalText text={description} /></p>
    })}
    {item.transport !== undefined && <p>{t('Capacidade de transporte', 'Transport capacity')} · {item.transport} {t('espaços', 'slots')}{item.travelSpeed !== undefined && ` · ${formatTravelDistance(item.travelSpeed, english)}/${t('jornada', 'shift')}`}</p>}
    {item.ruling && <p className="hint">{(english ? gearRulingsEn : gearRulings)[item.ruling].description}</p>}
    {metal?.description && <p>{english ? metalsEn[metal.id] : metal.description}</p>}
    <small className="quiet">{t('pág.', 'p.')} {item.page}</small>
  </div>
}
