// Options for the AI card-message writer. Imported by both the UI and the server route,
// so the dropdowns and the server-side validation can never drift apart.

export const occasions = [
  'Birthday', 'Anniversary', 'Love & Romance', 'Wedding', 'Engagement', 'New baby', 'Graduation',
  'New job', 'Retirement', 'Housewarming', 'Thank you', 'Get well soon', 'Thinking of you',
  'Sympathy', 'Congratulations', 'Sinhala & Tamil New Year (Avurudu)', 'Vesak', 'Poson',
  'Thai Pongal', 'Deepavali', 'Ramadan / Eid', 'Christmas', 'New Year', "Mother's Day",
  "Father's Day", "Teachers' Day", "Valentine's Day",
] as const

export const tones = ['warm', 'formal', 'humorous', 'poetic'] as const

// Sinhala and Tamil are marked as preview until native speakers sign off (Phase 3).
export const languages = [
  { id: 'en', label: 'English', prompt: 'English' },
  { id: 'si', label: 'සිංහල (preview)', prompt: 'Sinhala (Sinhala Unicode script)' },
  { id: 'ta', label: 'தமிழ் (preview)', prompt: 'Tamil (Tamil Unicode script)' },
] as const
export const languageIds = ['en', 'si', 'ta'] as const

export const targets = {
  message: { label: 'Inside message', maxChars: 380, guidance: '2 to 4 sentences, personal and heartfelt' },
  caption: { label: 'Cover caption', maxChars: 75, guidance: 'one short line, like a tagline' },
} as const
export const targetIds = ['message', 'caption'] as const

export const relationships = [
  'Mother', 'Father', 'Wife', 'Husband', 'Partner', 'Daughter', 'Son', 'Sister', 'Brother',
  'Grandmother', 'Grandfather', 'Friend', 'Best friend', 'Colleague', 'Boss', 'Teacher', 'Client',
] as const

// Maps the storefront's card occasion ids (data/catalog.js) to a sensible default.
export const occasionFromCatalog: Record<string, typeof occasions[number]> = {
  birthday: 'Birthday',
  love: 'Love & Romance',
  occasion: 'Congratulations',
  naughty: 'Birthday',
  thanks: 'Thank you',
  thinking: 'Thinking of you',
}
