"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/components/layout/locale-provider";
import { cn } from "@/lib/utils";

export type CityOption = "MUMBAI" | "PUNE" | "NASHIK";

export interface SearchQueryValues {
  city: CityOption;
  date: string;
  vehicleType: "ALL" | "LUXURY_BUS" | "PRIVATE_CAR";
  acType: "ALL" | "AC" | "NON_AC";
}

const CITY_ITEMS: { value: CityOption; labelEn: string; labelMr: string }[] = [
  { value: "PUNE", labelEn: "Pune (Swargate / Shivajinagar)", labelMr: "पुणे (स्वारगेट / शिवाजीनगर)" },
  { value: "MUMBAI", labelEn: "Mumbai (Dadar / Borivali / Thane)", labelMr: "मुंबई (दादर / बोरिवली / ठाणे)" },
  { value: "NASHIK", labelEn: "Nashik (CBS / Dwarka Circle)", labelMr: "नाशिक (सीबीएस / द्वारका सर्कल)" },
];

export function SearchBar({
  initialValues,
  onSearch,
}: {
  initialValues: SearchQueryValues;
  onSearch: (values: SearchQueryValues) => void;
}) {
  const { locale, messages } = useLocale();
  const [city, setCity] = React.useState<CityOption>(initialValues.city);
  const [cityInput, setCityInput] = React.useState(() => {
    const match = CITY_ITEMS.find((c) => c.value === initialValues.city);
    return match ? (locale === "mr" ? match.labelMr : match.labelEn) : "";
  });
  const [openList, setOpenList] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [date, setDate] = React.useState(initialValues.date);
  const [vehicleType, setVehicleType] = React.useState(initialValues.vehicleType);
  const [acType, setAcType] = React.useState(initialValues.acType);

  const filteredCities = React.useMemo(() => {
    const q = cityInput.trim().toLowerCase();
    if (!q) return CITY_ITEMS;
    return CITY_ITEMS.filter(
      (c) =>
        c.labelEn.toLowerCase().includes(q) ||
        c.labelMr.toLowerCase().includes(q) ||
        c.value.toLowerCase().includes(q),
    );
  }, [cityInput]);

  function selectCity(item: (typeof CITY_ITEMS)[number]) {
    setCity(item.value);
    setCityInput(locale === "mr" ? item.labelMr : item.labelEn);
    setOpenList(false);
  }

  function handleCityKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpenList(true);
      setActiveIndex((prev) =>
        filteredCities.length === 0 ? 0 : (prev + 1) % filteredCities.length,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpenList(true);
      setActiveIndex((prev) =>
        filteredCities.length === 0
          ? 0
          : (prev - 1 + filteredCities.length) % filteredCities.length,
      );
    } else if (e.key === "Enter" && openList) {
      e.preventDefault();
      const chosen = filteredCities[activeIndex];
      if (chosen) selectCity(chosen);
    } else if (e.key === "Escape") {
      setOpenList(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSearch({ city, date, vehicleType, acType });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-md border border-border bg-surface p-4"
    >
      <div className="grid gap-3 md:grid-cols-12 md:items-end">
        <div className="relative md:col-span-4">
          <label
            htmlFor="search-city-input"
            className="mb-1.5 block text-sm font-semibold text-text-secondary"
          >
            {messages.search.fromCity}
          </label>
          <Input
            id="search-city-input"
            role="combobox"
            aria-expanded={openList}
            aria-controls="city-autosuggest-list"
            aria-autocomplete="list"
            value={cityInput}
            placeholder={messages.search.cityPlaceholder}
            onFocus={() => setOpenList(true)}
            onBlur={() => window.setTimeout(() => setOpenList(false), 150)}
            onChange={(e) => {
              setCityInput(e.target.value);
              setOpenList(true);
              setActiveIndex(0);
            }}
            onKeyDown={handleCityKeyDown}
          />
          {openList && filteredCities.length > 0 ? (
            <ul
              id="city-autosuggest-list"
              role="listbox"
              style={{ boxShadow: "var(--shadow-popover)" }}
              className="absolute left-0 right-0 top-full z-30 mt-1 rounded-sm border border-border bg-surface py-1"
            >
              {filteredCities.map((item, idx) => (
                <li
                  key={item.value}
                  role="option"
                  aria-selected={city === item.value}
                  className={cn(
                    "flex min-h-[44px] cursor-pointer items-center px-3 py-2 text-base",
                    idx === activeIndex
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "text-foreground hover:bg-surface-raised",
                  )}
                  onMouseDown={() => selectCity(item)}
                >
                  {locale === "mr" ? item.labelMr : item.labelEn}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="search-date-input"
            className="mb-1.5 block text-sm font-semibold text-text-secondary"
          >
            {messages.search.travelDate}
          </label>
          <Input
            id="search-date-input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="tabular-nums"
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="search-vehicle-select"
            className="mb-1.5 block text-sm font-semibold text-text-secondary"
          >
            {messages.search.vehicleType}
          </label>
          <select
            id="search-vehicle-select"
            value={vehicleType}
            onChange={(e) =>
              setVehicleType(e.target.value as SearchQueryValues["vehicleType"])
            }
            className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">{messages.search.allVehicles}</option>
            <option value="LUXURY_BUS">{messages.search.luxuryBus}</option>
            <option value="PRIVATE_CAR">{messages.search.privateCar}</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="search-ac-select"
            className="mb-1.5 block text-sm font-semibold text-text-secondary"
          >
            {messages.search.acFilter}
          </label>
          <select
            id="search-ac-select"
            value={acType}
            onChange={(e) =>
              setAcType(e.target.value as SearchQueryValues["acType"])
            }
            className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">{messages.search.allAc}</option>
            <option value="AC">{messages.search.acOnly}</option>
            <option value="NON_AC">{messages.search.nonAcOnly}</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <Button type="submit" className="w-full">
            {messages.search.searchButton}
          </Button>
        </div>
      </div>
    </form>
  );
}
