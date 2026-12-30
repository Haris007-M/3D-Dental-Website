/** Every clinic-specific fact on the site lives here. */
export const clinic = {
  name: "Dr Dent Clinic",
  phoneDisplay: "+92 311 5311188",
  phoneHref: "tel:+923115311188",
  /** Digits only, with country code. The booking form opens a chat with this number. */
  whatsapp: "923115311188",
  address: "No. 212, Street 54, F-10/4, F-10 Markaz, Islamabad, Pakistan",
  mapHref:
    "https://www.google.com/maps/search/?api=1&query=Dr+Dent+Clinic+Street+54+F-10%2F4+Islamabad",
  hours: "Open 24 hours, every day",
} as const;

export const nav = [
  { label: "Treatments", href: "#treatments" },
  { label: "Whitening", href: "#whitening" },
  { label: "First visit", href: "#visit" },
  { label: "Questions", href: "#questions" },
] as const;

export const treatments = [
  {
    id: "checkup",
    name: "Check-up and cleaning",
    image: "/images/treatment-checkup-v2.webp",
    width: 1200,
    height: 1000,
    alt: "3D render of a molar beside a gold dental mirror",
    line: "Small problems stay small when someone looks.",
    body: "We check teeth, gums and bite, then clear away the hardened tartar a brush can’t reach.",
  },
  {
    id: "rootcanal",
    name: "Root canal",
    image: "/images/treatment-rootcanal.webp",
    width: 1000,
    height: 1000,
    alt: "3D cutaway of a molar with its root canals filled",
    line: "Keep the tooth, lose the infection.",
    body: "The inflamed nerve is removed under local anaesthetic, then the canals are cleaned, filled and sealed.",
  },
  {
    id: "implants",
    name: "Implants",
    image: "/images/treatment-implant.webp",
    width: 1000,
    height: 1000,
    alt: "3D render of a crown above a gold abutment and titanium implant",
    line: "A new root, then a new tooth.",
    body: "A titanium post bonds with the jawbone over a few months. A ceramic crown then goes on top.",
  },
  {
    id: "braces",
    name: "Braces",
    image: "/images/treatment-braces-v2.webp",
    width: 1200,
    height: 1000,
    alt: "3D render of upper teeth with metal brackets on a gold wire",
    line: "Steady pressure, straight lines.",
    body: "Brackets and a wire guide each tooth into place. They suit crowding, gaps and most bite problems.",
  },
  {
    id: "aligners",
    name: "Clear aligners",
    image: "/images/treatment-aligners.webp",
    width: 1200,
    height: 1000,
    alt: "3D render of a transparent aligner lifting off a lower arch",
    line: "Straighten up without the metal.",
    body: "A series of thin trays you take out to eat and brush. They work best on mild to moderate crowding.",
  },
  {
    id: "veneers",
    name: "Veneers",
    image: "/images/treatment-veneers.webp",
    width: 1000,
    height: 1000,
    alt: "3D render of a thin veneer in front of a front tooth",
    line: "A thin new face for a tired tooth.",
    body: "A ceramic layer bonded to the front of the tooth covers chips, gaps and stains that whitening can’t lift.",
  },
] as const;

export const visitSteps = [
  { title: "Talk", body: "Tell us what hurts, what bothers you, and what you’re nervous about." },
  { title: "Look", body: "We examine and scan your teeth, and you see the same picture we do." },
  { title: "Plan", body: "You get your options with the cost of each one written down. Take it home if you like." },
  { title: "Treat", body: "We start when you say so. Raise a hand at any point and we stop." },
] as const;

export const questions = [
  {
    q: "Will it hurt?",
    a: "Most treatment is done under local anaesthetic, so you feel pressure rather than pain. If you’re anxious, say so when you book and we’ll plan a slower first visit.",
  },
  {
    q: "How often should I come in?",
    a: "Every six months suits most people. If you have gum disease, braces or implants, we may ask to see you more often.",
  },
  {
    q: "Is whitening safe for my enamel?",
    a: "Whitening supervised by a dentist doesn’t strip enamel. Some people notice sensitivity for a day or two, and it usually settles on its own.",
  },
  {
    q: "When should children start?",
    a: "Around their first birthday, or when the first tooth appears. Early visits are short and mostly about getting used to the chair.",
  },
  {
    q: "What counts as an emergency?",
    a: "A knocked-out tooth, swelling in the face, or bleeding that won’t stop. We’re open 24 hours, so call us straight away. If swelling makes it hard to breathe or swallow, go to a hospital.",
  },
] as const;
