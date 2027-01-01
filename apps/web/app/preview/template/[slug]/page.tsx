import Link from 'next/link'
import { notFound } from 'next/navigation'
import { InvitationView } from '../../../../components/invitation'
import { demoCatalog, serverApi, type Template } from '../../../../lib/data'
export const metadata = { title: 'Template Preview', robots: { index: false, follow: true } }

const sampleStories: Record<string, string> = {
  'lifafa-e-ishq': 'Our first conversation turned into years of letters. We wanted the invitation to feel like one more letter, this time to everyone we love.',
  'royal-palace-gates': 'We chose a courtyard wedding so both families could spend an evening together under the Jaipur sky.',
  'phoolon-ki-baraat': 'The first thing we agreed on was flowers everywhere. The second was that everyone should dance.',
  'sheesh-mahal': 'Some of our favourite evenings end with our friends still at the table. We hope our wedding night feels just like that.',
  'notun-golpo': 'কলেজ স্ট্রিটের এক পুরনো বইয়ের দোকানে একই কবিতার বই খুঁজতে গিয়ে আমাদের প্রথম দেখা। সেই বই থেকেই শুরু হলো আমাদের নতুন গল্প।',
  'shiuli-bagan': 'Tiyasha missed her train at Bolpur, and Arnab had a spare umbrella and a flask of tea. They have been late for everything together ever since.',
  'ganga-sandhya': 'We had our first long conversation on the ferry to Howrah and stayed on for three more crossings. We wanted to be married beside the same river.',
  'lal-jharokha': 'We met at a Durga Puja pandal in south Kolkata, both pretending we were not lost. Five Pujos later, we are finally inviting everyone to the biggest celebration of our lives.',
  'gantchhora': 'বইমেলার এক বৃষ্টিভেজা সন্ধ্যায় একই বইয়ের শেষ কপিটার দিকে দুজনেই হাত বাড়িয়েছিলাম। বইটা ভাগ করে নিলাম, তারপর এক কাপ চা, আর এখন ভাগ করে নিতে চলেছি বাকি জীবনটাও।',
  'pichwai-lotus': 'We met at a friend’s wedding in Udaipur and spent the whole evening talking by the lake. Three years later we are going back to the same water, the same lotus ponds, and this time we are bringing everyone we love.',
  'rajwadi-parchment': 'We are bringing our families together in Udaipur, where our grandparents first met.',
  'phulkari-courtyard': 'Our families first met over chai in Chandigarh. We are returning to the city to celebrate together after our Anand Karaj.',
  'jasmine-zari': 'Chennai is where we met, where our families first shared a meal, and where we will begin our married life.',
  'moonlit-jali': 'We spent our first evening together walking through Hyderabad. We wanted our wedding weekend to feel as warm and unhurried as that evening.',
  'white-rose-vows': 'We are getting married in Kochi with our closest family and friends.',
  'marigold-raas': 'Our first Garba together ended with sore feet and plans for next year. This time we get to invite everyone to dance with us.',
  'paithani-morning': 'Our weekends in Pune usually begin with breakfast together. For once we are inviting everyone to join us early.',
  'alpana-silk': 'কলকাতাতেই আমাদের প্রথম দেখা। এই শহরেই পরিবার ও বন্ধুদের সঙ্গে নতুন পথচলার আনন্দ ভাগ করে নিতে চাই।',
  'salt-and-sunset': 'On our first trip to Goa, we stayed on the beach until the sun went down. We are going back with our favourite people this time.',
  'amber-jharokha': 'We are bringing our families to Jaipur for music in the courtyard and a wedding under the evening sky.',
  'olive-wax-seal': 'After years of sending each other handwritten notes, we wanted our wedding invitation to feel like a letter from us.',
}

export default async function Demo({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { slug } = await params
  const query = await searchParams
  const available = await serverApi<Template[]>('/templates') || demoCatalog
  const template = available.find(item => item.slug === slug)
  if (!template) notFound()
  const { config } = template.versions[0]
  const language = config.language || (template.categoryId === 'bengali-wedding' ? 'bn' : 'en')
  // A dropdown field can be previewed with ?<key>=<value>, for example ?ceremony=bibaho.
  const chosen = config.fields?.flatMap(field => {
    const value = query[field.key]
    const option = typeof value === 'string' ? field.options?.find(item => item.value === value) : undefined
    return option ? [{ key: field.key, option }] : []
  }) || []
  const schedule = chosen.find(item => item.option.events)?.option.events || config.events || [language === 'bn' ? 'বিবাহ অনুষ্ঠান' : 'Celebration']
  const place = config.place || 'Kolkata'
  const events = schedule.map((name, i) => ({
    name,
    startsAt: new Date(Date.UTC(2027, 11, 12, 12 + (i % 2) * 2, 30) + Math.floor(i / 2) * 86_400_000).toISOString(),
    venue: place,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place),
    description: '',
  }))
  return <>
    <div className="preview-banner"><Link className="button outline small" href={'/design/' + slug}>Back to design</Link><strong>Sample invitation</strong><Link className="button small" href={'/editor/' + slug}>Use Template</Link></div>
    <InvitationView sample invitation={{
      id: '', templateId: template.slug, templateVersionNumber: template.versions[0].number, title: template.name, names: config.names, language, timezone: 'Asia/Kolkata',
      story: sampleStories[slug === 'alpona-silk' ? 'alpana-silk' : slug === 'salt-sunset' ? 'salt-and-sunset' : slug] || '',
      family: (config.layout || config.componentKey) ? (language === 'bn' ? 'দুই পরিবারের পক্ষ থেকে আপনাদের সাদর আমন্ত্রণ।' : 'With love from both our families, we hope you can celebrate with us.') : '',
      details: Object.fromEntries(config.fields?.map(field => [field.key, chosen.find(item => item.key === field.key)?.option.value || field.example || '']) || []),
      rsvpEnabled: Boolean(config.layout || config.componentKey), finalEventAt: events.at(-1)!.startsAt, events,
      gallery: (config.layout || config.componentKey) && config.sections.includes('gallery') ? ['bands', 'jasmine', 'table'].map(id => ({ id, url: '/images/wedding/sample-' + id + '.webp' })) : [], order: null, config,
    }} />
  </>
}
