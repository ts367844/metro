import { MetroLine, Station, SupportedLanguage } from '@metrovoice/shared';

export function getStationName(station: Pick<Station, 'name_en' | 'name_mr' | 'name_hi'> | undefined, lang: SupportedLanguage): string {
  if (!station) return '';
  if (lang === 'mr') return station.name_mr || station.name_en;
  if (lang === 'hi') return station.name_hi || station.name_en;
  return station.name_en;
}

export function getLineName(line: Pick<MetroLine, 'name_en' | 'name_mr' | 'name_hi'> | undefined, lang: SupportedLanguage): string {
  if (!line) return '';
  if (lang === 'mr') return line.name_mr || line.name_en;
  if (lang === 'hi') return line.name_hi || line.name_en;
  return line.name_en;
}

export const UI_COPY: Record<
  SupportedLanguage,
  {
    title: string;
    subtitle: string;
    navVoice: string;
    navMap: string;
    navLastMile: string;
    navLive: string;
    navFood: string;
    navAdmin: string;
    login: string;
    logout: string;
    voiceBtn: string;
    listening: string;
    from: string;
    to: string;
    swap: string;
    findRoute: string;
    sos: string;
    offlineBadge: string;
    mapSchematic: string;
    mapGeo: string;
    addStationBtn: string;
    lastMileTitle: string;
    finalLandmark: string;
    coachTipTitle: string;
    parkingTitle: string;
    liveTimetable: string;
    reportCrowd: string;
    serviceAlerts: string;
    crowdEstimates: string;
    approachTraffic: string;
    foodTitle: string;
    foodSubtitle: string;
    placeOrder: string;
    adminTitle: string;
    adminSubtitle: string;
    loginTitle: string;
    loginSubtitle: string;
    signIn: string;
    signUp: string;
    magicLink: string;
    guestBtn: string;
  }
