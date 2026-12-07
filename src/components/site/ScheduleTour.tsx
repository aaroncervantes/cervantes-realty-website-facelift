import { useMemo, useState } from "react";
import { Calendar } from "lucide-react";
import { agentEmailLink } from "@/lib/site";
import { buyTypeform } from "@/lib/typeform";
import { fill, useLang } from "@/lib/i18n";

export function ScheduleTour({ address }: { address: string }) {
  const { t } = useLang();
  const DATES = [t.tourThisWeek, t.tourThisWeekend, t.tourNextWeek] as const;
  const TIMES = [t.tourMorning, t.tourAfternoon, t.tourEvening] as const;
  const MODES = [t.tourInPerson, t.tourVideo] as const;

  const [date, setDate] = useState<string>(DATES[0]);
  const [time, setTime] = useState<string>(TIMES[0]);
  const [mode, setMode] = useState<string>(MODES[0]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  // Keep selected chips valid when language toggles
  const dateOptions = DATES as readonly string[];
  const timeOptions = TIMES as readonly string[];
  const modeOptions = MODES as readonly string[];
  const safeDate = dateOptions.includes(date) ? date : dateOptions[0];
  const safeTime = timeOptions.includes(time) ? time : timeOptions[0];
  const safeMode = modeOptions.includes(mode) ? mode : modeOptions[0];

  const message = useMemo(() => {
    const bits = [
      fill(t.tourMailIntro, { address }),
      fill(t.tourMailWindow, { date: safeDate, time: safeTime, mode: safeMode }),
      name ? fill(t.tourMailName, { name }) : "",
      email ? fill(t.tourMailEmail, { email }) : "",
      phone ? fill(t.tourMailPhone, { phone }) : "",
      notes ? fill(t.tourMailNotes, { notes }) : "",
    ].filter(Boolean);
    return bits.join(" ");
  }, [address, safeDate, safeTime, safeMode, name, email, phone, notes, t]);

  const mailHref = agentEmailLink(
    fill(t.tourMailSubject, { address }),
    message,
  );

  return (
    <div className="bg-[#1a1a1a] text-white p-6 rounded-2xl shadow-xl">
      <h3 className="font-serif text-2xl font-bold text-center mb-1">
        {t.requestTour}
      </h3>
      <p className="text-xs text-gray-400 text-center mb-6">{t.tourLead}</p>

      <div className="grid grid-cols-3 gap-2 mb-4 text-center">
        {dateOptions.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDate(d)}
            className={`p-3 rounded-xl border text-xs font-semibold transition-all ${
              safeDate === d
                ? "bg-[#c9a84c] border-[#c9a84c] text-white shadow-md"
                : "border-gray-700 bg-black/40 text-gray-300 hover:border-gray-500"
            }`}
          >
            <Calendar className="w-3.5 h-3.5 mx-auto mb-1 opacity-80" />
            {d}
          </button>
        ))}
      </div>

      <div className="mb-4">
        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block mb-1">
          {t.timeOfDay}
        </label>
        <select
          value={safeTime}
          onChange={(e) => setTime(e.target.value)}
          className="w-full bg-black/50 border border-gray-700 rounded-lg p-3 text-xs text-white focus:border-[#c9a84c] outline-none"
        >
          {timeOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2 mb-6">
        {modeOptions.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 py-2 text-[11px] font-semibold rounded-lg border transition-colors ${
              safeMode === m
                ? "bg-white text-black border-white"
                : "border-gray-700 text-gray-400 hover:border-gray-500"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="space-y-3 mb-4">
        <input
          type="text"
          placeholder={t.fullNamePh}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-black/50 border border-gray-700 rounded-lg p-3 text-xs text-white placeholder:text-gray-500 focus:border-[#c9a84c] outline-none"
        />
        <input
          type="email"
          placeholder={t.emailAddressPh}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full bg-black/50 border border-gray-700 rounded-lg p-3 text-xs text-white placeholder:text-gray-500 focus:border-[#c9a84c] outline-none"
        />
        <input
          type="tel"
          placeholder={t.phoneNumberPh}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full bg-black/50 border border-gray-700 rounded-lg p-3 text-xs text-white placeholder:text-gray-500 focus:border-[#c9a84c] outline-none"
        />
        <textarea
          placeholder={t.specialRequestsPh}
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full bg-black/50 border border-gray-700 rounded-lg p-3 text-xs text-white placeholder:text-gray-500 focus:border-[#c9a84c] outline-none resize-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <a
          href={mailHref}
          className="w-full bg-[#c9a84c] text-white py-3.5 rounded-lg text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity shadow-lg text-center"
        >
          {t.emailRequest}
        </a>
        <a
          href={buyTypeform("listing")}
          target="_blank"
          rel="noopener noreferrer"
          className="text-center text-[11px] text-gray-400 hover:text-[#c9a84c] pt-1"
        >
          {t.orBuyForm}
        </a>
      </div>
    </div>
  );
}
