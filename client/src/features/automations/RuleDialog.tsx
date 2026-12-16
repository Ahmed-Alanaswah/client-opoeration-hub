import { useTranslation } from 'react-i18next';
import type { AutomationRule, TeamMember } from '../../api/contracts';
import { Dialog } from '../../components/ui/Dialog';
import { RuleForm } from './RuleForm';

/** Creates a rule, or edits the given one. */
export function RuleDialog({
  rule,
  team,
  onClose,
}: {
  rule: AutomationRule | null;
  team: TeamMember[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog title={t(rule ? 'automations.editRule' : 'automations.newRule')} width="max-w-3xl" onClose={onClose}>
      {(close) => <RuleForm rule={rule} team={team} onSaved={close} onCancel={close} />}
    </Dialog>
  );
}
