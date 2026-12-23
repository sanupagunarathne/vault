import { useState } from "react";
export function Preferences() {
  const [prefs, set] = useState(() =>
    ["compact", "quiet", "minimal", "glass"].filter(
      (k) => localStorage.getItem(k) === "yes",
    ),
  );
  return (
    <section>
      <h2>Appearance</h2>
      {Object.entries({
        compact: "Compact density",
        quiet: "Reduce motion",
        minimal: "Hide recent activity",
        glass: "Translucent panels",
      }).map(([key, label]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={prefs.includes(key)}
            onChange={(e) => {
              const on = e.target.checked;
              document.documentElement.classList.toggle(key, on);
              localStorage.setItem(key, on ? "yes" : "no");
              set(on ? [...prefs, key] : prefs.filter((x) => x !== key));
            }}
          />{" "}
          {label}
        </label>
      ))}
    </section>
  );
}
export function initialize() {
  for (const key of ["compact", "quiet", "minimal", "glass"])
    document.documentElement.classList.toggle(
      key,
      localStorage.getItem(key) === "yes",
    );
}
