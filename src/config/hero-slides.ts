/**
 * Central media configuration for the 6-slide homepage hero carousel.
 * Swap any demo photo path here once your real fleet, group, and hotel
 * photographs are added to `public/images/hero-slides/`.
 */

export interface AshtavinayakIdolItem {
  id: string;
  name: string;
  place: string;
  src: string;
  objectPosition: string;
  scaleClass: string;
  /** Alternating staggered row matching the classic Ashtavinayak wave */
  position: "up" | "down";
  /** Subtle 3D perspective angle so each real idol frame pops in 3D */
  tiltDeg: number;
}

export const ASHTAVINAYAK_3D_IDOLS: readonly AshtavinayakIdolItem[] = [
  {
    id: "morgaon",
    name: "Mayureshwar",
    place: "Morgaon",
    src: "/images/hero-slides/ganapati/01-morgaon.jpg",
    objectPosition: "50% 42%",
    scaleClass: "scale-[1.06]",
    position: "up",
    tiltDeg: 10,
  },
  {
    id: "siddhatek",
    name: "Siddhivinayak",
    place: "Siddhatek",
    src: "/images/hero-slides/ganapati/02-siddhatek.jpg",
    objectPosition: "50% 34%",
    scaleClass: "scale-[1.18]",
    position: "down",
    tiltDeg: 7,
  },
  {
    id: "pali",
    name: "Ballaleshwar",
    place: "Pali",
    src: "/images/hero-slides/ganapati/03-pali.jpg",
    objectPosition: "50% 34%",
    scaleClass: "scale-[1.18]",
    position: "up",
    tiltDeg: 4,
  },
  {
    id: "mahad",
    name: "Varadavinayak",
    place: "Mahad",
    src: "/images/hero-slides/ganapati/04-mahad.jpg",
    objectPosition: "50% 42%",
    scaleClass: "scale-[1.06]",
    position: "down",
    tiltDeg: 2,
  },
  {
    id: "theur",
    name: "Chintamani",
    place: "Theur",
    src: "/images/hero-slides/ganapati/05-theur.jpg",
    objectPosition: "50% 44%",
    scaleClass: "scale-[1.12]",
    position: "up",
    tiltDeg: -2,
  },
  {
    id: "lenyadri",
    name: "Girijatmaj",
    place: "Lenyadri",
    src: "/images/hero-slides/ganapati/06-lenyadri.jpg",
    objectPosition: "50% 36%",
    scaleClass: "scale-[1.18]",
    position: "down",
    tiltDeg: -4,
  },
  {
    id: "ozar",
    name: "Vighnahar",
    place: "Ozar",
    src: "/images/hero-slides/ganapati/07-ozar.jpg",
    objectPosition: "50% 32%",
    scaleClass: "scale-[1.2]",
    position: "up",
    tiltDeg: -7,
  },
  {
    id: "ranjangaon",
    name: "Mahaganpati",
    place: "Ranjangaon",
    src: "/images/hero-slides/ganapati/08-ranjangaon.jpg",
    objectPosition: "50% 36%",
    scaleClass: "scale-[1.18]",
    position: "down",
    tiltDeg: -10,
  },
] as const;

export const HERO_SLIDE_DEMO_PHOTOS = {
  /** Slide 3 — "EVERY FRIDAY DEPARTURE" (3 white-framed photos) */
  fridayGroup: [
    {
      src: "/images/yatra/slide-2-coach.jpg",
      alt: "Ajinkya Tours Friday morning luxury AC bus departure from Mumbai",
      objectPosition: "50% 70%",
    },
    {
      src: "/images/yatra/slide-5-theur.jpg",
      alt: "Pilgrims gathered for Ashtavinayak darshan at heritage temple",
      objectPosition: "50% 45%",
    },
    {
      src: "/images/yatra/slide-1-morgaon.jpg",
      alt: "Shri Mayureshwar temple courtyard at Morgaon",
      objectPosition: "50% 45%",
    },
  ],

  /** Slide 4 — "ALL BUSES" (5 slightly tilted white-framed fleet photos) */
  fleetBuses: [
    {
      src: "/images/yatra/slide-2-coach.jpg",
      alt: "Ajinkya Tours 2x2 AC Luxury Bus on highway",
      objectPosition: "50% 72%",
      tiltDeg: -2.2,
    },
    {
      src: "/images/fleet/bus-3.jpg",
      alt: "Ajinkya Tours white and copper luxury touring coach",
      objectPosition: "52% 48%",
      tiltDeg: 1.8,
    },
    {
      src: "/images/fleet/bus-2.jpg",
      alt: "Ajinkya Tours executive silver AC highway coach",
      objectPosition: "48% 52%",
      tiltDeg: -1,
    },
    {
      src: "/images/fleet/bus-1.jpg",
      alt: "Ajinkya Tours panoramic high-deck luxury bus",
      objectPosition: "50% 52%",
      tiltDeg: 2,
    },
    {
      src: "/images/yatra/slide-7-family-car.jpg",
      alt: "Private family tour vehicle for custom departures",
      objectPosition: "50% 58%",
      tiltDeg: -1.6,
    },
  ],

  /** Slide 5 — "CUSTOMIZED TOUR" (3 slightly tilted white-framed photos) */
  customizedTour: [
    {
      src: "/images/yatra/slide-3-siddhatek.jpg",
      alt: "Customized family Ashtavinayak yatra at Siddhatek",
      objectPosition: "50% 45%",
      tiltDeg: -1.6,
    },
    {
      src: "/images/yatra/slide-4-lenyadri.jpg",
      alt: "Group pilgrimage tour at Lenyadri mountain caves",
      objectPosition: "50% 45%",
      tiltDeg: 1.2,
    },
    {
      src: "/images/yatra/slide-6-pali.jpg",
      alt: "Custom corporate and family tour at Pali valley",
      objectPosition: "50% 50%",
      tiltDeg: -1.4,
    },
  ],

  /** Slide 6 — "HOTELS" (4 slightly tilted white-framed hotel room photos) */
  hotels: [
    {
      src: "/images/hero-slides/hotels/hotel-1.jpg",
      alt: "Clean AC executive double room for Pune 2-night stay",
      objectPosition: "50% 55%",
      tiltDeg: -2,
    },
    {
      src: "/images/hero-slides/hotels/hotel-2.jpg",
      alt: "Comfortable family hotel room for yatra stay",
      objectPosition: "50% 55%",
      tiltDeg: 2,
    },
    {
      src: "/images/hero-slides/hotels/hotel-3.jpg",
      alt: "Well-maintained twin and double hotel accommodation",
      objectPosition: "50% 55%",
      tiltDeg: -1.2,
    },
    {
      src: "/images/hero-slides/hotels/hotel-4.jpg",
      alt: "Hygienic Pune & Ozar hotel stay included in package",
      objectPosition: "50% 55%",
      tiltDeg: 1.8,
    },
  ],
} as const;
