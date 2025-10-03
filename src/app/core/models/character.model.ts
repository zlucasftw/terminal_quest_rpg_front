export enum CharacterClass {
  CATALISADOR = 'Catalisador',
  GUARDIAO = 'Guardião', 
  EXILADO = 'Exilado',
  BERSERKER = 'Berserker'
}

export enum Race {
  LUMINARI = 'Luminari',
  FRIGIDOS = 'Frigidos',
  VELARIN = 'Velarin',
  MORDREN = 'Mordren',
  DRAKTHAR = 'Drakthar'
}

export interface Character {
  id: string;
  user_id: string;
  name: string;
  race: Race | string;
  character_class: CharacterClass | string;
  class?: string; // mantendo compatibilidade 
  level?: number;
  experience?: number;
  description?: string;
  attributes: CharacterAttributes;
  stats?: CharacterStats;
  inventory?: InventoryItem[];
  created_at: Date;
  updated_at: Date;
}

export interface CharacterAttributes {
  // Novos atributos do backend
  mutação: number;
  sabedoria: number;
  resistência: number;
  fúria: number;
  agilidade: number;
  // Alias sem acentuação para compatibilidade de frontend
  mutacao?: number;
  resistencia?: number;
  furia?: number;
  // Mantendo os antigos para compatibilidade
  strength?: number;
  dexterity?: number;
  intelligence?: number;
  constitution?: number;
  wisdom?: number;  
  charisma?: number;
}

export interface CharacterStats {
  health: number;
  max_health: number;
  mana: number;
  max_mana: number;
}

export interface InventoryItem {
  item_name: string;
  quantity: number;
  type: string;
}

export interface CreateCharacterRequest {
  name: string;
  race: Race | string;
  character_class: CharacterClass | string;
  class?: string; // mantendo compatibilidade
  description?: string;
  attributes: CharacterAttributes;
}