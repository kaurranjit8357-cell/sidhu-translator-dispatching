// Truck Dispatching Dictionary & Broker Replies — Desi Roman Punjabi (WhatsApp Style)
const DISPATCH_TERMS = [
  {
    term: "Carrier",
    match: ["carrier", "carriers"],
    pron: "kai-ri-ar",
    cat: "basics",
    short: "Trucking company ya truck da malik",
    detail: "Oh company ya banda jis kol apna truck, insurance te MC/DOT license hunda hai. Asal vich eh hi maal ik city ton duji city le ke jande ne.",
    example: "Example: Tusi dispatcher ban ke Carrier lai load labhde ho."
  },
  {
    term: "Owner-Operator",
    match: ["owner-operator", "owner operator"],
    pron: "o-nar op-re-tar",
    cat: "basics",
    short: "Jehda banda apna truck aap chalave",
    detail: "Ohi driver jehda truck da malik vi aap hove te drive vi aap kare. Ziyada naye dispatcher Owner-Operators naal hi kamm shuru karde ne.",
    example: "Example: Ik Owner-Operator tuhanu har load da 5%–10% commission dinda hai."
  },
  {
    term: "Broker",
    match: ["broker", "brokers"],
    pron: "bro-kar",
    cat: "basics",
    short: "Maal te truck milaun wala vichola",
    detail: "Broker kol apna truck nahi hunda; oh factory (Shipper) ton load le ke Load Board te paunda hai. Tusi broker nu call karke hi rate fix karde ho.",
    example: "Example: TQL, CH Robinson te JB Hunt US de vadde broker ne."
  },
  {
    term: "Shipper",
    match: ["shipper", "shippers"],
    pron: "shi-par",
    cat: "basics",
    short: "Jitthon maal chukkna hai (Pickup)",
    detail: "Oh factory, farm ya warehouse jitthon driver ne maal truck vich load karwana hunda hai.",
    example: "Example: 'Driver arrived at the shipper on time.'"
  },
  {
    term: "Receiver / Consignee",
    match: ["receiver", "consignee"],
    pron: "ri-see-var / kan-sai-ni",
    cat: "basics",
    short: "Jitthe maal utarna hai (Delivery)",
    detail: "Oh godown ya store jitthe maal unload hunda hai. Itthe receiver BOL te sign karda hai.",
    example: "Example: 'Please share the receiver address and appointment time.'"
  },
  {
    term: "Load Board",
    match: ["load board", "loadboard", "dat", "truckstop"],
    pron: "load bord",
    cat: "basics",
    short: "Online load labhan wali website",
    detail: "Eh online mandi hai (jivein DAT, Truckstop, 123Loadboard) jitthe broker roz hazaran load post karde ne. Tusi city, date te trailer dekh ke load labhde ho.",
    example: "Example: Dallas ton Atlanta lai Dry Van load DAT te labhna."
  },
  {
    term: "MC Number",
    match: ["mc number", "mc#", "mc "],
    pron: "em-cee nam-bar",
    cat: "rules",
    short: "Maal chakkan da legal license number",
    detail: "Motor Carrier Number — US vich ik state ton duji state maal le ke jaan lai FMCSA da license number. Har broker sab ton pehlan MC# mangda hai.",
    example: "Example: 'My MC number is 123456.'"
  },
  {
    term: "DOT Number",
    match: ["dot number", "usdot"],
    pron: "dee-o-tee nam-bar",
    cat: "rules",
    short: "Trucking company da safety number",
    detail: "Department of Transportation da number jis naal company da safety record, insurance te inspection history check hunda hai.",
    example: "Example: SAFER website te DOT/MC paa ke check karde ne."
  },
  {
    term: "Carrier Packet",
    match: ["carrier packet", "setup packet", "packet"],
    pron: "kai-ri-ar pai-ket",
    cat: "docs",
    short: "Naye broker naal setup form",
    detail: "Jad tusi naye broker ton pehli vaar load lende ho, oh online form bhejda hai jis vich W-9, MC letter, insurance te NOA upload karne painde ne.",
    example: "Example: 'I just completed and signed your carrier packet.'"
  },
  {
    term: "Rate Confirmation (Rate Con)",
    match: ["rate confirmation", "rate con", "ratecon"],
    pron: "ret kon",
    cat: "docs",
    short: "Pakka likhti rate wala paper",
    detail: "Broker ton email te aaya pakka kanooni kaghaz jis vich rate ($), pickup/delivery address, time, weight te detention likhya hunda hai. Sign hon ton bina truck kade na bhejo.",
    example: "Example: 'Please email me the rate con so I can sign it.'"
  },
  {
    term: "BOL (Bill of Lading)",
    match: ["bol", "bill of lading"],
    pron: "bee-o-el",
    cat: "docs",
    short: "Maal di pakki raseed",
    detail: "Loading vele shipper driver nu eh kaghaz dinda hai jis vich maal di ginti te weight hunda hai. Delivery vele receiver is te sign karda hai.",
    example: "Example: 'Make sure the receiver signs the BOL with out-time.'"
  },
  {
    term: "POD (Proof of Delivery)",
    match: ["pod", "proof of delivery"],
    pron: "pee-o-dee",
    cat: "docs",
    short: "Delivery pakki hon da saboot",
    detail: "Receiver de sign kiti hoyi BOL di saaf photo/scan nu POD kehnde ne. Eh bheje bina broker ya factoring payment nahi dinda.",
    example: "Example: 'Please send the signed POD to process the invoice.'"
  },
  {
    term: "NOA (Notice of Assignment)",
    match: ["noa", "notice of assignment"],
    pron: "en-o-ey",
    cat: "docs",
    short: "Factoring company da payment notice",
    detail: "Eh kaghaz broker nu dassda hai ke load di payment truck malik di tha sidhi Factoring company nu bhejni hai.",
    example: "Example: Carrier packet naal NOA bhejna zaroori hunda hai."
  },
  {
    term: "Factoring",
    match: ["factoring", "factor"],
    pron: "faik-ta-ring",
    cat: "money",
    short: "24 ghante vich payment lain di service",
    detail: "Broker aam taur te 30–45 din baad paise dinde ne. Factoring company 1.5%–3% charge le ke 24 ghante vich paise account vich paa dindi hai.",
    example: "Example: RTS, Apex te Triumph famous factoring companies ne."
  },
  {
    term: "RPM (Rate Per Mile)",
    match: ["rpm", "rate per mile", "per mile"],
    pron: "aar-pee-em",
    cat: "money",
    short: "Har mile da milan wala rate",
    detail: "Total rate nu total miles (Loaded + Deadhead) naal divide karke RPM nikalda hai. Is naal pata lagda hai load vich fayda hai ya nahi.",
    example: "Example: $2,000 ÷ 800 miles = $2.50 RPM."
  },
  {
    term: "Deadhead Miles (DH)",
    match: ["deadhead", "dh "],
    pron: "ded-hed mailz",
    cat: "money",
    short: "Khali truck di doori",
    detail: "Pichli delivery ton agle pickup tak khali truck jinne mile challe. Tel apna lagda hai, is lai DH ghat rakhna chahida hai (50–100 miles tak).",
    example: "Example: 'My truck has 40 miles deadhead to pickup.'"
  },
  {
    term: "Loaded Miles",
    match: ["loaded miles", "loaded"],
    pron: "lo-did mailz",
    cat: "money",
    short: "Maal bhar ke challan di doori",
    detail: "Pickup (Shipper) ton delivery (Receiver) tak di doori jad trailer vich maal hunda hai.",
    example: "Example: 'It is 650 loaded miles from Chicago to Atlanta.'"
  },
  {
    term: "Detention",
    match: ["detention"],
    pron: "di-ten-shan",
    cat: "money",
    short: "2 ghante ton upar waiting de paise",
    detail: "Jadon shipper ya receiver truck nu 2 ghante (free time) ton ziyada rok lain, taan har extra ghante lai $35–$50 milde ne. BOL te In-Time te Out-Time zaroor likhwao.",
    example: "Example: 'Do you pay detention after 2 hours free time?'"
  },
  {
    term: "Layover",
    match: ["layover"],
    pron: "ley-o-var",
    cat: "money",
    short: "Poori raat ya agle din rukhan de paise",
    detail: "Je shipper/receiver di galti naal driver nu agle din tak rukhna pave, taan broker aam taur te $150–$250 extra dinda hai.",
    example: "Example: 'Appointment moved to tomorrow, we need layover pay.'"
  },
  {
    term: "TONU (Truck Order Not Used)",
    match: ["tonu", "truck order not used"],
    pron: "to-nu",
    cat: "money",
    short: "Load cancel hon da harjana",
    detail: "Load book hoke driver nikal pave par broker cancel kar deve, taan aam taur te $150–$250 TONU milde ne.",
    example: "Example: 'Please issue a TONU rate con since load got cancelled.'"
  },
  {
    term: "Lumper Fee",
    match: ["lumper", "lumper fee"],
    pron: "lam-par fee",
    cat: "money",
    short: "Load/unload majdoori di fee",
    detail: "Kai vadde warehouses vich unload karan lai baharle bande paise lende ne. Driver raseed lenda hai te broker poore paise vapas dinda hai.",
    example: "Example: 'Lumper fee is $120, please send the EFS code.'"
  },
  {
    term: "Commodity",
    match: ["commodity"],
    pron: "ka-mau-di-tee",
    cat: "basics",
    short: "Maal kya cheez hai",
    detail: "Trailer vich ki samaan ja reha hai — jivein fruits, plastic, steel, paani diyan bottles ya kapde.",
    example: "Example: 'Commodity is dry food, 40,000 lbs.'"
  },
  {
    term: "Live Load / Drop & Hook",
    match: ["live load", "live unload", "drop and hook", "drop & hook"],
    pron: "laiv lod / drop and huk",
    cat: "rules",
    short: "Khade hoke load karwana / tayar trailer laina",
    detail: "Live Load vich driver wait karke apna trailer load karwaunda hai (1–3 ghante). Drop & Hook vich khali chhadd ke bharya trailer turant jodd lende ne.",
    example: "Example: 'Is it a live load or drop and hook?'"
  },
  {
    term: "Dry Van",
    match: ["dry van", "van "],
    pron: "drai vain",
    cat: "equipment",
    short: "53 ft band trailer (sukka maal)",
    detail: "Sab ton aam band trailer jis vich fridge nahi hunda. Is vich kapde, boxes, electronics te aam samaan janda hai.",
    example: "Example: Load board te code V ya DV hunda hai."
  },
  {
    term: "Reefer",
    match: ["reefer"],
    pron: "ree-far",
    cat: "equipment",
    short: "Fridge wala trailer (thanda maal)",
    detail: "Refrigerated Trailer — is vich temperature machine hundi hai sabziyan, dudh, meat, ice-cream ya medicines lai. Broker ton temperature hamesha pucho.",
    example: "Example: 'Keep the reefer at 34 degrees continuous.'"
  },
  {
    term: "Flatbed",
    match: ["flatbed"],
    pron: "flait-bed",
    cat: "equipment",
    short: "Khulla chapta trailer",
    detail: "Is diyan walls ya chhat nahi hundi. Steel, lakkar, pipes te vadde machine bannh ke (straps/chains) le jaande ne.",
    example: "Example: Load board te code F ya FB hunda hai."
  },
  {
    term: "Step Deck",
    match: ["step deck", "drop deck"],
    pron: "step dek",
    cat: "equipment",
    short: "Neeva khulla trailer",
    detail: "Flatbed warga par pichla hissa neeva hunda hai taan jo uchhi machines bridge de thallon easily langh sakan.",
    example: "Example: Tractor ya heavy construction machine lai use hunda hai."
  },
  {
    term: "Box Truck",
    match: ["box truck", "straight truck"],
    pron: "boks trak",
    cat: "equipment",
    short: "Chhota band truck (26 ft)",
    detail: "Chhota truck jo city de andar ya nede states vich light maal tezi naal pahunchaun lai use hunda hai.",
    example: "Example: Amazon Relay ya local furniture delivery."
  },
  {
    term: "Power Only",
    match: ["power only"],
    pron: "paa-var on-li",
    cat: "equipment",
    short: "Sirf truck da engine (bina trailer)",
    detail: "Driver sirf apna truck (cab) le ke janda hai te shipper da apna trailer jodd ke khichda hai.",
    example: "Example: Code PO likhya hove taan Power Only load hunda hai."
  },
  {
    term: "Hotshot",
    match: ["hotshot"],
    pron: "hot-shot",
    cat: "equipment",
    short: "Pickup truck + chhota trailer",
    detail: "Vaddi pickup de piche 30–40 ft khulla trailer. Chhote te urgent load jaldi pahunchaun lai.",
    example: "Example: Chhote spare parts ya construction tools."
  },
  {
    term: "Gross Weight",
    match: ["gross weight", "weight", "lbs"],
    pron: "gros vet",
    cat: "rules",
    short: "Truck + trailer + maal da total weight",
    detail: "US highway di legal limit 80,000 lbs hundi hai. Maal da weight aam taur te 44,000–45,000 lbs ton ghat hona chahida hai.",
    example: "Example: 'What is the total weight? Is it legal on all axles?'"
  },
  {
    term: "HOS (Hours of Service)",
    match: ["hos", "hours of service"],
    pron: "ech-o-es",
    cat: "rules",
    short: "Driver de legal driving ghante",
    detail: "Safety lai driver ik din vich max 11 ghante drive te 14 ghante on-duty reh sakda hai, fer 10 ghante rest zaroori hai.",
    example: "Example: Load book karan ton pehlan driver de bache hoye ghante check karo."
  },
  {
    term: "ELD",
    match: ["eld", "electronic logging"],
    pron: "ee-el-dee",
    cat: "rules",
    short: "Digital logbook device",
    detail: "Truck de engine naal judi device jo driver de driving te rest ghante auto record kardi hai.",
    example: "Example: Motive (KeepTruckin) te Samsara famous ELDs ne."
  },
  {
    term: "ETA (Estimated Time of Arrival)",
    match: ["eta"],
    pron: "ee-tee-ey",
    cat: "rules",
    short: "Pahunchan da expected time",
    detail: "Driver pickup ya delivery te kinne vaje pahunchaga. Broker aksar ETA puchde ne.",
    example: "Example: 'What is your driver's ETA to the receiver?'"
  },
  {
    term: "TWIC Card / Hazmat",
    match: ["twic", "hazmat"],
    pron: "tvik kard / haiz-mait",
    cat: "rules",
    short: "Port entry card / Khatarnak maal",
    detail: "TWIC card ports vich entry lai chahida hai, te Hazmat chemicals ya fuel lai special license hunda hai.",
    example: "Example: Book karan ton pehlan puch lo ke TWIC/Hazmat taan nahi chahida."
  }
];