> = {
  en: {
    title: 'MetroVoice Pune',
    subtitle: 'Hands-free Pune Metro Assistant',
    navVoice: '🎙 Voice & Route',
    navMap: '🗺 Map & Stations',
    navLastMile: '🚕 Last-Mile & Coach',
    navLive: '📡 Live & Crowd',
    navFood: '🍽 Food Booking',
    navAdmin: '⚙ Admin',
    login: 'Login',
    logout: 'Log Out',
    voiceBtn: 'Speak Route or Query',
    listening: 'Listening...',
    from: 'Origin Station',
    to: 'Destination Station',
    swap: '⇅ Swap Stations',
    findRoute: 'Find Route & Fare',
    sos: 'Helpline 1800-270-5501',
    offlineBadge: 'Offline Cache Ready',
    mapSchematic: 'Schematic Network Map',
    mapGeo: 'Leaflet Geo Map (OSM)',
    addStationBtn: '+ Add Custom Station / Voice Alias',
    lastMileTitle: '🚕 Last-Mile Fare Estimator',
    finalLandmark: 'Final Landmark',
    coachTipTitle: '🚆 Peak-Hour Coach Position Tip',
    parkingTitle: '🅿️ Hub Parking & EV Charging Availability',
    liveTimetable: '⏱ Live Timetable',
    reportCrowd: '👥 Report Station Crowd',
    serviceAlerts: 'Service Alerts',
    crowdEstimates: 'Crowd Estimates',
    approachTraffic: 'Approach Road Traffic',
    foodTitle: 'Station Pickup (Terminals & District Court Only)',
    foodSubtitle: 'Available at District Court interchange and line start/end stations. Middle stations are excluded.',
    placeOrder: 'Place Zomato Pickup Order',
    adminTitle: 'Admin Operations Console',
    adminSubtitle: 'Role-based (admin / operator) transit, fare, alert & audit management',
    loginTitle: 'MetroVoice Login',
    loginSubtitle: 'Sync saved places & preferences',
    signIn: 'Sign In',
    signUp: 'Sign Up',
    magicLink: 'Magic Link',
    guestBtn: 'Continue as Guest (Merge later)',
  },
  mr: {
    title: 'मेट्रोव्हॉईस पुणे',
    subtitle: 'पुणे मेट्रोसाठी हँड्स-फ्री व्हॉईस सहाय्यक',
    navVoice: '🎙 व्हॉईस आणि मार्ग',
    navMap: '🗺 नकाशा आणि स्थानके',
    navLastMile: '🚕 लास्ट-माईल आणि डबा',
    navLive: '📡 थेट स्थिती आणि गर्दी',
    navFood: '🍽 फूड बुकिंग',
    navAdmin: '⚙ प्रशासन',
    login: 'लॉगिन',
    logout: 'लॉग आऊट',
    voiceBtn: 'बोलून मार्ग शोधा',
    listening: 'ऐकत आहे...',
    from: 'प्रारंभ स्थानक',
    to: 'गंतव्य स्थानक',
    swap: '⇅ स्थानके बदला',
    findRoute: 'मार्ग आणि भाडे पहा',
    sos: 'मदत क्रमांक १८००-२७०-५५०१',
    offlineBadge: 'ऑफलाइन डेटा तयार',
    mapSchematic: 'मेट्रो नेटवर्क नकाशा',
    mapGeo: 'जिओ नकाशा (OSM)',
    addStationBtn: '+ नवीन स्थानक / नाव जोडा',
    lastMileTitle: '🚕 लास्ट-माईल भाडे अंदाज',
    finalLandmark: 'अंतिम ठिकाण',
    coachTipTitle: '🚆 डब्याची योग्य स्थिती (पीक-अवर टीप)',
    parkingTitle: '🅿️ पार्किंग आणि ईव्ही चार्जिंग उपलब्धता',
    liveTimetable: '⏱ थेट वेळापत्रक',
    reportCrowd: '👥 स्थानकावरील गर्दी नोंदवा',
    serviceAlerts: 'सेवा सूचना',
    crowdEstimates: 'गर्दीचा अंदाज',
    approachTraffic: 'स्थानकाबाहेरील वाहतूक',
    foodTitle: 'स्टेशन पिकअप (फक्त जिल्हा न्यायालय आणि टर्मिनल)',
    foodSubtitle: 'फक्त जिल्हा न्यायालय आणि सुरुवातीच्या/शेवटच्या स्थानकांवर उपलब्ध. मधली स्थानके वगळली आहेत.',
    placeOrder: 'झोमॅटो पिकअप ऑर्डर करा',
    adminTitle: 'प्रशासन कन्सोल',
    adminSubtitle: 'मार्ग, भाडे, सूचना आणि ऑडिट व्यवस्थापन',
    loginTitle: 'मेट्रोव्हॉईस लॉगिन',
    loginSubtitle: 'जतन केलेली ठिकाणे आणि पसंती सिंक करा',
    signIn: 'साइन इन',
    signUp: 'साइन अप',
    magicLink: 'मॅजिक लिंक',
    guestBtn: 'अतिथी म्हणून सुरू ठेवा',
  },
  hi: {
    title: 'मेट्रोवॉइस पुणे',
    subtitle: 'पुणे मेट्रो के लिए हैंड्स-फ्री वॉयस असिस्टेंट',
    navVoice: '🎙 वॉयस और रूट',
    navMap: '🗺 मैप और स्टेशन',
    navLastMile: '🚕 लास्ट-माइल और कोच',
    navLive: '📡 लाइव और भीड़',
    navFood: '🍽 फूड बुकिंग',
    navAdmin: '⚙ एडमिन',
    login: 'लॉगिन',
    logout: 'लॉग आउट',
    voiceBtn: 'बोलकर रूट खोजें',
    listening: 'सुन रहा है...',
    from: 'प्रारंभिक स्टेशन',
    to: 'गंतव्य स्टेशन',
    swap: '⇅ स्टेशन बदलें',
    findRoute: 'रूट और किराया देखें',
    sos: 'हेल्पलाइन 1800-270-5501',
    offlineBadge: 'ऑफलाइन डेटा तैयार',
    mapSchematic: 'मेट्रो नेटवर्क मैप',
    mapGeo: 'जियो मैप (OSM)',
    addStationBtn: '+ नया स्टेशन / नाम जोड़ें',
    lastMileTitle: '🚕 लास्ट-माइल किराया अनुमान',
    finalLandmark: 'अंतिम स्थान',
    coachTipTitle: '🚆 पीक-आवर कोच पोजिशन टिप',
    parkingTitle: '🅿️ पार्किंग और ईवी चार्जिंग उपलब्धता',
    liveTimetable: '⏱ लाइव टाइमटेबल',
    reportCrowd: '👥 स्टेशन की भीड़ रिपोर्ट करें',
    serviceAlerts: 'सेवा अलर्ट',
    crowdEstimates: 'भीड़ का अनुमान',
    approachTraffic: 'स्टेशन के बाहर ट्रैफिक',
    foodTitle: 'स्टेशन पिकअप (केवल जिला न्यायालय और टर्मिनल)',
    foodSubtitle: 'केवल जिला न्यायालय और शुरुआती/अंतिम स्टेशनों पर उपलब्ध। बीच के स्टेशन शामिल नहीं हैं।',
    placeOrder: 'ज़ोमैटो पिकअप ऑर्डर करें',
    adminTitle: 'एडमिन ऑपरेशंस कंसोल',
    adminSubtitle: 'लाइन, किराया, अलर्ट और ऑडिट प्रबंधन',
    loginTitle: 'मेट्रोवॉइस लॉगिन',
    loginSubtitle: 'सहेजे गए स्थान और प्राथमिकताएं सिंक करें',
    signIn: 'साइन इन',
    signUp: 'साइन अप',
    magicLink: 'मैजिक लिंक',
    guestBtn: 'अतिथि के रूप में जारी रखें',
  },
};
