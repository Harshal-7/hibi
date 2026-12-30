import type { ReactNode, RefObject } from "react";

import { Icon } from "../icon";
import { Veil } from "../sheet";
import { named } from "./parts";

type Props = {
  label: string;
  /** Classes: the colour of what is on it, and its own. */
  look: string;
  /** The thing itself, on the card. */
  card: ReactNode;
  /** Its parts, in the tray. `tray` changes when the tray shows something else. */
  children: ReactNode; tray?: string;
  /** Where the cursor goes when the card is tapped. */
  field?: RefObject<HTMLElement | null>;
  go: string; save: () => void; remove?: () => void; onClose: () => void;
  /** More buttons beside the cross. */
  corner?: ReactNode;
};

/** The small form for anything but a to-do, an event, a habit and a goal. A tap on a button leaves you in the field you are in, so the keyboard stays. */
export function CardForm({ label, look, card, children, tray, field, go, save, remove, onClose, corner }: Props) {
  return (
    <Veil onClose={onClose}>
      <form className={`cmp thing ${look}`} role="dialog" aria-modal aria-label={label} tabIndex={-1} noValidate onSubmit={(e) => { e.preventDefault(); save(); }} onMouseDown={(e) => { if ((e.target as Element).closest("button")) e.preventDefault(); }}>
        <section className="c-card" onClick={(e) => { if (!(e.target as Element).closest("button,textarea,input")) field?.current?.focus(); }}>{card}</section>
        <div className="c-tools">
          <div className="c-tray"><div key={tray}>{children}</div></div>
          <footer className="c-foot">
            {remove && <button type="button" className="c-del" onClick={remove}><Icon name="trash-2" />Delete</button>}
            <button type="submit" className="c-go go">{go}</button>
          </footer>
        </div>
        {corner}
        <button type="button" className="c-x" {...named("Close")} onClick={onClose}><Icon name="x" /></button>
      </form>
    </Veil>
  );
}
