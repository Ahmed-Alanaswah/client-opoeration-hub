export const en = {
  app: { title: 'Client Operations Hub', navigation: 'Main', language: 'Language' },
  nav: { board: 'Board', activity: 'Activity Log', integrations: 'Integrations' },
  common: {
    loading: 'Loading…',
    saving: 'Saving…',
    tryAgain: 'Try again',
    dismiss: 'Dismiss',
    cancel: 'Cancel',
    all: 'All',
    none: 'none',
    unassigned: 'Unassigned',
  },
  status: {
    new: 'New',
    in_progress: 'In Progress',
    waiting_for_customer: 'Waiting for Customer',
    completed: 'Completed',
  },
  priority: { high: 'High', medium: 'Medium', low: 'Low' },
  fields: {
    customerName: 'Customer name',
    title: 'Title',
    description: 'Description',
    contactEmail: 'Contact email',
    contactPhone: 'Contact phone',
    priority: 'Priority',
    status: 'Status',
    assigneeId: 'Assignee',
  },
  board: {
    newRequest: 'New request',
    clearFilters: 'Clear filters',
    empty: 'No requests',
    emptyFiltered: 'No requests match the filters',
    created: 'Created',
    updated: 'Updated',
  },
  /** Plural forms; each language lists the ones it needs. */
  overdue: { days_one: 'Open {{count}} day', days_other: 'Open {{count}} days' },
  form: {
    createTitle: 'New request',
    editTitle: 'Edit {{ref}}',
    contactHint: 'Provide at least one contact method.',
    create: 'Create request',
    save: 'Save changes',
    history: 'History',
  },
  validation: {
    required: '{{field}} is required',
    tooLong: '{{field}} must be at most {{max}} characters',
    email: 'Enter a valid email address',
    phone: 'Enter a valid phone number',
    contactRequired: 'Provide an email address or a phone number',
    rejected: 'The server did not accept this value',
  },
  notice: {
    created: '{{ref}} created.',
    saved: '{{ref}} saved.',
    savedDelivered: '{{ref}} saved. External system notified.',
    savedFailed: '{{ref}} saved, but the external system was not notified.',
    savedUnknown:
      '{{ref}} saved, but the result of notifying the external system was not recorded. It may have been notified.',
    notSaved: '{{ref}} not saved.',
    simulationNotChanged: 'Simulation not changed.',
  },
  errors: {
    NETWORK: 'The server could not be reached. Check that it is running, then try again.',
    VALIDATION_ERROR: 'Some values are not valid.',
    BAD_REQUEST: 'The server could not read the request.',
    NOT_FOUND: 'The item was not found.',
    INTERNAL_ERROR: 'The server had an unexpected problem. Try again.',
  },
  activity: {
    title: 'Activity Log',
    subtitle: 'The latest 200 entries, newest first.',
    empty: 'No activity yet',
    customer: 'Customer',
    actions: {
      request_created: 'Request created',
      request_updated: 'Details updated',
      status_changed: 'Status changed',
      priority_changed: 'Priority changed',
      assignment_changed: 'Assignment changed',
      integration_delivered: 'External notification delivered',
      integration_failed: 'External notification failed',
    },
  },
  integrations: {
    title: 'Notifications',
    subtitle: 'One is sent for each status change. The latest 200, newest first.',
    outcome: 'Outcome',
    request: 'Request',
    statusChange: 'Status change',
    lastAttempt: 'Last attempt',
    details: 'Details',
    noAttempt: 'No recorded attempt',
    empty: 'Nothing sent yet. Change a request’s status to send one.',
    emptyFiltered: 'No notifications with this outcome',
    status: { pending: 'Pending', delivered: 'Delivered', failed: 'Failed' },
  },
  simulation: {
    title: 'Demo control: simulated external system',
    hint: 'Choose how the simulated endpoint answers the next status change. Requests are saved either way.',
    success: 'Accept (HTTP 200)',
    failure: 'Reject (HTTP 503)',
    timeout: 'Never respond',
  },
};

type Text<T> = { [K in keyof T]: T[K] extends string ? string : Text<T[K]> };

/** Makes a missing or misspelled key in another language a compile error. */
export type Translation = Text<Omit<typeof en, 'overdue'>> & {
  overdue: Record<`days_${Intl.LDMLPluralRule}`, string>;
};
