/** Honeypot field: invisible to people, tempting to bots. Anything typed here makes the database ignore the submission. */
export function Trap({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute top-0 start-0 h-px w-px overflow-hidden opacity-0 [clip-path:inset(50%)]">
      <label htmlFor={id}>Company</label>
      <input id={id} name="company" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
