import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DownloadButtonProps {
  /** What the file holds. */
  text: string;
  /** Its name, extension included. */
  file: string;
  /** Its type, for the browser. */
  type: string;
}

/** Saves a text as a file, under the name it will have in the project. */
export function DownloadButton({ text, file, type }: DownloadButtonProps) {
  const { t } = useTranslation();
  const save = (): void => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = file;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <button
      type="button"
      title={file}
      onClick={save}
      className="flex h-control shrink-0 items-center gap-1.5 rounded-control px-2 text-muted hover:bg-surface-2 hover:text-fg"
    >
      <Download aria-hidden className="size-3" />
      {t('code.download')}
    </button>
  );
}
