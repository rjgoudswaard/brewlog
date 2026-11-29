export type MethodKind = 'espresso' | 'filter';

export interface Maatje {
  email: string;
  display_name: string;
}

export interface Method {
  id: string;
  name: string;
  kind: MethodKind;
  sort_order: number;
}

export interface Bean {
  id: string;
  name: string;
  roaster: string | null;
  origin: string | null;
  process: string | null;
  roast_level: string | null;
  notes: string | null;
  photo_path: string | null;
  archived: boolean;
  created_by: string | null;
  created_at: string;
}

export interface Brew {
  id: string;
  bean_id: string;
  method_id: string;
  brewed_at: string;
  brewed_by: string;
  dose_g: number | null;
  water_g: number | null;
  grind: string | null;
  temp_c: number | null;
  time_s: number | null;
  rating: number | null;
  notes: string | null;
  photo_path: string | null;
  created_at: string;
}

export type BeanInput = Omit<Bean, 'id' | 'created_at' | 'created_by' | 'archived' | 'photo_path'> & { archived?: boolean; photo_path?: string | null };
export type BrewInput = Omit<Brew, 'id' | 'created_at' | 'brewed_by'>;

export type Scope = 'all' | 'mine';
