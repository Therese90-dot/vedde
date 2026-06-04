import { FormEvent, useMemo, useState } from 'react';
import type { Translation } from '../lib/i18n';
import type { Group } from '../types';

type GroupsPageProps = {
  groups: Group[];
  onCreateGroup: (name: string) => void;
  onJoinGroup: (inviteCode: string) => void;
  t: Translation;
};

export function GroupsPage({ groups, onCreateGroup, onJoinGroup, t }: GroupsPageProps) {
  const [groupName, setGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const groupCountText = useMemo(
    () => t.groupCount(groups.length),
    [groups.length, t],
  );

  function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!groupName.trim()) {
      return;
    }
    onCreateGroup(groupName.trim());
    setGroupName('');
  }

  function joinGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inviteCode.trim()) {
      return;
    }
    onJoinGroup(inviteCode.trim().toUpperCase());
    setInviteCode('');
  }

  return (
    <section className="page-stack">
      <div className="page-header">
        <p>{groupCountText}</p>
        <h1>{t.groupsTitle}</h1>
      </div>

      <div className="form-grid">
        <form className="tool-card" onSubmit={createGroup}>
          <h2>{t.createLeague}</h2>
          <label>
            {t.leagueName}
            <input
              onChange={(event) => setGroupName(event.target.value)}
              placeholder={t.leaguePlaceholder}
              type="text"
              value={groupName}
            />
          </label>
          <button className="primary-button wide" type="submit">
            {t.create}
          </button>
        </form>

        <form className="tool-card" onSubmit={joinGroup}>
          <h2>{t.joinLeague}</h2>
          <label>
            {t.inviteCode}
            <input
              onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
              placeholder={t.invitePlaceholder}
              type="text"
              value={inviteCode}
            />
          </label>
          <button className="secondary-button wide" type="submit">
            {t.join}
          </button>
        </form>
      </div>

      <div className="simple-list">
        {groups.map((group) => (
          <article className="group-card" key={group.id}>
            <div>
              <strong>{group.name}</strong>
              <span>
                {t.code}: {group.inviteCode}
              </span>
            </div>
            <button type="button">{t.share}</button>
          </article>
        ))}
      </div>
    </section>
  );
}
