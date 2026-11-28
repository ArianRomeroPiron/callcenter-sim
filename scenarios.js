// Scenarios: "company" + "brief" are used by the AI mode;
// "steps" are the customer's lines in Scripted mode.
// {agent} is replaced by the agent's name.
const SCENARIOS = [
  {
    id: "internet",
    title: "Internet is down (Tech support)",
    company: "SkyNet Broadband",
    customerName: "Mr. Daniel Parker",
    brief: "Your home internet has been down since this morning. You work from home and have a video meeting in one hour. You are stressed. Account email: dparker@mail.com, account number 4471-2290. The fix: the agent must verify your account, ask you to restart the router, then schedule a technician visit for tomorrow at 10 a.m.",
    steps: [
      "Hello? Hi, my internet has been down since this morning and I really need it for work!",
      "Yes, I already restarted the router twice. The lights are blinking red.",
      "My name is Daniel Parker and the account number is 4471-2290.",
      "Okay... so what can we do? I have an important meeting in one hour.",
      "A technician? Can he come tomorrow morning, please?",
      "Ten a.m. works for me. Thank you for your help."
    ]
  },
  {
    id: "refund",
    title: "Wrong item delivered (Refund)",
    company: "ShopNow Online Store",
    customerName: "Ms. Emily Carter",
    brief: "You ordered a blue jacket (order #88213) but received a red sweater. You want a refund or the correct item. You are annoyed but polite. If the agent apologizes and offers a free return label plus a replacement in 3-5 days, you accept.",
    steps: [
      "Hi, I ordered a blue jacket last week, but I received a red sweater instead.",
      "The order number is 88213. This is the second time this happens!",
      "I would like a refund, or the right jacket as soon as possible.",
      "How long will the replacement take? And do I have to pay for the return?",
      "Okay, that sounds fair. Thank you."
    ]
  },
  {
    id: "billing",
    title: "Unexpected charge (Billing complaint)",
    company: "ClearMobile Wireless",
    customerName: "Mr. Robert Hill",
    brief: "Your phone bill is $40 higher than usual because of an 'international roaming' charge, but you never left the country. You are angry and a bit rude at first. You calm down if the agent is empathetic, verifies your identity (full name and last 4 digits of phone: 3382) and removes the charge.",
    steps: [
      "Yeah, hello. I'm looking at my bill and there's a forty dollar charge for roaming. I haven't left the country!",
      "This is ridiculous. I've been a customer for six years!",
      "Robert Hill, and my number ends in 3382.",
      "So, are you going to take that charge off or not?",
      "Fine. Please make sure it doesn't happen again.",
      "Alright, thanks. Have a good day."
    ]
  },
  {
    id: "booking",
    title: "Change a flight (Travel agency)",
    company: "BlueSky Travel",
    customerName: "Ms. Sofia Martinez",
    brief: "You need to move your flight from Friday to Sunday because of a family emergency. Booking code: BSK7QP. You are worried but polite. There is a $60 change fee; you accept after the agent explains it clearly.",
    steps: [
      "Hello, I need to change my flight from Friday to Sunday, please.",
      "The booking code is B-S-K-7-Q-P.",
      "Is there a fee for changing it?",
      "Sixty dollars... okay. Is there a seat available on Sunday morning?",
      "Perfect. Could you send me the new ticket by email?"
    ]
  }
];

// Phrase checklist used in Scripted mode (and as a reference for the AI mode).
const CHECKLIST = [
  { key: "greeting", label: "Professional greeting",
    re: /(thank you for calling|thanks for calling|good (morning|afternoon|evening)|welcome to)/i,
    tip: "Thank you for calling {company}, my name is {agent}." },
  { key: "name", label: "Said your name",
    re: /(my name is|this is|i'?m)\s+\w+/i,
    tip: "My name is {agent}." },
  { key: "help", label: "Offered help",
    re: /(how (can|may) i (help|assist)|what can i do for you)/i,
    tip: "How can I help you today?" },
  { key: "empathy", label: "Showed empathy / apologized",
    re: /(sorry|apologi[sz]e|i understand|that must be|i can imagine)/i,
    tip: "I'm so sorry for the inconvenience. I understand how frustrating that is." },
  { key: "verify", label: "Verified identity",
    re: /(verify|confirm).*(name|account|email|address|number)|(full name|account number|date of birth|last (four|4))/i,
    tip: "For security, could you please confirm your full name and account number?" },
  { key: "hold", label: "Used hold phrase politely",
    re: /(place you on (a brief )?hold|one moment|bear with me|please hold|give me a (moment|second))/i,
    tip: "May I place you on a brief hold while I check that?" },
  { key: "solution", label: "Offered a solution",
    re: /(i (will|can|'ll)|let me|we can|i'?d be happy to)/i,
    tip: "I'll take care of that right away. / Let me fix that for you." },
  { key: "closing", label: "Closed the call properly",
    re: /(anything else|is there anything|thank you for calling|have a (great|nice|good|wonderful) (day|evening|one))/i,
    tip: "Is there anything else I can help you with? Thank you for calling, have a great day!" }
];
