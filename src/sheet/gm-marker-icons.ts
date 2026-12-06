import { Axe, Clover, Compass, DoorOpen, Feather, Flag, Flame, Gem, Grid2X2, Leaf, Moon, Mountain, Package, PawPrint,
  Pickaxe, Shield, Skull, Sparkles, Star, Sun, Swords, UserRound } from 'lucide-react'
import './gm-marker-palette.css'

export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(([first]) => first).join('').toLocaleUpperCase()

export const markerIcons = { initials: null, shield: Shield, sword: Swords, skull: Skull, star: Star, person: UserRound,
  box: Package, flag: Flag, gem: Gem, wall: Grid2X2, door: DoorOpen, compass: Compass, pickaxe: Pickaxe, leaf: Leaf,
  clover: Clover, flame: Flame, moon: Moon, axe: Axe, feather: Feather, mountain: Mountain, paw: PawPrint, sparkles: Sparkles, sun: Sun }
