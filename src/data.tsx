import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Bean, BeanInput, Brew, BrewInput, Member, Method } from './types';

interface DataState {
  session: Session;
  email: string;
  loading: boolean;
  error: string | null;
  members: Member[];
  methods: Method[];
  beans: Bean[];
  brews: Brew[];
  isMember: boolean;
  refresh: () => Promise<void>;
  saveBean: (input: BeanInput, id?: string) => Promise<Bean>;
  deleteBean: (id: string) => Promise<void>;
  saveBrew: (input: BrewInput, id?: string) => Promise<Brew>;
  deleteBrew: (id: string) => Promise<void>;
  addMethod: (name: string, kind: Method['kind']) => Promise<Method>;
}

const DataContext = createContext<DataState | null>(null);

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export function DataProvider({ session, children }: { session: Session; children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [methods, setMethods] = useState<Method[]>([]);
  const [beans, setBeans] = useState<Bean[]>([]);
  const [brews, setBrews] = useState<Brew[]>([]);
  const email = session.user.email ?? '';

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [m, me, b, br] = await Promise.all([
        supabase.from('members').select('*').order('display_name'),
        supabase.from('methods').select('*').order('sort_order').order('name'),
        supabase.from('beans').select('*').order('created_at', { ascending: false }),
        supabase.from('brews').select('*').order('brewed_at', { ascending: false }),
      ]);
      fail(m.error);
      fail(me.error);
      fail(b.error);
      fail(br.error);
      setMembers(m.data as Member[]);
      setMethods(me.data as Method[]);
      setBeans(b.data as Bean[]);
      setBrews(br.data as Brew[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Pick up changes the other person made when the app comes back to the foreground.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const saveBean = useCallback(async (input: BeanInput, id?: string) => {
    const q = id
      ? supabase.from('beans').update(input).eq('id', id).select().single()
      : supabase.from('beans').insert(input).select().single();
    const { data, error } = await q;
    fail(error);
    const bean = data as Bean;
    setBeans((prev) => (id ? prev.map((b) => (b.id === id ? bean : b)) : [bean, ...prev]));
    return bean;
  }, []);

  const deleteBean = useCallback(async (id: string) => {
    const { error } = await supabase.from('beans').delete().eq('id', id);
    fail(error);
    setBeans((prev) => prev.filter((b) => b.id !== id));
    setBrews((prev) => prev.filter((b) => b.bean_id !== id));
  }, []);

  const saveBrew = useCallback(async (input: BrewInput, id?: string) => {
    const q = id
      ? supabase.from('brews').update(input).eq('id', id).select().single()
      : supabase.from('brews').insert(input).select().single();
    const { data, error } = await q;
    fail(error);
    const brew = data as Brew;
    setBrews((prev) =>
      (id ? prev.map((b) => (b.id === id ? brew : b)) : [brew, ...prev]).sort((a, b) => b.brewed_at.localeCompare(a.brewed_at)),
    );
    return brew;
  }, []);

  const deleteBrew = useCallback(async (id: string) => {
    const { error } = await supabase.from('brews').delete().eq('id', id);
    fail(error);
    setBrews((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const addMethod = useCallback(async (name: string, kind: Method['kind']) => {
    const { data, error } = await supabase.from('methods').insert({ name, kind }).select().single();
    fail(error);
    const method = data as Method;
    setMethods((prev) => [...prev, method]);
    return method;
  }, []);

  const isMember = members.some((m) => m.email.toLowerCase() === email.toLowerCase());

  const value = useMemo<DataState>(
    () => ({ session, email, loading, error, members, methods, beans, brews, isMember, refresh, saveBean, deleteBean, saveBrew, deleteBrew, addMethod }),
    [session, email, loading, error, members, methods, beans, brews, isMember, refresh, saveBean, deleteBean, saveBrew, deleteBrew, addMethod],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataState {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
