import { useTranslation } from 'react-i18next';
import type { TeamMember } from '../../api/contracts';

/** The current owner stays visible even while the team list is loading or has failed to load. */
export function AssigneeOptions({
  team,
  current,
  showRole = false,
}: {
  team: TeamMember[];
  current?: TeamMember | null;
  showRole?: boolean;
}) {
  const { t } = useTranslation();
  const members = team.length || !current ? team : [current];
  return (
    <>
      <option value="">{t('common.unassigned')}</option>
      {members.map((member) => (
        <option key={member.id} value={member.id}>
          {showRole ? `${member.name}, ${member.role}` : member.name}
        </option>
      ))}
    </>
  );
}
