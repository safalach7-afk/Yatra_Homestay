"use client";

import { useState } from "react";
import { addDays } from "@/lib/dates";
import { inputClass, labelClass } from "./styles";

const MAX_NIGHTS = 14; // the same limit Django enforces

type Props = {
  today: string;
  idPrefix: string;
  defaultCheckIn?: string;
  defaultCheckOut?: string;
};

export function DateRangeFields({ today, idPrefix, defaultCheckIn = "", defaultCheckOut = "" }: Props) {
  const [checkIn, setCheckIn] = useState(defaultCheckIn);
  const [checkOut, setCheckOut] = useState(defaultCheckOut);

  function onCheckInChange(value: string) {
    setCheckIn(value);
    // Drop a check-out that is no longer valid, instead of showing an error later
    if (value && checkOut && (checkOut <= value || checkOut > addDays(value, MAX_NIGHTS))) {
      setCheckOut("");
    }
  }

  const minOut = addDays(checkIn || today, 1);
  const maxOut = checkIn ? addDays(checkIn, MAX_NIGHTS) : undefined;

  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-in`} className={labelClass}>Check-in</label>
        <input
          id={`${idPrefix}-in`}
          name="check_in"
          type="date"
          min={today}
          value={checkIn}
          onChange={(e) => onCheckInChange(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-out`} className={labelClass}>Check-out</label>
        <input
          id={`${idPrefix}-out`}
          name="check_out"
          type="date"
          min={minOut}
          max={maxOut}
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          className={inputClass}
        />
      </div>
    </>
  );
}