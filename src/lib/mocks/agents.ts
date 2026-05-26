import { read, write } from './db'

export interface Agent {
  id: string
  name: string
  language: string
  language_label: string
  flag: string
  tone: 'Empathetic' | 'Professional' | 'Friendly' | 'Assertive' | 'Warm' | 'Calm'
  voice_gender: 'female' | 'male'
  color: string  // tailwind gradient classes
  script: string
  successRate: number  // %
  callsHandled: number
  avgDuration: number  // seconds
  active: boolean
}

const DEFAULT_SCRIPT = `Namaste {{name}} ji, main {{agent_name}} bol rahi hoon {{bank_name}} se.

Apka loan account {{account_number}} ke baare mein baat karni thi.
Apki current outstanding amount {{outstanding}} hai aur aap {{dpd}} din late ho gaye hain.

Kya aap aaj ya kal tak payment kar sakte hain? Hum aapko Razorpay link bhi bhej sakte hain WhatsApp par.

Agar aapko koi hardship hai, hum payment plan bhi setup kar sakte hain.

Dhanyavaad aapke samay ke liye.`

const SEED: Agent[] = [
  { id: 'agent_priya',  name: 'Priya',  language: 'hi-IN', language_label: 'Hindi',     flag: '🇮🇳', tone: 'Empathetic',  voice_gender: 'female', color: 'from-rose-400 to-rose-600',       script: DEFAULT_SCRIPT, successRate: 68, callsHandled: 4823, avgDuration: 187, active: true },
  { id: 'agent_anjali', name: 'Anjali', language: 'ta-IN', language_label: 'Tamil',     flag: '🇮🇳', tone: 'Friendly',    voice_gender: 'female', color: 'from-amber-400 to-amber-600',     script: DEFAULT_SCRIPT, successRate: 71, callsHandled: 2104, avgDuration: 203, active: true },
  { id: 'agent_kavya',  name: 'Kavya',  language: 'te-IN', language_label: 'Telugu',    flag: '🇮🇳', tone: 'Professional', voice_gender: 'female', color: 'from-emerald-400 to-emerald-600', script: DEFAULT_SCRIPT, successRate: 65, callsHandled: 1820, avgDuration: 195, active: true },
  { id: 'agent_rhea',   name: 'Rhea',   language: 'en-IN', language_label: 'English',   flag: '🇬🇧', tone: 'Assertive',   voice_gender: 'female', color: 'from-brand-400 to-brand-600',     script: DEFAULT_SCRIPT, successRate: 63, callsHandled: 1456, avgDuration: 168, active: true },
  { id: 'agent_meera',  name: 'Meera',  language: 'mr-IN', language_label: 'Marathi',   flag: '🇮🇳', tone: 'Warm',        voice_gender: 'female', color: 'from-purple-400 to-purple-600',   script: DEFAULT_SCRIPT, successRate: 69, callsHandled: 987, avgDuration: 210, active: true },
  { id: 'agent_aditi',  name: 'Aditi',  language: 'bn-IN', language_label: 'Bengali',   flag: '🇮🇳', tone: 'Calm',        voice_gender: 'female', color: 'from-cyan-400 to-cyan-600',       script: DEFAULT_SCRIPT, successRate: 67, callsHandled: 856, avgDuration: 198, active: true },
  { id: 'agent_arjun',  name: 'Arjun',  language: 'hi-IN', language_label: 'Hindi',     flag: '🇮🇳', tone: 'Professional', voice_gender: 'male',   color: 'from-slate-400 to-slate-700',     script: DEFAULT_SCRIPT, successRate: 64, callsHandled: 743, avgDuration: 175, active: false },
  { id: 'agent_neha',   name: 'Neha',   language: 'gu-IN', language_label: 'Gujarati',  flag: '🇮🇳', tone: 'Friendly',    voice_gender: 'female', color: 'from-pink-400 to-pink-600',       script: DEFAULT_SCRIPT, successRate: 70, callsHandled: 612, avgDuration: 192, active: true },
]

const NAME = 'agents'

export const agentsApi = {
  list(orgId: string): Agent[] {
    return read<Agent[]>(orgId, NAME, SEED)
  },
  get(orgId: string, id: string): Agent | undefined {
    return read<Agent[]>(orgId, NAME, SEED).find(a => a.id === id)
  },
  update(orgId: string, id: string, patch: Partial<Agent>): Agent | undefined {
    const list = read<Agent[]>(orgId, NAME, SEED)
    const idx = list.findIndex(a => a.id === id)
    if (idx === -1) return undefined
    list[idx] = { ...list[idx], ...patch }
    write(orgId, NAME, list)
    return list[idx]
  },
}

