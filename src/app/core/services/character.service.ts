import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiService } from './api.service';
import { Character, CharacterAttributes, CreateCharacterRequest } from '../models/character.model';

@Injectable({ providedIn: 'root' })
export class CharacterService {
  private readonly collectionEndpoint = '/characters';
  private readonly itemEndpoint = '/character';
  private readonly defaultLevel = 1;

  constructor(private apiService: ApiService) {}

  getCharacters(): Observable<Character[]> {
    return this.apiService.get<Character[]>(this.collectionEndpoint).pipe(
      map(list => list.map(c => this.normalizeCharacter(c)))
    );
  }

  getCharacter(id: string): Observable<Character> {
    return this.apiService.get<Character>(`${this.itemEndpoint}/${id}`).pipe(
      map(c => this.normalizeCharacter(c))
    );
  }

  createCharacter(characterData: CreateCharacterRequest): Observable<Character> {
    const payload = this.buildCreatePayload(characterData);
    return this.apiService.post<Character>(this.collectionEndpoint, payload).pipe(
      map(c => this.normalizeCharacter(c))
    );
  }

  updateCharacter(id: string, characterData: Partial<Character>): Observable<Character> {
    const payload = this.buildUpdatePayload(characterData);
    return this.apiService.put<Character>(`${this.itemEndpoint}/${id}`, payload).pipe(
      map(c => this.normalizeCharacter(c))
    );
  }

  deleteCharacter(id: string): Observable<void> {
    return this.apiService.delete<void>(`${this.itemEndpoint}/${id}`);
  }

  private normalizeCharacter(character: Character): Character {
    if (!character) return character;
    const src: any = character as any;
    const id = String(src.id ?? src._id ?? src.uuid ?? src.character_id ?? src.characterId ?? '');
    const attrs = this.normalizeAttributes(character.attributes);
    return {
      ...character,
      id,
      class: (character as any).class ?? (character.character_class as string) ?? '',
      character_class: character.character_class ?? (character as any).class ?? '',
      attributes: attrs,
    } as Character;
  }

  private buildCreatePayload(data: Partial<Character> | CreateCharacterRequest): CreateCharacterRequest {
    const src: any = data ?? {};
    const attributes = this.buildAttributes(src.attributes);

    return {
      name: src.name ?? '',
      race: src.race ?? '',
      character_class: src.character_class ?? src.class ?? '',
      description: src.description,
      attributes
    } as CreateCharacterRequest;
  }

  private buildUpdatePayload(data: Partial<Character>): { name: string; class: string; level: number; attributes: CharacterAttributes } {
    const src: any = data ?? {};
    const attributes = this.buildAttributes(src.attributes);
    const levelCandidate = Number(src.level ?? this.defaultLevel);
    const level = Number.isFinite(levelCandidate) && levelCandidate > 0 ? levelCandidate : this.defaultLevel;

    return {
      name: src.name ?? '',
      class: src.class ?? src.character_class ?? '',
      level,
      attributes
    };
  }

  private buildAttributes(attributes?: Partial<CharacterAttributes>): CharacterAttributes {
    const src: any = attributes ?? {};
    const read = (...keys: string[]): number => {
      for (const key of keys) {
        if (key in src && src[key] !== undefined && src[key] !== null) {
          const value = Number(src[key]);
          if (!Number.isNaN(value)) {
            return value;
          }
        }
      }
      return 0;
    };

    const mutacao = read('mutacao', 'mutação', 'strength');
    const sabedoria = read('sabedoria', 'wisdom', 'intelligence');
    const resistencia = read('resistencia', 'resistência', 'constitution');
    const furia = read('furia', 'fúria', 'charisma');
    const agilidade = read('agilidade', 'dexterity');

    const payload: CharacterAttributes = {
      mutacao,
      mutação: mutacao,
      sabedoria,
      resistencia,
      resistência: resistencia,
      furia,
      fúria: furia,
      agilidade
    } as CharacterAttributes;

    return payload;
  }

  private normalizeAttributes(attributes?: CharacterAttributes): CharacterAttributes {
    const src: any = attributes ?? {};
    const mutacao = src.mutacao ?? 0;
    const sabedoria = src.sabedoria ?? 0;
    const resistencia = src.resistencia ?? 0;
    const furia = src.furia ?? 0;
    const agilidade = src.agilidade ?? 0;

    return {
      ...src,
      mutacao,
      sabedoria,
      resistencia,
      furia,
      agilidade,
    } as CharacterAttributes;
  }
}