const BROKER_REPLIES = [
  {
    en: "Hi, I'm calling about your posted load. Is it still available?",
    pron: "Hi, I am calling about your posted load. Is it still available?",
    pa: "Sat sri akal, main tuhade post kite load baare call kar reha haan. Ki eh haje khali (available) hai?"
  },
  {
    en: "Can you tell me the pickup time, delivery time, weight, and commodity?",
    pron: "Can you tell me the pickup time, delivery time, weight and commodity?",
    pa: "Ki tusi pickup time, delivery time, weight te maal (commodity) dass sakde ho?"
  },
  {
    en: "Is this a live load or drop and hook?",
    pron: "Is this a live load or drop and hook?",
    pa: "Ki eh live load hai ya drop and hook?"
  },
  {
    en: "What is the best all-in rate you can pay on this load?",
    pron: "What is the best all-in rate you can pay on this load?",
    pa: "Is load da tusi vadh ton vadh poora rate kinna de sakde ho?"
  },
  {
    en: "That's a little low for our truck. Can you come up a bit more?",
    pron: "That's a little low for our truck. Can you come up a bit more?",
    pa: "Eh rate saade truck lai thoda ghat hai. Ki tusi thoda hor vadha sakde ho?"
  },
  {
    en: "Okay, let's lock it in! Please send the carrier packet and rate confirmation.",
    pron: "Okay, let's lock it in! Please send the carrier packet and rate confirmation.",
    pa: "Theek hai, load pakka karo! Please carrier packet te rate con bhej deo."
  },
  {
    en: "Do you pay detention after two hours of free time?",
    pron: "Do you pay detention after two hours of free time?",
    pa: "Ki tusi 2 ghante free time ton baad detention (waiting de paise) dinde ho?"
  },
  {
    en: "Sorry, I didn't catch that. Could you please speak slowly?",
    pron: "Sorry, I didn't catch that. Could you please speak slowly?",
    pa: "Sorry ji, mainu samajh nahi lagi. Ki tusi thoda hauli bol sakde ho?"
  },
  {
    en: "Could you please email me those details so I can double check?",
    pron: "Could you please email me those details so I can double check?",
    pa: "Ki tusi eh details email kar sakde ho taan jo main sahi check kar laan?"
  },
  {
    en: "The driver has checked in. I will update you with the out-time and signed POD.",
    pron: "The driver has checked in. I will update you with the out-time and signed POD.",
    pa: "Driver pahunch gaya hai. Main tuhanu out-time te sign kiti POD bhej dunga."
  }
];

const CAT_LABELS = {
  basics: "Basics",
  docs: "Documents",
  money: "Pay & Charges",
  equipment: "Trucks & Trailers",
  rules: "Rules & Safety"
};
