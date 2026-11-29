import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { deletePhotos, signPhotos } from './photos';
import { SupabaseError } from './status';
import type { Bean, BeanInput, Brew, BrewInput, Maatje, Method, Recipe, RecipeInput, Scope } from './types';

interface DataState {
  session: Session;
  email: string;
  loading: boolean;
  error: unknown;
  maatjes: Maatje[];
  methods: Method[];
  beans: Bean[];
  /** All brews from every maatje. */
  allBrews: Brew[];
  /** Brews filtered by the "Alle maatjes / Alleen ik" switch. */
  brews: Brew[];
  /** One shared recipe per bean + method. */
  recipes: Recipe[];
  recipeFor: (beanId: string, methodId: string) => Recipe | undefined;
  scope: Scope;
  setScope: (s: Scope) => void;
  isMaatje: boolean;
  photoUrl: (path: string | null | undefined) => string | undefined;
  refresh: () => Promise<void>;
  saveBean: (input: BeanInput, id?: string) => Promise<Bean>;
  deleteBean: (id: string) => Promise<void>;
  saveBrew: (input: BrewInput, id?: string) => Promise<Brew>;
  deleteBrew: (id: string) => Promise<void>;
  addMethod: (name: string, kind: Method['kind']) => Promise<Method>;
  /** Creates or replaces the recipe for input.bean_id + input.method_id. Leaves the tip alone unless notes is given. */
  saveRecipe: (input: RecipeInput) => Promise<Recipe>;
  updateRecipe: (id: string, input: Partial<RecipeInput>) => Promise<Recipe>;
  deleteRecipe: (id: string) => Promise<void>;
}

const DataContext = createContext<DataState | null>(null);
const SCOPE_KEY = 'brewlog.scope';

function fail(error: { message: string } | null, status?: number): void {
  if (error) throw new SupabaseError(error.message, status);
}

function readScope(): Scope {
  try {
    return localStorage.getItem(SCOPE_KEY) === 'mine' ? 'mine' : 'all';
  } catch {
    return 'all';
  }
}

