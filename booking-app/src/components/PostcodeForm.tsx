export function PostcodeForm({ base, defaultValue = "", error }: { base: string; defaultValue?: string; error?: string }) {
  return (
    <form action={`${base}/hire`} method="get">
      <label htmlFor="postcode">Party postcode</label>
      <div className="inline-form">
        <input
          id="postcode"
          name="postcode"
          type="text"
          autoComplete="postal-code"
          placeholder="e.g. S66 8AB"
          defaultValue={defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "postcode-error" : undefined}
          required
        />
        <button className="btn" type="submit">See prices</button>
      </div>
      {error && (
        <p id="postcode-error" className="notice notice-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
