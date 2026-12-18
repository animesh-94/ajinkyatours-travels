/**
 * Central media configuration for the 6-slide homepage hero carousel.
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

export const HERO_SLIDE_PHOTOS = {
  /** Slide 3 — "EVERY FRIDAY DEPARTURE" (extracted from 1.png) */
  fridayGroup: [
    {
      src: "/images/hero-slides/friday/01.jpg",
      alt: "Ajinkya Tours Friday batch pilgrims at Shri Mahaganpati Ranjangaon",
      objectPosition: "50% 50%",
      tiltDeg: -1.4,
    },
    {
      src: "/images/hero-slides/friday/02.jpg",
      alt: "Ajinkya Tours Ashtavinayak group wearing yellow caps at temple courtyard",
      objectPosition: "50% 45%",
      tiltDeg: 1.1,
    },
    {
      src: "/images/hero-slides/friday/03.jpg",
      alt: "Ajinkya Tours ladies pilgrim group at carved heritage temple",
      objectPosition: "50% 45%",
      tiltDeg: -1.1,
    },
    {
      src: "/images/hero-slides/friday/04.jpg",
      alt: "Friday departure batch in front of Ashtavinayak temple shikhar",
      objectPosition: "50% 58%",
      tiltDeg: 1.4,
    },
  ],

  /** Slide 4 — "ALL BUSES" (extracted from 2.png) */
  fleetBuses: [
    {
      src: "/images/hero-slides/buses/01.jpg",
      alt: "Ajinkya Tours 2x2 AC Luxury Tourist Bus front view",
      objectPosition: "50% 50%",
      tiltDeg: -1.8,
    },
    {
      src: "/images/hero-slides/buses/02.jpg",
      alt: "Illuminated 2x2 push-back AC coach interior cabin",
      objectPosition: "50% 50%",
      tiltDeg: 1.5,
    },
    {
      src: "/images/hero-slides/buses/03.jpg",
      alt: "Clean cushioned push-back seats inside Ajinkya AC Luxury Bus",
      objectPosition: "50% 50%",
      tiltDeg: -1.4,
    },
    {
      src: "/images/hero-slides/buses/04.jpg",
      alt: "Ajinkya Tours white luxury tourist coach ready for departure",
      objectPosition: "50% 50%",
      tiltDeg: 1.8,
    },
  ],

  /** Slide 5 — "CUSTOMIZED TOUR" (extracted from 3.png) */
  customizedTour: [
    {
      src: "/images/hero-slides/custom/01.jpg",
      alt: "Customized Ashtavinayak family group outside heritage temple",
      objectPosition: "50% 45%",
      tiltDeg: -1.5,
    },
    {
      src: "/images/hero-slides/custom/02.jpg",
      alt: "Happy customized yatra pilgrims inside temple hall",
      objectPosition: "50% 42%",
      tiltDeg: 1.2,
    },
    {
      src: "/images/hero-slides/custom/03.jpg",
      alt: "Customized group tour pilgrims at evening hotel halt",
      objectPosition: "50% 48%",
      tiltDeg: -1.4,
    },
  ],

  /** Slide 6 — "HOTELS" (extracted from 4.png) */
  hotels: [
    {
      src: "/images/hero-slides/hotels/01.jpg",
      alt: "Clean AC double bedroom included in Ajinkya Tours stay",
      objectPosition: "50% 50%",
      tiltDeg: -1.8,
    },
    {
      src: "/images/hero-slides/hotels/02.jpg",
      alt: "Executive twin-sharing hotel suite for Pune 2-night stay",
      objectPosition: "50% 50%",
      tiltDeg: 1.6,
    },
    {
      src: "/images/hero-slides/hotels/03.jpg",
      alt: "Comfortable warm-lit hotel room for pilgrimage groups",
      objectPosition: "50% 50%",
      tiltDeg: -1.2,
    },
    {
      src: "/images/hero-slides/hotels/04.jpg",
      alt: "Modern air-conditioned room with TV and clean linen",
      objectPosition: "50% 50%",
      tiltDeg: 1.6,
    },
  ],
} as const;
