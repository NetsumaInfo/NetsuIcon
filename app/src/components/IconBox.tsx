import clsx from 'clsx';
import type { CSSProperties } from 'react';
import { playClick, pointerLeft } from '../lib/reactions';

interface IconBoxProps {
  /** SVG markup made by `@netsuicon/core` from a document of the local folder. */
  svg: string;
  className?: string;
  /** A size in pixels, where a class cannot say it. */
  style?: CSSProperties;
  /** The name read out. Left out, the icon is decoration beside text that says it, hidden from a screen reader. */
  label?: string;
  /** The icon answers a press: an action plays to its end, a switch goes on and off. Its hover needs nothing: it is CSS. */
  alive?: boolean;
  /** An application icon: drawn full bleed, it is shown cut to a rounded square, as a platform would. */
  app?: boolean;
  /** A live icon that the keyboard presses too, with Enter or Space: a button, not a picture. */
  keys?: boolean;
}

/** Shows an icon from its markup. The SVG fills the box; its colour is the text colour of the box. */
export function IconBox({ svg, className, style, label, alive = false, app = false, keys = false }: IconBoxProps) {
  const pressable = alive && keys;
  const role = pressable ? 'button' : label === undefined ? undefined : 'img';
  return (
    <div
      role={role}
      tabIndex={pressable ? 0 : undefined}
      onKeyDown={
        pressable
          ? (event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              playClick(event.currentTarget);
            }
          : undefined
      }
      aria-label={label}
      aria-hidden={label === undefined ? true : undefined}
      className={clsx('icon-box', app && 'icon-box-app', alive && 'cursor-pointer', className)}
      style={style}
      onClick={alive ? (event) => playClick(event.currentTarget) : undefined}
      onPointerLeave={alive ? (event) => pointerLeft(event.currentTarget) : undefined}
      // The markup is ours: core escapes every attribute it writes.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
