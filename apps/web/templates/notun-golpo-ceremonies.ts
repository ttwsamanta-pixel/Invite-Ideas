// Shared by the Notun Golpo invitation and its editor: each known ceremony has its own picture,
// an English name and a short line in both languages. Unknown events take the spare pictures in turn.

export const NG_ART = '/images/notun-golpo/'

export const CEREMONIES = [
  { art: 'ashirbad', name: 'আশীর্বাদ', test: /আশীর্বাদ|আশির্বাদ|ashirbad|ashirwad|ashirvad|blessing/i, en: 'Ashirbad', bn: 'বড়দের হাতে ধান-দূর্বা, মাথায় স্নেহের ছোঁয়া', line: 'Paddy and durba from the elders, and a blessing on our heads' },
  { art: 'mehendi', name: 'মেহেন্দি', test: /মেহেন্দি|মেহেদি|mehendi|mehndi|henna/i, en: 'Mehendi', bn: 'হাতে মেহেন্দির নকশা, মনে নতুন স্বপ্ন', line: 'Henna on our hands and new dreams in our hearts' },
  { art: 'haldi', name: 'গায়ে হলুদ', test: /হলুদ|haldi|holud/i, en: 'Gaye Holud', bn: 'হলুদের ছোঁয়ায় রাঙা হবে দুটো মুখ', line: 'A little turmeric and a lot of laughter' },
  { art: 'bibaho', name: 'শুভ বিবাহ', test: /বিবাহ|বিয়ে|wedding|bibaho|biye|marriage/i, en: 'Shubho Bibaho', bn: 'শুভদৃষ্টি, মালাবদল আর সিঁদুরদান', line: 'Shubho drishti, mala badal and sindoor daan' },
  { art: 'boubhat', name: 'বৌভাত', test: /বৌভাত|বউভাত|bou ?bhat|boubhat/i, en: 'Bou Bhat', bn: 'নতুন বৌয়ের হাতে প্রথম ভাত, সবাই মিলে ভোজ', line: 'The new bride serves her first meal, and we all feast' },
  { art: 'reception', name: 'রিসেপশন', test: /রিসেপশন|প্রীতিভোজ|reception/i, en: 'Reception', bn: 'সেজেগুজে চলে আসুন, জমিয়ে আড্ডা হবে', line: 'Dress up and come along, the evening is ours' },
]

const SPARE_ART = ['arch', 'candle', 'heart-hands']

// Bou Bhat and Reception are checked before the wedding, because "wedding reception" also says "wedding".
const MATCH_ORDER = ['boubhat', 'reception', 'ashirbad', 'mehendi', 'haldi', 'bibaho']

export function ceremonyOf(title: string, index: number) {
  for (const art of MATCH_ORDER) {
    const item = CEREMONIES.find(entry => entry.art === art)!
    if (item.test.test(title)) return item
  }
  return { art: SPARE_ART[index % SPARE_ART.length], name: title, test: /$^/, en: '', bn: 'আপনার উপস্থিতিই আমাদের আনন্দ', line: 'Your company is all we wish for' }
}

/** Picture sizes, so images reserve their space before they load. */
export const ART_SIZES: Record<string, [number, number]> = { ashirbad: [337, 508], haldi: [337, 508], bibaho: [337, 508], reception: [337, 508], candle: [395, 433], arch: [370, 462], cycle: [358, 358], frame: [370, 456] }
export const artSize = (name: string) => ART_SIZES[name] || [370, 463]

/** "A & B" / "A ও B" -> ["A", "B"]. */
export function splitNames(names: string) {
  const [first = '', ...rest] = names.split(/\s+(?:&|and|ও|এবং)\s+/iu)
  return [first.trim(), rest.join(' & ').trim()]
}

/** Which languages the invitation shows: Bangla, English, or both with a switch. */
export type Languages = 'both' | 'bn' | 'en'
export const languagesOf = (value?: string): Languages => value === 'bn' || value === 'en' ? value : 'both'
