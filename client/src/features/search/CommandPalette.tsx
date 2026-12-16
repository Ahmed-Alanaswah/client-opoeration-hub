import { useEffect, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { QueryError } from '../../components/ui/QueryError';
import { MODAL, useModal } from '../../components/ui/useModal';
import { useCommands, type Command } from './useCommands';

const optionId = (command: Command) => `option-${command.id}`;

/** Finds requests, pages and common actions by name. Focus stays in the field while the arrow keys choose. */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { close, props } = useModal(onClose);
  const [query, setQuery] = useState('');
  const [chosenId, setChosenId] = useState<string | null>(null);
  const { groups, requests } = useCommands(query);
  const commands = groups.flatMap((group) => group.commands);
  // The first result is active until another one is chosen, and again if the chosen one disappears.
  const index = Math.max(0, commands.findIndex(({ id }) => id === chosenId));
  const active = commands[index];
  const activeId = active && optionId(active);

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const run = (command: Command) => {
    // Closed first, so the focus is back on the page before another dialog opens.
    close();
    command.run();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (step && commands.length) {
      event.preventDefault();
      setChosenId(commands[(index + step + commands.length) % commands.length]!.id);
    }
    // While an input method is composing a word, Enter belongs to it.
    if (event.key === 'Enter' && active && !event.nativeEvent.isComposing) {
      event.preventDefault();
      run(active);
    }
  };

  return (
    <dialog
      {...props}
      aria-label={t('search.title')}
      // The dialog has no padding of its own, so this is a click on the backdrop.
      onClick={(event) => event.target === event.currentTarget && close()}
      className={`mx-auto mt-[min(12dvh,6rem)] mb-auto max-h-[min(34rem,80dvh)] w-[calc(100%-2rem)] max-w-xl flex-col overflow-hidden rounded-card not-open:-translate-y-2 open:flex starting:open:-translate-y-2 ${MODAL}`}
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Icon name="search" className="size-5 text-muted" />
        <input
          data-autofocus
          role="combobox"
          aria-label={t('search.title')}
          aria-autocomplete="list"
          aria-controls="search-results"
          aria-expanded={commands.length > 0}
          aria-activedescendant={activeId}
          placeholder={t('search.placeholder')}
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setChosenId(null);
          }}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent py-4 text-base outline-none placeholder:text-muted"
        />
        <kbd className="rounded border border-line px-1.5 py-0.5 font-sans text-xs text-muted pointer-coarse:hidden">
          Esc
        </kbd>
        <span className="hidden pointer-coarse:block">
          <IconButton icon="close" label={t('common.close')} onClick={close} />
        </span>
      </div>

      <div className="overflow-y-auto overscroll-contain p-2">
        <QueryError query={requests} />
        <div id="search-results" role="listbox" aria-label={t('search.title')}>
          {groups.map((group) => (
            <div key={group.title} role="group" aria-label={group.title} className="not-first:mt-2">
              <p aria-hidden className="px-3 py-1.5 text-xs font-medium text-muted">
                {group.title}
              </p>
              {group.commands.map((command) => (
                <div
                  key={command.id}
                  id={optionId(command)}
                  role="option"
                  aria-selected={command === active}
                  // Not "enter", which also fires when the list scrolls under a resting pointer.
                  onPointerMove={() => command !== active && setChosenId(command.id)}
                  // Keeps the focus in the field.
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => run(command)}
                  className="group/option flex cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-sm aria-selected:bg-accent-soft"
                >
                  <Icon name={command.icon} className="size-4.5 text-accent-solid" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">
                      <bdi>{command.label}</bdi>
                    </span>
                    {command.note && (
                      <span className="block truncate text-xs text-muted">
                        <bdi>{command.note}</bdi>
                      </span>
                    )}
                  </span>
                  <Icon name="enter" className="invisible size-4 text-muted group-aria-selected/option:visible" />
                </div>
              ))}
            </div>
          ))}
        </div>
        {!commands.length && (
          <p className="px-3 py-8 text-center text-sm wrap-anywhere text-muted">
            {requests.isPending ? t('common.loading') : t('search.empty', { query: query.trim() })}
          </p>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {query.trim() && t('search.found', { total: commands.length })}
      </p>
    </dialog>
  );
}
