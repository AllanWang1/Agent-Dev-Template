"use client";
import { History } from "./History";
import { formatMinutes } from "@/shared/format";

import { useState } from "react";
import { estimate } from "@/features/estimate";

export default function Home() {
  const [value, setValue] = useState("90");
  const minutes = Number(value);
  const count = estimate(minutes);
  return (
    <main>
      <header>
        <span>◩ &nbsp; WEB TERMINATOR</span>
        <span>01 / STARTER</span>
      </header>
      <h1>Focus planner</h1>
      <p>Split a task into 25-minute blocks.</p>
      <section>
        <label htmlFor="minutes">Task length in minutes</label>
        <input
          id="minutes"
          type="number"
          min="1"
          max="480"
          step="1"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
          }}
        />
        <output htmlFor="minutes">
          {count === null ? (
            "Enter a whole number from 1 to 480."
          ) : (
            <>
              <strong>{count}</strong> {count === 1 ? "block" : "blocks"}
            </>
          )}
        </output>
        <div className="bars" aria-hidden="true">
          {Array.from({ length: count ?? 0 }, (_, i) => (
            <div key={i} style={{ flex: Math.min(25, minutes - i * 25) }} />
          ))}
        </div>
        {count !== null && (
          <small>
            Last block · {formatMinutes(minutes - (count - 1) * 25)}
          </small>
        )}
      </section>
      <History minutes={count === null ? null : minutes} />
    </main>
  );
}
