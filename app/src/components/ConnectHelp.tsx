import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CopyButton } from './CopyButton';
import { Segmented } from './Segmented';

const MODES = ['tools', 'code', 'both'] as const;
type Mode = (typeof MODES)[number];

// Commands are code, not prose: they are the same in every language.
const TOOLS = 'claude mcp add --transport http netsuicon http://127.0.0.1:6210/mcp';
const CODE = 'claude mcp add --transport http netsuicon-code http://127.0.0.1:6210/mcp-code';
const COMMANDS: Record<Mode, string> = { tools: TOOLS, code: CODE, both: `${TOOLS}\n${CODE}` };

/** How to link the agent of a code editor to this server: the one thing to do before asking for an icon. */
export function ConnectHelp({ dir }: { dir: string }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>('tools');
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted">{t('connect.body')}</p>
      <Segmented<Mode> wide label={t('connect.mode')} choices={MODES.map((value) => ({ value, label: t(`connect.modes.${value}`) }))} value={mode} onChange={setMode} />
      <p className="text-muted">{t(`connect.hints.${mode}`)}</p>
      <div className="flex items-center gap-1 rounded-inner bg-bg p-1 pl-3">
        <code className="min-w-0 flex-1 font-mono break-all whitespace-pre-wrap select-all">{COMMANDS[mode]}</code>
        <CopyButton text={COMMANDS[mode]} bare />
      </div>
      <p className="text-muted">{t('connect.ask')}</p>
      {dir !== '' && <p className="text-muted">{t('connect.folder', { dir })}</p>}
    </div>
  );
}