export function DataProvider({ session, children }: { session: Session; children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [maatjes, setMaatjes] = useState<Maatje[]>([]);
  const [methods, setMethods] = useState<Method[]>([]);
  const [beans, setBeans] = useState<Bean[]>([]);
  const [allBrews, setAllBrews] = useState<Brew[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [scope, setScopeState] = useState<Scope>(readScope);
  const email = session.user.email ?? '';

  const setScope = useCallback((s: Scope) => {
    setScopeState(s);
    try {
      localStorage.setItem(SCOPE_KEY, s);
    } catch {
      /* private mode: just don't remember */
    }
  }, []);

  const signMissing = useCallback(async (paths: (string | null)[]) => {
    const list = paths.filter((p): p is string => Boolean(p));
    if (list.length === 0) return;
    const signed = await signPhotos(list);
    setPhotoUrls((prev) => ({ ...prev, ...signed }));
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [m, me, b, br, r] = await Promise.all([
        supabase.from('maatjes').select('*').order('display_name'),
        supabase.from('methods').select('*').order('sort_order').order('name'),
        supabase.from('beans').select('*').order('created_at', { ascending: false }),
        supabase.from('brews').select('*').order('brewed_at', { ascending: false }),
        supabase.from('recipes').select('*').order('updated_at', { ascending: false }),
      ]);
      fail(m.error, m.status);
      fail(me.error, me.status);
      fail(b.error, b.status);
      fail(br.error, br.status);
      setMaatjes(m.data as Maatje[]);
      setMethods(me.data as Method[]);
      setBeans(b.data as Bean[]);
      setAllBrews(br.data as Brew[]);
      // Before update 003 is run the table doesn't exist yet; the rest of the app still works.
      if (r.error) console.warn('Recipes not loaded:', r.error.message);
      setRecipes(r.error ? [] : (r.data as Recipe[]));
      void signMissing([...(b.data as Bean[]).map((x) => x.photo_path), ...(br.data as Brew[]).map((x) => x.photo_path)]);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [signMissing]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Pick up changes the other maatje made when the app comes back to the foreground.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const saveBean = useCallback(
    async (input: BeanInput, id?: string) => {
      const q = id
        ? supabase.from('beans').update(input).eq('id', id).select().single()
        : supabase.from('beans').insert(input).select().single();
      const { data, error } = await q;
      fail(error);
      const bean = data as Bean;
      setBeans((prev) => (id ? prev.map((b) => (b.id === id ? bean : b)) : [bean, ...prev]));
      await signMissing([bean.photo_path]);
      return bean;
    },
    [signMissing],
  );

  const deleteBean = useCallback(
    async (id: string) => {
      const bean = beans.find((b) => b.id === id);
      const brewPhotos = allBrews.filter((b) => b.bean_id === id).map((b) => b.photo_path);
      const { error } = await supabase.from('beans').delete().eq('id', id);
      fail(error);
      void deletePhotos([bean?.photo_path, ...brewPhotos]);
      setBeans((prev) => prev.filter((b) => b.id !== id));
      setAllBrews((prev) => prev.filter((b) => b.bean_id !== id));
      setRecipes((prev) => prev.filter((r) => r.bean_id !== id));
    },
    [beans, allBrews],
  );

  const saveBrew = useCallback(
    async (input: BrewInput, id?: string) => {
      const q = id
        ? supabase.from('brews').update(input).eq('id', id).select().single()
        : supabase.from('brews').insert(input).select().single();
      const { data, error } = await q;
      fail(error);
      const brew = data as Brew;
      setAllBrews((prev) =>
        (id ? prev.map((b) => (b.id === id ? brew : b)) : [brew, ...prev]).sort((a, b) => b.brewed_at.localeCompare(a.brewed_at)),
      );
      await signMissing([brew.photo_path]);
      return brew;
    },
    [signMissing],
  );

  const deleteBrew = useCallback(
    async (id: string) => {
      const brew = allBrews.find((b) => b.id === id);
      const { error } = await supabase.from('brews').delete().eq('id', id);
      fail(error);
      void deletePhotos([brew?.photo_path]);
      setAllBrews((prev) => prev.filter((b) => b.id !== id));
    },
    [allBrews],
  );

  const addMethod = useCallback(async (name: string, kind: Method['kind']) => {
    const { data, error } = await supabase.from('methods').insert({ name, kind }).select().single();
    fail(error);
    const method = data as Method;
    setMethods((prev) => [...prev, method]);
    return method;
  }, []);

  const saveRecipe = useCallback(
    async (input: RecipeInput) => {
      const row = { ...input, updated_by: email, updated_at: new Date().toISOString() };
      const { data, error } = await supabase.from('recipes').upsert(row, { onConflict: 'bean_id,method_id' }).select().single();
      fail(error);
      const recipe = data as Recipe;
      setRecipes((prev) => [recipe, ...prev.filter((x) => x.id !== recipe.id)]);
      return recipe;
    },
    [email],
  );

  const updateRecipe = useCallback(
    async (id: string, input: Partial<RecipeInput>) => {
      const row = { ...input, updated_by: email, updated_at: new Date().toISOString() };
      const { data, error } = await supabase.from('recipes').update(row).eq('id', id).select().single();
      fail(error);
      const recipe = data as Recipe;
      setRecipes((prev) => [recipe, ...prev.filter((x) => x.id !== id)]);
      return recipe;
    },
    [email],
  );

  const deleteRecipe = useCallback(async (id: string) => {
    const { error } = await supabase.from('recipes').delete().eq('id', id);
    fail(error);
    setRecipes((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const recipeFor = useCallback(
    (beanId: string, methodId: string) => recipes.find((x) => x.bean_id === beanId && x.method_id === methodId),
    [recipes],
  );

  const photoUrl = useCallback((path: string | null | undefined) => (path ? photoUrls[path] : undefined), [photoUrls]);

  const isMaatje = maatjes.some((m) => m.email.toLowerCase() === email.toLowerCase());
  const brews = useMemo(
    () => (scope === 'mine' ? allBrews.filter((b) => b.brewed_by.toLowerCase() === email.toLowerCase()) : allBrews),
    [scope, allBrews, email],
  );

  const value = useMemo<DataState>(
    () => ({
      session, email, loading, error, maatjes, methods, beans, allBrews, brews, recipes, recipeFor, scope, setScope, isMaatje,
      photoUrl, refresh, saveBean, deleteBean, saveBrew, deleteBrew, addMethod, saveRecipe, updateRecipe, deleteRecipe,
    }),
    [session, email, loading, error, maatjes, methods, beans, allBrews, brews, recipes, recipeFor, scope, setScope, isMaatje,
      photoUrl, refresh, saveBean, deleteBean, saveBrew, deleteBrew, addMethod, saveRecipe, updateRecipe, deleteRecipe],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataState {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
