import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Group } from '../types';

const STORAGE_KEY = 'tippekampen.groups';

type GroupRow = {
  id: string;
  name: string;
  invite_code: string;
  owner_id: string;
  created_at: string;
};

export function useGroups(userId: string, useRemote: boolean) {
  const [groups, setGroups] = useState<Group[]>([]);

  const loadLocalGroups = useCallback(() => {
    const storedGroups = window.localStorage.getItem(STORAGE_KEY);
    setGroups(storedGroups ? (JSON.parse(storedGroups) as Group[]) : []);
  }, []);

  const refreshRemoteGroups = useCallback(async () => {
    if (!supabase) {
      return;
    }

    const { data: memberships } = await supabase
      .from('group_members')
      .select('group_id')
      .eq('user_id', userId);
    const groupIds = (memberships ?? []).map((membership) => membership.group_id as string);

    if (groupIds.length === 0) {
      setGroups([]);
      return;
    }

    const { data, error } = await supabase.from('groups').select('*').in('id', groupIds);
    if (!error && data) {
      setGroups((data as GroupRow[]).map(mapGroupRow));
    }
  }, [userId]);

  useEffect(() => {
    if (!supabase || !useRemote) {
      loadLocalGroups();
      return;
    }

    refreshRemoteGroups();
  }, [loadLocalGroups, refreshRemoteGroups, useRemote]);

  const createGroup = useCallback(
    async (name: string) => {
      const inviteCode = createInviteCode(name);

      if (supabase && useRemote) {
        const { data, error } = await supabase
          .from('groups')
          .insert({ name, invite_code: inviteCode, owner_id: userId })
          .select()
          .single();

        if (!error && data) {
          const group = mapGroupRow(data as GroupRow);
          setGroups((current) => [...current, group]);
        }
        return;
      }

      const nextGroups = [
        ...groups,
        {
          id: crypto.randomUUID(),
          name,
          inviteCode,
          ownerId: userId,
          createdAt: new Date().toISOString(),
        },
      ];
      setGroups(nextGroups);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextGroups));
    },
    [groups, useRemote, userId],
  );

  const joinGroup = useCallback(
    async (inviteCode: string) => {
      if (supabase && useRemote) {
        const { data: group } = await supabase
          .from('groups')
          .select('*')
          .eq('invite_code', inviteCode)
          .single();

        if (group) {
          await supabase
            .from('group_members')
            .upsert(
              { group_id: group.id, user_id: userId, role: 'member' },
              { onConflict: 'group_id,user_id' },
            );
          await refreshRemoteGroups();
        }
        return;
      }

      if (groups.some((group) => group.inviteCode === inviteCode)) {
        return;
      }

      const nextGroups = [
        ...groups,
        {
          id: crypto.randomUUID(),
          name: `Liga ${inviteCode}`,
          inviteCode,
          ownerId: userId,
          createdAt: new Date().toISOString(),
        },
      ];
      setGroups(nextGroups);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextGroups));
    },
    [groups, refreshRemoteGroups, useRemote, userId],
  );

  return useMemo(() => ({ groups, createGroup, joinGroup }), [createGroup, groups, joinGroup]);
}

function mapGroupRow(row: GroupRow): Group {
  return {
    id: row.id,
    name: row.name,
    inviteCode: row.invite_code,
    ownerId: row.owner_id,
    createdAt: row.created_at,
  };
}

function createInviteCode(name: string) {
  return name
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 4)
    .toUpperCase()
    .padEnd(4, 'X')
    .concat(Math.floor(100 + Math.random() * 900).toString());
}