export const SAMPLE_TRANSCRIPT_LINES: { speaker: 'agent' | 'customer'; text: Record<string, string> }[] = [
  { speaker: 'agent', text: {
    'hi-IN': 'Namaste, main {{agent}} bol rahi hoon {{bank}} se. Kya aap {{name}} ji bol rahe hain?',
    'en-IN': 'Hello, this is {{agent}} from {{bank}}. May I speak with {{name}}?',
    'ta-IN': 'Vanakkam, naan {{agent}} {{bank}} la irundhu pesuren. {{name}} oda pesalama?',
    'te-IN': 'Namaskaram, nenu {{agent}} {{bank}} nundi matladuthunna. {{name}} tho matladochcha?',
    'mr-IN': 'Namaskar, mi {{agent}} {{bank}} madhun bolat ahe. Kay tumhi {{name}} bolat ahat?',
    'bn-IN': 'Namaskar, ami {{agent}} {{bank}} theke bolchi. Apni ki {{name}}?',
    'gu-IN': 'Namaste, hu {{agent}} {{bank}} thi bolu chu. Tame {{name}} cho?',
  } },
  { speaker: 'customer', text: {
    'hi-IN': 'Haan ji, main bol raha hoon.',
    'en-IN': 'Yes, speaking.',
    'ta-IN': 'Aama, naan than pesuren.',
    'te-IN': 'Avunu, nene matladuthunna.',
    'mr-IN': 'Haa, mich bolat ahe.',
    'bn-IN': 'Hae, ami bolchi.',
    'gu-IN': 'Ha, hu j bolu chu.',
  } },
  { speaker: 'agent', text: {
    'hi-IN': 'Aapka loan account {{account}} ke baare mein baat karni thi. Outstanding amount {{amount}} hai, aur {{dpd}} din ho gaye hain payment ko.',
    'en-IN': "I'm calling about your loan account {{account}}. Your outstanding is {{amount}} and you're {{dpd}} days past due.",
    'ta-IN': "Unga loan account {{account}} patti pesa vandhen. Outstanding amount {{amount}}, {{dpd}} naal late aagi irukku.",
    'te-IN': "Mee loan account {{account}} gurinchi matladaniki call chesa. Outstanding {{amount}}, {{dpd}} rojulu late ayindi.",
    'mr-IN': "Tumchya loan account {{account}} baddal bolaycha hota. Outstanding {{amount}} ahe, {{dpd}} divas late zhala.",
    'bn-IN': "Apnar loan account {{account}} niye kotha bolte chai. Outstanding {{amount}}, {{dpd}} din late hoye geche.",
    'gu-IN': "Tamara loan account {{account}} vishe vat karvi che. Outstanding {{amount}} che, {{dpd}} divas late thai gayu.",
  } },
  { speaker: 'customer', text: {
    'hi-IN': 'Haan, mujhe pata hai. Thoda problem chal raha hai. Kab tak time mil sakta hai?',
    'en-IN': "Yes, I'm aware. I've been facing some issues. Can I get an extension?",
    'ta-IN': "Aama, enaku theriyum. Konjam problem aagi irukku. Yepo varai time kidaikum?",
    'te-IN': "Avunu, naaku telusu. Konchem problem undi. Inka entha time istaru?",
    'mr-IN': "Haa, mala mahit ahe. Thoda problem chalu ahe. Kiti veles time milel?",
    'bn-IN': "Hae, ami janchi. Ektu problem cholche. Aro koto somoy paabo?",
    'gu-IN': "Ha, mane khabar che. Thodi takleef chale che. Ketlo time apsho?",
  } },
  { speaker: 'agent', text: {
    'hi-IN': 'Bilkul samajh sakte hain. Hum aapko ek payment plan offer kar sakte hain. Kya aap aaj ek partial payment kar sakte hain?',
    'en-IN': 'I completely understand. We can set up a payment plan. Would you be able to make a partial payment today?',
    'ta-IN': 'Romba puriyutu. Naanga payment plan kuduka mudiyum. Indhaiku konjam partial pay panna mudiyumaa?',
    'te-IN': 'Naaku pooriga ardhamayyindi. Payment plan ivvachu. Eeroju konchem partial pay cheyyagalra?',
    'mr-IN': 'Mala purna samjat ahe. Amhi payment plan deu shakto. Aaj thodi partial payment karu shakta?',
    'bn-IN': 'Apnar somossya bujhte parchi. Payment plan korte pari. Aaj kichu partial payment korte parben?',
    'gu-IN': 'Saru lago che. Payment plan apvi shakai che. Aaje thodi partial payment kari shako?',
  } },
  { speaker: 'customer', text: {
    'hi-IN': 'Theek hai, kal tak kar deta hoon. WhatsApp pe link bhej do.',
    'en-IN': "Okay, I'll do it by tomorrow. Please send the link on WhatsApp.",
    'ta-IN': "Sari, naalaiku panniduren. WhatsApp la link anuppunga.",
    'te-IN': "Sari, repu chesta. WhatsApp ki link pampu.",
    'mr-IN': "Theek ahe, udyo karto. WhatsApp var link patha.",
    'bn-IN': "Theek ache, kalker modhe kore debo. WhatsApp e link pathiye din.",
    'gu-IN': "Bandhu che, kale kari deshu. WhatsApp par link mokli do.",
  } },
  { speaker: 'agent', text: {
    'hi-IN': 'Dhanyavaad! Link abhi bhej rahi hoon. Aapka commitment note kar liya hai.',
    'en-IN': "Thank you! I'm sending the link now. Your commitment has been recorded.",
    'ta-IN': "Nandri! Link ippo anuppuren. Unga commitment note pannitu.",
    'te-IN': "Dhanyavadalu! Link ippudu pamputhunna. Mee commitment note chesthunna.",
    'mr-IN': "Dhanyavaad! Link aata pathat ahe. Tumchi commitment note keli ahe.",
    'bn-IN': "Dhonnobad! Link ekhuni pathachi. Apnar commitment note kore neoa hoyeche.",
    'gu-IN': "Aabhaar! Link have moklu chu. Tamari commitment note kari lidhi che.",
  } },
]
