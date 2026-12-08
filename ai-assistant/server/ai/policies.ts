// Store-policy knowledge base for the FAQ concierge.
//
// GROUNDING RULE: the concierge may only state facts returned by the getStorePolicy tool,
// and the tool only returns entries where `confirmed: true`. Anything unconfirmed makes the
// assistant hand the customer to staff instead of guessing.
//
// Before launch, the business must review every entry, fill in the TODO ones, and flip
// `confirmed` to true. Delivery fees here must match the checkout page (pages/checkout.vue)
// until both read from the live database in Phase 2.

export const policyTopics = [
  'delivery_areas_and_fees',
  'same_day_and_cutoffs',
  'fresh_flowers_delivery',
  'islandwide_delivery',
  'showroom_pickup',
  'showroom_locations_and_hours',
  'card_formats',
  'card_studio_personalisation',
  'gift_add_ons',
  'payment_methods',
  'refunds_and_cancellations',
  'gift_wrapping_and_wax_seals',
  'corporate_and_bulk_orders',
  'privacy_of_photos',
  'contact',
] as const

export type PolicyTopic = typeof policyTopics[number]

// What each topic covers, shown to the model so it picks the right one.
export const topicGuide = policyTopics.map(topic => `${topic}: ${({
  delivery_areas_and_fees: 'delivery prices by area, when delivery is needed',
  same_day_and_cutoffs: 'same-day delivery, order cut-off times',
  fresh_flowers_delivery: 'where fresh flowers can be delivered',
  islandwide_delivery: 'delivery outside Colombo, courier, Kandy, Jaffna, Galle',
  showroom_pickup: 'collecting an order from the showroom',
  showroom_locations_and_hours: 'showroom addresses, opening hours',
  card_formats: 'printed vs digital cards, digital card price',
  card_studio_personalisation: 'editing cards, text length limits, fonts, photos, stickers, AI writer',
  gift_add_ons: 'adding chocolates, cake or flowers to a card',
  payment_methods: 'how to pay, cash on delivery, cards',
  refunds_and_cancellations: 'refunds, returns, cancelling orders',
  gift_wrapping_and_wax_seals: 'wrapping, envelopes, wax seals',
  corporate_and_bulk_orders: 'company orders, bulk quantities, logo printing, hampers in bulk',
  privacy_of_photos: 'what happens to uploaded photos',
  contact: 'how to reach the team, about Uthum Pathum',
} as Record<PolicyTopic, string>)[topic]}`).join('\n')

export interface PolicyEntry {
  title: string
  confirmed: boolean
  facts: string[]
  handoff?: boolean // always show staff contact buttons with this topic
}

export const policies: Record<PolicyTopic, PolicyEntry> = {
  delivery_areas_and_fees: {
    title: 'Delivery areas and fees',
    confirmed: true,
    facts: [
      'Delivery to Colombo costs Rs. 450.',
      'Delivery to Greater Colombo costs Rs. 650.',
      'Delivery to other supported areas costs Rs. 900.',
      'The delivery area and a preferred delivery date are chosen at checkout.',
      'Digital-only cards with no gifts need no delivery and have no delivery fee.',
    ],
  },
  same_day_and_cutoffs: {
    title: 'Same-day delivery and order cut-off times',
    confirmed: false, // TODO: business to confirm same-day Colombo rules and daily cut-off time.
    facts: [],
  },
  fresh_flowers_delivery: {
    title: 'Fresh flower delivery',
    confirmed: false, // TODO: confirm "fresh flowers are delivered within Colombo / Greater Colombo only".
    facts: [],
  },
  islandwide_delivery: {
    title: 'Islandwide delivery',
    confirmed: false, // TODO: confirm once Koombiyo courier delivery is live (Phase 3).
    facts: [],
  },
  showroom_pickup: {
    title: 'Showroom pickup',
    confirmed: true,
    facts: [
      'Orders can be collected from the showroom in Jawatha, Colombo 5 instead of delivered.',
      'Showroom pickup has no delivery fee.',
      'A preferred pickup date is chosen at checkout.',
    ],
  },
  showroom_locations_and_hours: {
    title: 'Showroom locations and opening hours',
    confirmed: false, // TODO: confirm addresses (Colombo 5, Liberty Plaza Colombo 3, Kirulapana) and opening hours.
    facts: [],
  },
  card_formats: {
    title: 'Card formats',
    confirmed: true,
    facts: [
      'Printed + digital: a printed card plus a shareable PNG image.',
      'Digital only: the card is ready to download and share after checkout, and costs Rs. 390.',
      'The printed price depends on the card design and is shown on each card page.',
    ],
  },
  card_studio_personalisation: {
    title: 'Card Studio personalisation',
    confirmed: true,
    facts: [
      'In Card Studio you can edit the cover text (up to 70 characters), cover caption (up to 75 characters) and inside message (up to 380 characters).',
      'You can choose a font, a design layout, a colour theme and stickers.',
      'You can add your own JPG, PNG or WebP photo up to 15 MB, and AI Smart Crop can frame it around faces.',
      'Card Studio has an AI message writer that suggests inside messages and captions.',
    ],
  },
  gift_add_ons: {
    title: 'Gift add-ons',
    confirmed: true,
    facts: [
      'Gifts such as chocolates, cake and flowers can be added to a card in Card Studio, or bought on their own from the Gifts page.',
      'Orders that include gifts need delivery or showroom pickup, even when the card is digital.',
      'Current gift prices are shown on the Gifts page.',
    ],
  },
  payment_methods: {
    title: 'Payment methods',
    confirmed: false, // TODO: online checkout is a demo today; confirm accepted payment methods (cards, COD limits, etc.).
    facts: [],
  },
  refunds_and_cancellations: {
    title: 'Refunds and cancellations',
    confirmed: false, // TODO: business to provide the refund and cancellation policy.
    facts: [],
  },
  gift_wrapping_and_wax_seals: {
    title: 'Gift wrapping and wax seals',
    confirmed: false, // TODO: confirm wax-seal envelope options and gift wrapping.
    facts: [],
  },
  corporate_and_bulk_orders: {
    title: 'Corporate and bulk orders',
    confirmed: true,
    handoff: true,
    facts: [
      'Corporate and bulk orders (for example logo-printed cards or many hampers) are handled by the Uthum Pathum team directly.',
      'Contact the team with your company name, quantity, budget and delivery date for a quote.',
    ],
  },
  privacy_of_photos: {
    title: 'Privacy of uploaded photos',
    confirmed: true,
    facts: [
      'Photos added in Card Studio are processed in your browser. Smart Crop face detection also runs in your browser.',
    ],
  },
  contact: {
    title: 'Contacting Uthum Pathum',
    confirmed: true,
    facts: [
      'You can email the team at info@uthumpathum.com.',
      'Uthum Pathum has been making greeting cards in Sri Lanka since 1982.',
    ],
  },
}

export function lookupPolicies(topics: PolicyTopic[]) {
  return topics.map(topic => {
    const entry = policies[topic]
    return entry.confirmed
      ? { topic, title: entry.title, status: 'confirmed' as const, facts: entry.facts, handoff: Boolean(entry.handoff) }
      : { topic, title: entry.title, status: 'not_published' as const, facts: [] as string[], handoff: true }
  })
}
