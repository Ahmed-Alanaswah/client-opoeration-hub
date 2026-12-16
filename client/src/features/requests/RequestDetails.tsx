import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClientRequest, TeamMember } from '../../api/contracts';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { QueryState } from '../../components/ui/QueryState';
import { RowsSkeleton } from '../../components/ui/Skeleton';
import { useFormatDateTime } from '../../hooks/useFormatDateTime';
import { ActivityList } from '../activity/ActivityList';
import { useActivity } from '../activity/queries';
import { RequestNotifications } from '../integrations/RequestNotifications';
import { SlaIndicator } from '../sla/SlaIndicator';
import { PriorityBadge } from './PriorityBadge';
import { RequestControls } from './RequestControls';
import { STATUS_STYLES } from './statusStyles';

export function RequestDetails({
  request,
  team,
  now,
  focusEdit,
  onEdit,
}: {
  request: ClientRequest;
  team: TeamMember[];
  now: string;
  /** After editing, the keyboard continues from the edit button. */
  focusEdit: boolean;
  onEdit: () => void;
}) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const history = useActivity(request.id);
  const { contactEmail, contactPhone, assignee, sla } = request;

  return (
    <div className="animate-fade divide-y divide-line px-5 sm:px-6">
      <Section title={t('form.sections.handling')}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge {...STATUS_STYLES[request.status]}>{t(`status.${request.status}`)}</Badge>
          <PriorityBadge priority={request.priority} />
          <span className="flex min-w-0 items-center gap-2 text-sm">
            <Avatar name={assignee?.name ?? null} />
            <bdi className="truncate">{assignee?.name ?? t('common.unassigned')}</bdi>
          </span>
        </div>
        <div className="max-w-sm">
          <RequestControls request={request} team={team} />
        </div>
      </Section>

      <Section title={t('sla.label')}>
        {sla && <SlaIndicator sla={sla} now={now} />}
        <dl className={`grid gap-x-6 gap-y-3 text-sm sm:grid-cols-3 ${sla ? 'mt-4' : ''}`}>
          <Fact term={t('board.due')}>{sla ? formatDateTime(sla.dueAt) : t('common.none')}</Fact>
          <Fact term={t('board.created')}>{formatDateTime(request.createdAt)}</Fact>
          <Fact term={t('board.updated')}>{formatDateTime(request.updatedAt)}</Fact>
        </dl>
      </Section>

      <Section
        title={t('form.sections.request')}
        action={
          <Button size="sm" icon="pencil" autoFocus={focusEdit} onClick={onEdit}>
            {t('details.edit')}
          </Button>
        }
      >
        <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
          <Fact term={t('fields.customerName')} wide>
            <bdi>{request.customerName}</bdi>
          </Fact>
          <Fact term={t('fields.description')} wide>
            <span dir="auto" className="block text-start whitespace-pre-wrap">
              {request.description}
            </span>
          </Fact>
          <Fact term={t('fields.contactEmail')}>
            {contactEmail ? <ContactLink scheme="mailto" address={contactEmail} /> : t('common.none')}
          </Fact>
          <Fact term={t('fields.contactPhone')}>
            {contactPhone ? <ContactLink scheme="tel" address={contactPhone} /> : t('common.none')}
          </Fact>
        </dl>
      </Section>

      <Section title={t('details.notifications')}>
        <RequestNotifications requestId={request.id} />
      </Section>

      <Section title={t('details.activity')}>
        <QueryState query={history} skeleton={<RowsSkeleton count={3} framed={false} />}>
          {(entries) => <ActivityList entries={entries} />}
        </QueryState>
      </Section>
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="py-5">
      <div className="mb-3 flex min-h-8 items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-accent-ink">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Fact({ term, wide = false, children }: { term: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-muted">{term}</dt>
      <dd className="mt-0.5 wrap-anywhere tabular-nums">{children}</dd>
    </div>
  );
}

function ContactLink({ scheme, address }: { scheme: 'mailto' | 'tel'; address: string }) {
  return (
    <a href={`${scheme}:${address}`} className="rounded-sm text-accent-ink underline underline-offset-2">
      <bdi dir="ltr">{address}</bdi>
    </a>
  );
}
