/** An amount in large letters. */
export const Rupees = ({ label, ...rest }: { label: string } & React.ComponentProps<"input">) => (
  <label className="m-field"><span aria-hidden>₹</span><input type="text" inputMode="decimal" autoComplete="off" maxLength={14} enterKeyHint="done" placeholder="0" aria-label={label} {...rest} /></label>
);
/** The same on a card, where it is the thing itself. */
export const CardRupees = ({ label, ...rest }: { label: string } & React.ComponentProps<"input">) => (
  <label className="m-amount"><span aria-hidden>₹</span><input type="text" inputMode="decimal" autoComplete="off" maxLength={14} enterKeyHint="done" placeholder="0" aria-label={label} {...rest} /></label>
);
