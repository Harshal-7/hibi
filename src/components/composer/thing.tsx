import { useRef, useState } from "react";

import type { Mark, Tone } from "@/lib/planner/types";

import { Tile } from "../icon";
import { CardForm } from "./card-form";
import { named } from "./parts";
import { Looks } from "./trays";

type Look = { tile: Tone; icon: Mark };
type Props = {
  /** What it is, for the title and the button: "thing", "place". */
  word: string;
  look: Look; setLook: (x: Partial<Look>) => void;
  name: string; setName: (name: string) => void; ask: string;
  /** What will be saved, in a few words under the name. */
  says: React.ReactNode; error: string;
  /** Only something that is there already can be deleted. */
  save: () => void; remove?: () => void; onClose: () => void;
  /** Its other parts, in the tray. */
  children: React.ReactNode;
};

/** The form for anything with a name, an icon and a colour. A tap on the tile opens the icons in place of the parts. */
export function Thing({ word, look, setLook, name, setName, ask, says, error, save, remove, onClose, children }: Props) {
  const [looking, setLooking] = useState(false), field = useRef<HTMLTextAreaElement>(null);
  return (
    <CardForm label={`${remove ? "Change this" : "Add a"} ${word}`} look={look.tile} field={field} tray={String(looking)} go={remove ? "Save" : `Add a ${word}`} save={save} remove={remove} onClose={onClose} card={<>
      <button type="button" className="c-tile" {...named("Icon and colour")} aria-expanded={looking} onClick={() => setLooking(!looking)}><Tile key={`${look.tile}${look.icon}`} x={look} size="lg" /></button>
      <div className="c-words">
        <p className="c-error" role="alert">{error}</p>
        <div className="c-name" style={{ "--fit": name.length > 34 ? 0.8 : 1 } as React.CSSProperties}>
          <p aria-hidden>{name || ask}{" "}</p>
          <textarea ref={field} rows={1} data-first={remove ? undefined : ""} aria-label="Name" autoComplete="off" spellCheck={false} maxLength={120} enterKeyHint="done" value={name} placeholder={ask} onChange={(e) => setName(e.target.value.replace(/\n/g, " "))}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } }} />
        </div>
        <p className="c-line">{says}</p>
      </div>
    </>}>{looking ? <Looks {...look} set={setLook} /> : children}</CardForm>
  );
}
