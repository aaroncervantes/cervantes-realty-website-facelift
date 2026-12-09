import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "en" | "es";

const STORAGE_KEY = "cr-lang";

type Step = { n: string; title: string; body: string };
type Faq = { q: string; a: string };
type CompareRow = { label: string; resale: string; neu: string };

export type Strings = {
  langLabel: string;
  navHomes: string;
  navNewHomes: string;
  navBuy: string;
  navSell: string;
  navContact: string;
  heroBrand: string;
  heroTitle: string;
  heroSub: string;
  heroEnclosedCta: string;
  heroNewCta: string;
  heroExplore: string;
  doorsEyebrow: string;
  doorsTitle: string;
  enclosedTitle: string;
  enclosedBody: string;
  showcaseTitle: string;
  showcaseBody: string;
  buyTitle: string;
  buyEyebrow: string;
  buyLead: string;
  sellTitle: string;
  sellEyebrow: string;
  sellLead: string;
  contactTitle: string;
  contactLead: string;
  joinTitle: string;
  joinLead: string;
  reply: string;
  hours: string;
  marketsEyebrow: string;
  marketsTitle: string;
  marketsBody: string;
  marketsCta: string;
  wantBuy: string;
  wantSell: string;
  buyGuide: string;
  sellGuide: string;

  // Footer
  footerCollab: string;
  footerFollow: string;
  footerExplore: string;
  footerCompany: string;
  footerLegal: string;
  footerSnhIg: string;
  footerSnhSocial: string;
  footerNewHomes: string;
  footerMarkets: string;
  footerCompare: string;
  footerRentVsBuy: string;
  footerCalculator: string;
  footerJoin: string;
  footerCaseStudy: string;
  footerSellConcierge: string;
  footerAbout: string;
  footerTeam: string;
  footerPrivacy: string;
  footerTerms: string;
  footerSupport: string;
  footerMarketsKnown: string;
  footerCopyright: string;

  // Homes page
  homesEyebrow: string;
  homesTitle: string;
  homesLead: string;
  filterAll: string;
  filterActive: string;
  filterClosed: string;
  homesLoading: string;
  homesEmptyActiveTitle: string;
  homesEmptyActiveBody: string;
  homesStartBuy: string;
  homesEmptyClosed: string;
  homesServiceMap: string;
  homesSoCal: string;
  homesMarketPages: string;
  homesMapNote: string;
  homesMapMarketsLink: string;

  // New homes
  newHomesFromIg: string;
  newHomesFromIgBody: string;
  newHomesTitle: string;
  newHomesLead: string;
  newHomesBrowseOnly: string;
  newHomesCompareLink: string;
  newHomesOr: string;
  newHomesBuyLink: string;
  newHomesFootnote: string;
  newHomesLoading: string;

  // New home detail chrome
  showcaseLoading: string;
  showcaseNotFound: string;
  showcaseBack: string;
  showcaseBackShort: string;
  fromPrice: string;
  bedsLabel: string;
  bathsLabel: string;
  communitySnapshot: string;
  labelGeneralArea: string;
  labelPriceRange: string;
  labelBeds: string;
  labelBaths: string;
  labelSqft: string;
  labelStyle: string;
  labelHoa: string;
  labelAssessments: string;
  labelIncentives: string;
  showcaseBadge: string;
  showcasePriceNote: string;
  photosComingSoon: string;
  contactSnh: string;
  whyBuyersTitle: string;
  whyCompareTitle: string;
  notCervantesListing: string;
  notCervantesBody: string;
  newVsResale: string;
  estPaymentFrom: string;
  /** Luxury specs row labels (uppercase in UI) */
  specsBeds: string;
  specsBaths: string;
  specsFullBaths: string;
  specsHalfBaths: string;
  specsSqft: string;
  estPaymentLabel: string;

  // Markets
  marketsFourEyebrow: string;
  marketsLead: string;
  marketNotFound: string;

  // Interactive service-area map (Jesse-style)
  svcEyebrow: string;
  svcTitle: string;
  svcTitleEm: string;
  svcLead: string;
  svcSeeEvery: string;
  svcPageTitle: string;
  svcPageHeading: string;
  svcPageLead: string;
  svcDisclaimer: string;
  svcCityLead: string;
  svcCityNext: string;
  svcCityBody: string;
  svcCityBuyCta: string;
  svcCityBrowse: string;
  svcCityBack: string;
  marketsAll: string;
  marketsBack: string;
  localPerspective: string;
  contentReviewed: string;
  talkMarketWithUs: string;
  samplePayment: string;

  // Compare
  compareTitle: string;
  compareLead: string;
  sampleResalePrice: string;
  sampleNewPrice: string;
  estPI: string;
  compareTopic: string;
  compareResaleCol: string;
  compareNewCol: string;
  compareFoot: string;
  compareBuyGuide: string;
  compareBrowseShowcase: string;
  compareRows: CompareRow[];

  // Calculator
  calcEyebrow: string;
  calcTitle: string;
  calcLead: string;
  calcYourEstimate: string;
  calcBrowseHomes: string;

  // Rent vs buy
  rentEyebrow: string;
  rentTitle: string;
  rentLead: string;
  monthlyRent: string;
  homePrice: string;
  rentVsBuyAboveRent: string;
  rentVsBuyAboveBuy: string;
  rentVsBuyNote: string;
  continueBuyGuide: string;

  // Team chrome
  teamTitle: string;
  teamLead: string;
  trustedPartners: string;
  partnersList: string;
  partnersNote: string;

  // Closing CTA
  ctaEyebrow: string;
  ctaTitle: string;
  ctaBody: string;

  // Concierge timeline
  timelineEyebrow: string;
  timelineTitle: string;
  timelineLead: string;
  timelineStages: Step[];

  // Values
  valuesEyebrow: string;
  valuesBody: string;

  // Proof strip labels
  proofEyebrow: string;
  rateChip: string;
  thirtyYrEstimate: string;
  calcLink: string;
  caseStudyLink: string;
  googleReview: string;
  rateLiveLabel: string;
  rateLiveTitle: string;
  rateEstimateBadge: string;
  rateMetaLine: string;
  rateWeeklyCta: string;
  rateWeeklySub: string;

  // Status
  statusActive: string;
  statusPending: string;
  statusClosed: string;

  // Listing header / mobile bar
  breadcrumbHome: string;
  share: string;
  copied: string;
  beds: string;
  baths: string;
  estMoAdjust: string;
  emailBtn: string;
  likeThis: string;
  tourBtn: string;

  // Mortgage calculator
  mortgageEstimate: string;
  estimatePayment: string;
  thirtyYrUpdated: string;
  downPayment: string;
  interestRate: string;
  loanTerm: string;
  yrSuffix: string;
  addTaxIns: string;
  estMonthlyTotal: string;
  estMonthlyPI: string;
  perMonth: string;
  loanAmount: string;
  totalInterest: string;
  mortgageDisclaimer: string;
  openFullCalc: string;
  getPreapproval: string;
  piTaxIns: string;
  loanDetails: string;
  downPaymentLabel: string;
  siteRateLabel: string;
  enterOwnRate: string;
  editTaxInsHoa: string;
  hoaMonthlyLabel: string;
  taxRateAnnualLabel: string;
  insuranceRateAnnualLabel: string;
  monthlyPaymentLabel: string;
  atRateTerm: string;
  principalInterest: string;
  propertyTaxes: string;
  homeInsurance: string;
  payoffDate: string;
  getMyRateCta: string;
  noCreditImpact: string;
  yearsWord: string;
  promoRateLabel: string;
  totalInterestPaid: string;
  assumptionsLabel: string;
  assumeRateShort: string;
  assumeTaxShort: string;
  assumeHoaShort: string;

  // Buy steps / FAQs / CTAs
  buySteps: Step[];
  buyFaqs: Faq[];
  buyerFaq: string;
  startBuyConversation: string;
  runCalculator: string;
  preferBrowse: string;

  // Sell FAQs / CTAs
  sellFaqs: Faq[];
  sellerFaq: string;
  getConciergeValuation: string;
  contactTeam: string;

  // Questionnaire
  questionnaireTitle: string;
  questionnaireBody: string;
  questionnaireCta: string;
  questionnaireFoot: string;

  // Homepage mid-page (below dual doors)
  homeViewAll: string;
  homeShowcasePopular: string;
  homeBrowseShowcase: string;
  homeShowcaseNote: string;
  homeConciergeBody: string;
  homeConciergeQuote: string;
  homeStartSelling: string;
  homeToolsEyebrow: string;
  homeToolsTitle: string;
  homeToolCalcTitle: string;
  homeToolCalcCopy: string;
  homeToolCompareTitle: string;
  homeToolCompareCopy: string;
  homeToolSellTitle: string;
  homeToolSellCopy: string;
  listingLoading: string;
  listingNotFound: string;
  listingWalkthrough: string;

  // Listing body chrome
  aboutThisHome: string;
  viewPropertyBrief: string;
  overviewLabel: string;
  propertyTypeLabel: string;
  mlsIdLabel: string;
  statusLabel: string;
  lastUpdatedLabel: string;
  locationHeading: string;
  featuresAmenities: string;
  interiorFeatures: string;
  bedroomsLabel: string;
  bathroomsLabel: string;
  flooringLabel: string;
  appliancesLabel: string;
  otherInteriorLabel: string;
  exteriorFeatures: string;
  storiesLabel: string;
  garageParkingLabel: string;
  waterSourceLabel: string;
  airHeatLabel: string;
  otherExteriorLabel: string;
  locationDetails: string;
  neighborhoodLabel: string;
  architectureLabel: string;
  viewLabel: string;
  openInMaps: string;
  recentlySold: string;
  thisHomeSold: string;
  soldBodySeller: string;
  soldBodyBuyer: string;
  getHomeLikeThis: string;
  askAaronArea: string;
  listingAgent: string;
  emailShort: string;
  callShort: string;
  paymentForHome: string;
  tabOverview: string;
  tabFeatures: string;
  tabLocation: string;
  askAaron: string;
  getInTouch: string;
  scheduleATour: string;
  decisionNotesTitle: string;
  decisionNotesLead: string;
  dnNeighborhood: string;
  dnNeighborhoodBody: string;
  dnLayout: string;
  dnLayoutBody: string;
  dnParking: string;
  dnParkingBody: string;
  dnClimate: string;
  dnClimateBody: string;
  dnRoof: string;
  dnRoofBody: string;
  dnFeatures: string;
  dnFeaturesBody: string;
  dnPropertyType: string;
  dnPropertyTypeBody: string;
  dnView: string;
  dnViewBody: string;
  dnTaxes: string;
  dnTaxesBody: string;
  gallerySold: string;
  galleryPending: string;
  galleryForSale: string;
  cervantesSignature: string;
  viewAllPhotos: string;
  photoGallery: string;
  closeGallery: string;
  previousPhoto: string;
  nextPhoto: string;

  // Schedule tour
  requestTour: string;
  tourLead: string;
  tourThisWeek: string;
  tourThisWeekend: string;
  tourNextWeek: string;
  tourMorning: string;
  tourAfternoon: string;
  tourEvening: string;
  tourInPerson: string;
  tourVideo: string;
  timeOfDay: string;
  fullNamePh: string;
  emailAddressPh: string;
  phoneNumberPh: string;
  specialRequestsPh: string;
  emailRequest: string;
  orBuyForm: string;
  tourMailSubject: string;
  tourMailIntro: string;
  tourMailWindow: string;
  tourMailName: string;
  tourMailEmail: string;
  tourMailPhone: string;
  tourMailNotes: string;

  // Join page body
  joinOptionA: string;
  joinOptionATitle: string;
  joinOptionABody: string;
  joinOptionAItems: string[];
  joinOptionB: string;
  joinOptionBTitle: string;
  joinOptionBBody: string;
  joinOptionBItems: string[];
  joinNoHybrid: string;
  contactToApply: string;

  // About
  aboutTitle: string;
  aboutP1: string;
  aboutP2: string;
  aboutP3: string;

  // Support
  supportTitle: string;
  supportLead: string;
  supportNeedHelp: string;
  supportBody: string;
  supportContactCta: string;
  supportReplyNote: string;

  // Privacy
  privacyTitle: string;
  privacyUpdated: string;
  privacyIntro: string;
  privacyCollectTitle: string;
  privacyCollectBody: string;
  privacyUseTitle: string;
  privacyUseBody: string;
  privacyContact: string;

  // Terms
  termsTitle: string;
  termsUpdated: string;
  termsIntro: string;
  termsAcceptTitle: string;
  termsAcceptBody: string;
  termsDescTitle: string;
  termsDescBody: string;
  termsConductTitle: string;
  termsConductBody: string;
  termsIpTitle: string;
  termsIpBody: string;
  termsDisclaimerTitle: string;
  termsDisclaimerBody: string;
  termsLiabilityTitle: string;
  termsLiabilityBody: string;
  termsLawTitle: string;
  termsLawBody: string;
  termsContactTitle: string;
  termsContactBody: string;

  // Not found / start / story / contact extras
  notFoundTitle: string;
  notFoundBody: string;
  notFoundHomes: string;
  notFoundNewHomes: string;
  notFoundContact: string;
  pageNotFoundTitle: string;
  openingSnh: string;
  continueLabel: string;
  caseStudyEyebrow: string;
  storyNotFound: string;
  browseHomesLink: string;
  emailPrefix: string;
  clarityCall: string;
  footerAdmin: string;

  // Property brief
  briefLoading: string;
  briefNotFound: string;
  briefBack: string;
  briefPrint: string;
  briefEyebrow: string;
  briefSize: string;
  briefType: string;
  briefAbout: string;
  briefSpecs: string;
  briefInterior: string;
  briefFlooring: string;
  briefGarage: string;
  briefNeighborhood: string;
  briefArchitecture: string;
  briefPaymentEst: string;
  briefPerMoPI: string;
  briefAssumes: string;
  briefDisclaimer: string;

  // Page document titles
  titleHomes: string;
  titleNewHomes: string;
  titleBuy: string;
  titleSell: string;
  titleContact: string;
  titleJoin: string;
  titleMarkets: string;
  titleCompare: string;
  titleCalculator: string;
  titleRentVsBuy: string;
  titleShowcase: string;
  titleMarket: string;
  titleServiceArea: string;
  titleCaseStudy: string;
  titlePropertyBrief: string;
  titleAbout: string;
  titleTeam: string;
  titlePrivacy: string;
  titleTerms: string;
  titleSupport: string;
  titleCityRealEstate: string;

  // Service area map chrome
  findACity: string;
  wholeServiceArea: string;
  citiesOnMap: string;
  mapAriaLabel: string;

  // Weekly rate email
  weeklyRateSubject: string;
  weeklyRateBody: string;

  showcaseBrowseOnlyBadge: string;
  showcasePhotosAsk: string;

  cardEstLine: string;
  mipLabel: string;
  rateUpdatedDate: string;
  sellerNetEyebrow: string;
  sellerNetTitle: string;
  sellerNetListPrice: string;
  sellerNetCosts: string;
  sellerNetRough: string;
  sellerNetNote: string;
  badgeRepBuyer: string;
  badgeRepSeller: string;
  badgeRepingBuyer: string;
  badgeRepingSeller: string;
  downWord: string;

  mapLoadsAsYouScroll: string;
  unincorporatedCounty: string;
  openGuide: string;
  tapACity: string;
  pickACity: string;
  citiesOnTheMap: string;
  noCityOnMap: string;
  openCityGuide: string;
  mapCreditSuffix: string;
  listingInquirySubject: string;
  listingInquiryBody: string;
  listingInquiryBodySold: string;
  defaultDocTitle: string;
  defaultMetaDesc: string;

  mapZoom: string;
  zoomIn: string;
  zoomOut: string;

  // Collaboration mark
  exclusiveCollab: string;
};

const STRINGS: Record<Lang, Strings> = {
  en: {
    langLabel: "ES",
    navHomes: "Homes",
    navNewHomes: "New Homes",
    navBuy: "Buy",
    navSell: "Sell",
    navContact: "Contact",
    heroBrand: "Cervantes Realty",
    heroTitle: "Find your home.",
    heroSub: "Resale you can tour. New builds to study.",
    heroEnclosedCta: "Enclosed inventory",
    heroNewCta: "New construction",
    heroExplore: "Explore",
    doorsEyebrow: "Two clear paths",
    doorsTitle: "Our listings, or new construction to explore.",
    enclosedTitle: "Cervantes Realty listings",
    enclosedBody:
      "Active and recently closed — full address, tours, and clear next steps.",
    showcaseTitle: "SoCal’s New Homes showcase",
    showcaseBody:
      "New construction to browse for inspiration — not Cervantes inventory.",
    buyTitle: "Buying, step by step",
    buyEyebrow: "Buy with Cervantes",
    buyLead:
      "Luxury guidance with useful clarity — resale you can tour, new-build context when it helps.",
    sellTitle: "Sell smarter. Walk away richer.",
    sellEyebrow: "Cervantes Concierge",
    sellLead:
      "Kick your feet up. We run a system designed to sell faster and for more — with less stress on you.",
    contactTitle: "Contact Us",
    contactLead:
      "Start with the path that fits — guides first, forms when you’re ready.",
    joinTitle: "Join Our Team",
    joinLead:
      "Two clear paths. No hybrids. Excellence, shared infrastructure, and an exclusive collaboration with SoCal’s New Homes.",
    reply: "We reply within",
    hours: "hours",
    marketsEyebrow: "Where We Work",
    marketsTitle: "Markets we know",
    marketsBody:
      "Long Beach · LA County · Inland Empire · High Desert — four clear market pages with vibe and sample payments.",
    marketsCta: "Explore markets →",
    wantBuy: "I Want to Buy",
    wantSell: "I Want to Sell",
    buyGuide: "Buy guide",
    sellGuide: "Sell guide",

    footerCollab:
      "Cervantes Realty collaborates with SoCal’s New Homes to help buyers understand both enclosed resale opportunities and the new-construction landscape — with clear next steps either way.",
    footerFollow: "Follow Us",
    footerExplore: "Explore",
    footerCompany: "Company",
    footerLegal: "Legal",
    footerSnhIg: "SoCal’s New Homes on Instagram →",
    footerSnhSocial: "+ SoCal’s New Homes on social",
    footerNewHomes: "New Homes Showcase",
    footerMarkets: "Markets",
    footerCompare: "New vs Resale",
    footerRentVsBuy: "Rent vs Buy",
    footerCalculator: "Mortgage Calculator",
    footerJoin: "Join Our Team",
    footerCaseStudy: "Case Study",
    footerSellConcierge: "Sell / Concierge",
    footerAbout: "About Us",
    footerTeam: "Our Team",
    footerPrivacy: "Privacy Policy",
    footerTerms: "Terms of Use",
    footerSupport: "Support",
    footerMarketsKnown:
      "Markets we know: Long Beach · Los Angeles County · Inland Empire · High Desert",
    footerCopyright: "Copyright 2026 All Rights Reserved.",

    homesEyebrow: "Enclosed inventory",
    homesTitle: "Active & recently closed",
    homesLead:
      "Your Cervantes resale book — tour what’s live, study what we just closed. Status is on every card.",
    filterAll: "All",
    filterActive: "Active",
    filterClosed: "Closed",
    homesLoading: "Loading listings…",
    homesEmptyActiveTitle: "No active homes right now",
    homesEmptyActiveBody:
      "We’ll find the next one. Meanwhile, here’s recent proof — or start a buy conversation.",
    homesStartBuy: "Start a buy conversation",
    homesEmptyClosed: "No closed listings yet.",
    homesServiceMap: "Service map",
    homesSoCal: "Southern California",
    homesMarketPages: "Market pages →",
    homesMapNote:
      "Orientation only — not a pin-for-every-listing map. Use filters above and {markets} for local perspective.",
    homesMapMarketsLink: "markets",

    newHomesFromIg: "From Instagram",
    newHomesFromIgBody:
      "Welcome — browse the SoCal’s New Homes showcase. Discovery only; contact SoCal’s New Homes for community details.",
    newHomesTitle: "New construction showcase",
    newHomesLead:
      "Common new-build patterns we post about — kept intentionally vague. These are not Cervantes listings.",
    newHomesBrowseOnly:
      "Browse only — not Cervantes listings. Contact SoCal’s New Homes for details.",
    newHomesCompareLink: "Compare new vs resale",
    newHomesOr: "or",
    newHomesBuyLink: "start a buy conversation",
    newHomesFootnote:
      "Cervantes × SoCal’s New Homes — a discovery showcase, not inventory we list.",
    newHomesLoading: "Loading showcase…",

    showcaseLoading: "Loading showcase…",
    showcaseNotFound: "Showcase item not found.",
    showcaseBack: "Back to showcase",
    showcaseBackShort: "← Showcase",
    fromPrice: "From",
    bedsLabel: "beds",
    bathsLabel: "baths",
    communitySnapshot: "Community snapshot",
    labelGeneralArea: "General area",
    labelPriceRange: "Price range",
    labelBeds: "Beds",
    labelBaths: "Baths",
    labelSqft: "Square footage",
    labelStyle: "Style",
    labelHoa: "HOA",
    labelAssessments: "Special assessments",
    labelIncentives: "Builder incentives",
    showcaseBadge: "Showcase · SoCal’s New Homes",
    showcasePriceNote:
      "Prices and availability are based on currently published information and can change without notice.",
    photosComingSoon: "Photos coming soon",
    contactSnh: "Contact SoCal’s New Homes",
    whyBuyersTitle: "Next step",
    whyCompareTitle: "Why buyers compare this to resale",
    notCervantesListing: "SoCal’s New Homes",
    notCervantesBody:
      "Featured for market awareness — not a Cervantes Realty listing. Ask SoCal’s New Homes for availability, incentives, and a private tour. Want strategy help comparing new vs resale? Use the compare tool or talk with Cervantes generally.",
    newVsResale: "New vs resale",
    estPaymentFrom: "Est. payment from",
    specsBeds: "Beds",
    specsBaths: "Baths",
    specsFullBaths: "Full Baths",
    specsHalfBaths: "Half Baths",
    specsSqft: "Sq.Ft.",
    estPaymentLabel: "Est. Payment",

    marketsFourEyebrow: "Four markets · on purpose",
    marketsLead:
      "Not forty-seven city pages — four clear pockets with vibe, median context, and a sample payment.",
    marketNotFound: "Market not found.",

    svcEyebrow: "Service areas",
    svcTitle: "Pick Your City",
    svcTitleEm: "on the Map.",
    svcLead:
      "Every city has its own page with real home values and a monthly payment estimate.",
    svcSeeEvery: "See every service area →",
    svcPageTitle: "Service areas",
    svcPageHeading: "135 SoCal Cities. One team.",
    svcPageLead:
      "Pick your city on the map or search for it. Every city has its own page with home-value context and a monthly payment estimate.",
    svcDisclaimer:
      "Typical values shown on the map are planning estimates from public market indexes — not an appraisal. Verify with local comps before you write.",
    svcCityLead:
      "Buying or selling in {city}? We’ll help you read the block, the payment, and the trade-offs — without the fluff.",
    svcCityNext: "Next step",
    svcCityBody:
      "Start with a payment shape for this city’s typical value, then talk strategy — resale tours, new-construction context, or both.",
    svcCityBuyCta: "Talk with Cervantes",
    svcCityBrowse: "Browse homes",
    svcCityBack: "← All service areas",
    marketsAll: "All markets",
    marketsBack: "← Markets",
    localPerspective: "The Local Perspective",
    contentReviewed: "Content reviewed",
    talkMarketWithUs: "Talk {name} with us",
    samplePayment: "Sample {name} payment",

    compareTitle: "New construction vs. resale",
    compareLead:
      "An editorial comparison — not a quiz. Adjust sample prices to see payment shape using the same mortgage math we use sitewide ({down}% down · {rate}% · {term}-yr). HOA and Mello-Roos are separate.",
    sampleResalePrice: "Sample resale price",
    sampleNewPrice: "Sample new-construction from-price",
    estPI: "Est. P&I",
    compareTopic: "Topic",
    compareResaleCol: "Resale · Cervantes",
    compareNewCol: "New · SoCal’s New Homes lens",
    compareFoot:
      "Showcase new homes stay browse-only — this tool educates; it doesn’t take inquiries on builder communities.",
    compareBuyGuide: "Continue with the buy guide",
    compareBrowseShowcase: "browse the showcase",
    compareRows: [
      {
        label: "Purchase price",
        resale: "Often negotiable against comps and condition",
        neu: "Usually set by builder phases; incentives may shift effective price",
      },
      {
        label: "HOA",
        resale: "Varies — many detached homes have none",
        neu: "Common on tracts/townhomes — bake into monthly early",
      },
      {
        label: "Mello-Roos / CFD",
        resale: "Less common on older stock; still verify",
        neu: "Frequent on new communities — can material change payment",
      },
      {
        label: "Property taxes",
        resale: "Based on assessed value; supplemental after purchase",
        neu: "New assessment + possible special taxes — model both",
      },
      {
        label: "Maintenance",
        resale: "Age of roof, HVAC, plumbing drives near-term spend",
        neu: "Newer systems; landscaping/HOA rules still matter",
      },
      {
        label: "Warranties",
        resale: "As-is after inspection credits",
        neu: "Builder warranties often cover structure/systems early years",
      },
      {
        label: "Incentives",
        resale: "Seller credits / rate buydowns in negotiation",
        neu: "Builder rate buydowns, closing costs, upgrades — when verified",
      },
      {
        label: "Neighborhood feel",
        resale: "Established trees, street character, known neighbors",
        neu: "New streetscape; amenity package depends on community",
      },
      {
        label: "Negotiation",
        resale: "Price, repairs, timing, contingencies",
        neu: "Upgrades, lot premiums, closing credits more than list cuts",
      },
    ],

    calcEyebrow: "Tools",
    calcTitle: "What will your mortgage cost?",
    calcLead:
      "Adjust the numbers — including an optional tax & insurance estimate. Then get pre-approval help when you’re ready.",
    calcYourEstimate: "Your estimate",
    calcBrowseHomes: "Browse homes",

    rentEyebrow: "Education",
    rentTitle: "Rent vs. buy — calmly",
    rentLead:
      "A simple monthly comparison using our shared mortgage math. This is not financial advice — taxes, HOA, maintenance, and opportunity cost still matter.",
    monthlyRent: "Monthly rent",
    homePrice: "Home price",
    rentVsBuyAboveRent:
      "Buying P&I runs about {amount}/mo above this rent.",
    rentVsBuyAboveBuy:
      "This rent runs about {amount}/mo above estimated P&I.",
    rentVsBuyNote:
      "Add tax, insurance, HOA, and maintenance before you decide. We’ll help you model the full number.",
    continueBuyGuide: "Continue to buy guide",

    teamTitle: "Our Team",
    teamLead:
      "Dedicated professionals committed to finding your perfect home in the world.",
    trustedPartners: "Trusted partners",
    partnersList: "Lender · Inspector · Escrow · Title · Transaction coordination",
    partnersNote:
      "We introduce vetted professionals as needed — no logo wall, no paid placements. Ask us who fits your deal.",

    ctaEyebrow: "Ready When You Are",
    ctaTitle: "Let's Find Your Next Move",
    ctaBody:
      "Whether you're buying or selling in Southern California, Cervantes Realty is ready to put every advantage to work for you.",

    timelineEyebrow: "Cervantes Concierge",
    timelineTitle: "Selling timeline",
    timelineLead:
      "What we handle at each stage — so the transaction feels managed, not mysterious. Timelines vary by market and condition; we won’t promise speed we can’t control.",
    timelineStages: [
      {
        n: "01",
        title: "Consultation & Valuation",
        body: "We walk your goals, pull live comps, and build a pricing strategy for your block — not a Zestimate guess.",
      },
      {
        n: "02",
        title: "Property Preparation",
        body: "Staging guidance, repairs worth doing, and a prep plan so launch day looks intentional — Concierge coordinates the hassle.",
      },
      {
        n: "03",
        title: "Marketing Launch",
        body: "Photography, story-driven copy, and distribution that reaches the right buyer pools — MLS plus our channels.",
      },
      {
        n: "04",
        title: "Offers & Negotiation",
        body: "We read terms as carefully as price. Highest isn’t always best — we protect your net and your timeline.",
      },
      {
        n: "05",
        title: "Escrow & Due Diligence",
        body: "Inspections, appraisal, disclosures, and clear updates so you’re never guessing what day of escrow you’re on.",
      },
      {
        n: "06",
        title: "Closing & Transition",
        body: "Final walkthrough, signing, funding, and keys — then a clean handoff so you can move forward.",
      },
    ],

    valuesEyebrow: "How we work",
    valuesBody:
      "Bilingual guidance · Cervantes Concierge for sellers · Resale you can tour + SoCal’s New Homes to study",

    proofEyebrow: "Proof · pinned Google voices",
    rateChip: "Rate chip",
    thirtyYrEstimate: "30-yr estimate",
    calcLink: "Calculator →",
    caseStudyLink: "Case study →",
    googleReview: "Google review",
    rateLiveLabel: "Live",
    rateLiveTitle: "Today’s mortgage rate",
    rateEstimateBadge: "Site estimate",
    rateMetaLine: "30-yr fixed · As of {date} · Planning estimate",
    rateWeeklyCta: "Get Weekly Email",
    rateWeeklySub: "Email · ~{hours}h reply",

    statusActive: "Active",
    statusPending: "Pending",
    statusClosed: "Closed",

    breadcrumbHome: "Home",
    share: "Share",
    copied: "Copied",
    beds: "Beds",
    baths: "Baths",
    estMoAdjust: "Est. {amount}/mo · Adjust",
    emailBtn: "Email",
    likeThis: "Like this",
    tourBtn: "Tour",

    mortgageEstimate: "Mortgage estimate",
    estimatePayment: "Estimate your payment",
    thirtyYrUpdated: "30-yr · Updated {date}",
    downPayment: "Down payment ({pct}%)",
    interestRate: "Interest rate (%)",
    loanTerm: "Loan term",
    yrSuffix: "yr",
    addTaxIns: "Include property taxes & homeowners insurance",
    estMonthlyTotal: "Estimated monthly total",
    estMonthlyPI: "Estimated monthly P&I",
    perMonth: "/mo",
    loanAmount: "Loan amount",
    totalInterest: "Interest total",
    mortgageDisclaimer:
      "Estimate only — not a lender quote. Special assessments and Mello-Roos may apply.",
    openFullCalc: "Open full calculator →",
    getPreapproval: "Ready? Get pre-approval help →",
    piTaxIns: "P&I {pi} · Tax {tax} · Ins {ins}",
    loanDetails: "Loan details",
    downPaymentLabel: "Down payment",
    siteRateLabel: "Site estimate",
    enterOwnRate: "Enter own",
    editTaxInsHoa: "Edit taxes, insurance & HOA",
    hoaMonthlyLabel: "HOA (monthly)",
    taxRateAnnualLabel: "Tax rate (annual %)",
    insuranceRateAnnualLabel: "Insurance rate (annual %)",
    monthlyPaymentLabel: "Monthly payment",
    atRateTerm: "at {rate}% · {term}-year fixed",
    principalInterest: "Principal & interest",
    propertyTaxes: "Property taxes",
    homeInsurance: "Homeowners insurance",
    payoffDate: "Payoff date",
    getMyRateCta: "Get pre-approval help",
    noCreditImpact: "Strategy call — no credit pull from us",
    yearsWord: "years",
    promoRateLabel: "New homes",
    totalInterestPaid: "Interest total",
    assumptionsLabel: "Assumptions",
    assumeRateShort: "rate",
    assumeTaxShort: "tax",
    assumeHoaShort: "HOA",

    buySteps: [
      {
        n: "01",
        title: "Get pre-approved",
        body: "A real letter beats a guess. We connect you with lenders who close on time.",
      },
      {
        n: "02",
        title: "Know the full monthly",
        body: "Use our calculator for P&I, then layer taxes, insurance, and HOA.",
      },
      {
        n: "03",
        title: "Tour the right homes",
        body: "Enclosed resales you can write on — plus browse-only new construction context.",
      },
      {
        n: "04",
        title: "Offer with strategy",
        body: "Price, contingencies, timing — competitive without reckless overpaying.",
      },
      {
        n: "05",
        title: "Escrow to keys",
        body: "Inspection, appraisal, contingencies, walkthrough — you’re never guessing the day.",
      },
    ],
    buyFaqs: [
      {
        q: "Do I need 20% down?",
        a: "No. FHA can go to 3.5%, many conventional options start at 3–5%. Under 20% usually means PMI — we weigh that against getting into the right home.",
      },
      {
        q: "What’s the supplemental tax surprise?",
        a: "In California, buying often triggers a supplemental tax bill based on the new assessed value. We flag it before you’re shocked at the mailbox.",
      },
      {
        q: "Should I wait for rates to drop?",
        a: "Buyers who are ready often lock when the home is right and refinance later. Timing the bottom costs more people than rate noise.",
      },
      {
        q: "Pre-qualification vs pre-approval?",
        a: "Pre-qual is a napkin estimate. Pre-approval is verified. SoCal sellers ignore napkin math.",
      },
      {
        q: "Can I buy with imperfect credit?",
        a: "Often yes — product depends on score and story. We route you to lenders who actually close those files.",
      },
    ],
    buyerFaq: "Buyer FAQ",
    startBuyConversation: "Start a buy conversation",
    runCalculator: "Run the calculator",
    preferBrowse: "Prefer to browse?",

    sellFaqs: [
      {
        q: "What if I price too high?",
        a: "Overpricing is the #1 reason homes go stale. We price to the block and the current buyer pool — not hope.",
      },
      {
        q: "How long will it take?",
        a: "Depends on pocket and condition. We give a real day-range from live comps, not a generic promise.",
      },
      {
        q: "Is staging worth it?",
        a: "Often yes on vacant or dated homes. We tell you when a $2k stage beats a $20k price cut.",
      },
      {
        q: "Do I have to be at every showing?",
        a: "No — that’s Concierge. Kick your feet up; we run the process and keep you updated.",
      },
    ],
    sellerFaq: "Seller FAQ",
    getConciergeValuation: "Get a Concierge valuation",
    contactTeam: "Contact the team",

    questionnaireTitle: "Tell us what you’re looking for",
    questionnaireBody:
      "Open the live questionnaire — communities, timing, and incentives — then come back here for resale context when you want both paths clear.",
    questionnaireCta: "Start the questionnaire",
    questionnaireFoot: "Opens in a new tab · Hard-refresh if the funnel looks outdated",

    homeViewAll: "View all homes →",
    homeShowcasePopular: "Popular new builds we’re seeing",
    homeBrowseShowcase: "Browse showcase →",
    homeShowcaseNote:
      "Featured for market awareness only. Not Cervantes listings — browse, then contact SoCal’s New Homes for details.",
    homeConciergeBody:
      "Concierge helps you sell your home faster and for more money — with no hassle for you.",
    homeConciergeQuote: "“Sold our home in 6 days above asking.” — Michael S.",
    homeStartSelling: "Start selling",
    homeToolsEyebrow: "Useful, not noisy",
    homeToolsTitle: "Tools for buyers and sellers",
    homeToolCalcTitle: "Mortgage calculator",
    homeToolCalcCopy: "Price, down, rate, tax/ins toggle — see the number.",
    homeToolCompareTitle: "New vs resale",
    homeToolCompareCopy: "Editorial comparison with shared payment math.",
    homeToolSellTitle: "Sell guide",
    homeToolSellCopy: "Six-stage Concierge timeline + seller net.",
    listingLoading: "Loading property…",
    listingNotFound: "Property not found or no longer available.",
    listingWalkthrough: "Walkthrough",

    aboutThisHome: "About this home",
    viewPropertyBrief: "View Property Brief",
    overviewLabel: "Overview",
    propertyTypeLabel: "Property Type",
    mlsIdLabel: "MLS ID",
    statusLabel: "Status",
    lastUpdatedLabel: "Last Updated",
    locationHeading: "Location",
    featuresAmenities: "Features & Amenities",
    interiorFeatures: "Interior Features",
    bedroomsLabel: "Bedrooms",
    bathroomsLabel: "Bathrooms",
    flooringLabel: "Flooring",
    appliancesLabel: "Appliances",
    otherInteriorLabel: "Other Interior Features",
    exteriorFeatures: "Exterior Features",
    storiesLabel: "Stories",
    garageParkingLabel: "Garage & Parking",
    waterSourceLabel: "Water Source",
    airHeatLabel: "Air Conditioning & Heat",
    otherExteriorLabel: "Other Exterior Features",
    locationDetails: "Location Details & Architecture",
    neighborhoodLabel: "Neighborhood",
    architectureLabel: "Architecture Style",
    viewLabel: "View",
    openInMaps: "Open in Google Maps",
    recentlySold: "Recently Sold",
    thisHomeSold: "This home is sold.",
    soldBodySeller:
      "We represented the seller on this {neighborhood} property. Looking for something similar? I'll help you find it.",
    soldBodyBuyer:
      "We represented the buyer on this {neighborhood} property. Looking for something similar? I'll help you find it.",
    getHomeLikeThis: "Get a home like this",
    askAaronArea: "Ask Aaron about this area",
    listingAgent: "Listing Agent",
    emailShort: "Email",
    callShort: "Call",
    paymentForHome: "Payment for this home",
    tabOverview: "Overview",
    tabFeatures: "Features & Amenities",
    tabLocation: "Location",
    askAaron: "Ask Aaron",
    getInTouch: "Get in Touch",
    scheduleATour: "Schedule a Tour",
    decisionNotesTitle: "What to Know About This Home",
    decisionNotesLead:
      "Buyer considerations drawn from this listing’s verified fields — not a substitute for inspection, title, or a tour.",
    dnNeighborhood: "Neighborhood context",
    dnNeighborhoodBody:
      "Located in {neighborhood}. Confirm schools, noise, and street feel on your tour — listing data doesn’t replace a walk of the block.",
    dnLayout: "Layout & architecture",
    dnLayoutBody:
      "{style}{stories}. Note flow between living spaces and whether the plan fits how you actually live.",
    dnParking: "Parking",
    dnParkingBody:
      "{value}. Verify driveway depth, street parking rules, and any HOA vehicle restrictions during your tour.",
    dnClimate: "Climate systems",
    dnClimateBody:
      "{value}. Ask age/service history at inspection — listing descriptions rarely include remaining useful life.",
    dnRoof: "Roof",
    dnRoofBody:
      "{value}. Roof age and remaining life should be confirmed by inspection, not assumed from the listing text.",
    dnFeatures: "Features worth seeing in person",
    dnFeaturesBody:
      "{value}. Photos compress scale — prioritize these on the walkthrough.",
    dnPropertyType: "Property type",
    dnPropertyTypeBody:
      "{value}. Confirm HOA, CC&Rs, and any special assessments with escrow/title if applicable — not always stated on the public listing.",
    dnView: "View / outlook",
    dnViewBody:
      "{value}. Views change with season, neighbors, and future construction — verify from the rooms that matter to you.",
    dnTaxes: "Taxes & ongoing costs",
    dnTaxesBody:
      "Property tax, possible supplemental tax after purchase, insurance, and utilities aren’t fully knowable from the listing alone. We help you estimate before you write.",
    gallerySold: "Sold",
    galleryPending: "Pending",
    galleryForSale: "For Sale",
    cervantesSignature: "Cervantes Signature",
    viewAllPhotos: "View all photos",
    photoGallery: "Photo gallery",
    closeGallery: "Close gallery",
    previousPhoto: "Previous photo",
    nextPhoto: "Next photo",

    requestTour: "Request a Tour",
    tourLead:
      "Pick a window — we’ll confirm by text or email. No fake “booked” screen.",
    tourThisWeek: "This week",
    tourThisWeekend: "This weekend",
    tourNextWeek: "Next week",
    tourMorning: "Morning",
    tourAfternoon: "Afternoon",
    tourEvening: "Evening",
    tourInPerson: "In person",
    tourVideo: "Video",
    timeOfDay: "Time of day",
    fullNamePh: "Full Name",
    emailAddressPh: "Email Address",
    phoneNumberPh: "Phone Number",
    specialRequestsPh: "Special requests or questions...",
    emailRequest: "Email request",
    orBuyForm: "Or continue in the buy form →",
    tourMailSubject: "Tour request — {address}",
    tourMailIntro: "Hi Aaron — tour request for {address}.",
    tourMailWindow: "Window: {date}, {time}, {mode}.",
    tourMailName: "Name: {name}.",
    tourMailEmail: "Email: {email}.",
    tourMailPhone: "Phone: {phone}.",
    tourMailNotes: "Notes: {notes}",

    joinOptionA: "Option A",
    joinOptionATitle: "Independent Brand Agent",
    joinOptionABody:
      "Join Cervantes Realty while building and operating your own social platforms and book of business. You keep your brand voice; you gain team support and shared infrastructure.",
    joinOptionAItems: [
      "Operate your own social media and personal brand",
      "Generate and own your pipeline",
      "Access team systems, culture, and backup",
    ],
    joinOptionB: "Option B",
    joinOptionBTitle: "SoCal’s New Homes Agent",
    joinOptionBBody:
      "Join Cervantes Realty and participate in the SoCal’s New Homes marketing platform — centralized marketing and potential assigned lead opportunities through that collaboration.",
    joinOptionBItems: [
      "Participate in SoCal’s New Homes marketing",
      "Centralized campaigns and brand presence",
      "Potential assigned opportunities via the platform",
    ],
    joinNoHybrid:
      "There is no hybrid path. We don’t advertise guaranteed leads, income, or unapproved commission splits — conversations stay honest.",
    contactToApply: "Contact us to apply",

    aboutTitle: "About Us",
    aboutP1:
      "At Cervantes Realty, we believe that finding your dream home is more than just a transaction—it's a life-changing experience. Our dedication to excellence, integrity, and personalized service ensures that every client feels valued and understood.",
    aboutP2:
      "With years of experience in the luxury real estate market across Southern California, our team is equipped with the knowledge and connections to help you navigate the complexities of buying or selling property. We utilize cutting-edge AI systems and a digital-first approach to provide a seamless, efficient, and modern real estate journey.",
    aboutP3:
      "Whether you are looking to invest, relocate, or find your forever home, Cervantes Realty is your trusted partner. Let us help you find your home in the world.",

    supportTitle: "Support",
    supportLead:
      "We are here to help you with any questions or concerns you may have regarding our services, properties, or your real estate journey.",
    supportNeedHelp: "Need immediate assistance?",
    supportBody:
      "The fastest way to get in touch with our team is through our contact page, where you can direct your inquiry to the right department.",
    supportContactCta: "Go to Contact Page",
    supportReplyNote:
      "Our support team typically responds within 24 hours during regular business days.",

    privacyTitle: "Privacy Policy",
    privacyUpdated: "Last updated: June 2026",
    privacyIntro:
      "At Cervantes Realty, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website or use our services. Please read this privacy policy carefully. If you do not agree with the terms of this privacy policy, please do not access the site.",
    privacyCollectTitle: "Information We Collect",
    privacyCollectBody:
      "We may collect personal identification information from Users in a variety of ways, including, but not limited to, when Users visit our site, fill out a form, and in connection with other activities, services, features, or resources we make available on our Site. Users may be asked for, as appropriate, name, email address, mailing address, phone number.",
    privacyUseTitle: "How We Use Collected Information",
    privacyUseBody:
      "Cervantes Realty may collect and use Users' personal information for the following purposes: to improve customer service, to personalize user experience, to improve our Site, and to send periodic emails regarding updates or relevant real estate opportunities.",
    privacyContact:
      "If you have any questions about this Privacy Policy, the practices of this site, or your dealings with this site, please contact us through our Contact page.",

    termsTitle: "Terms of Service",
    termsUpdated: "Last updated: June 2026",
    termsIntro:
      'Welcome to Cervantes Realty. These Terms of Service ("Terms") govern your access to and use of the Cervantes Realty website, services, and applications (collectively, the "Services"). By accessing or using our Services, you agree to be bound by these Terms.',
    termsAcceptTitle: "1. Acceptance of Terms",
    termsAcceptBody:
      "By using our Services, you agree to these Terms. If you do not agree to these Terms, do not use the Services. We may update these Terms from time to time, and your continued use of the Services constitutes acceptance of those changes.",
    termsDescTitle: "2. Description of Services",
    termsDescBody:
      "Cervantes Realty provides real estate brokerage services, including but not limited to property listings, real estate market information, and related concierge services. Our Services are intended to assist users in buying, selling, and managing real estate properties.",
    termsConductTitle: "3. User Conduct",
    termsConductBody:
      "You agree to use the Services only for lawful purposes. You must not use the Services to transmit any material that is illegal, defamatory, offensive, or otherwise objectionable. You agree not to attempt to gain unauthorized access to any portion of the Services or any systems or networks connected to the Services.",
    termsIpTitle: "4. Intellectual Property",
    termsIpBody:
      "All content, trademarks, service marks, logos, and intellectual property displayed on the Services are the property of Cervantes Realty or their respective owners. You may not use, reproduce, or distribute any content from the Services without our prior written consent.",
    termsDisclaimerTitle: "5. Disclaimer of Warranties",
    termsDisclaimerBody:
      'The Services are provided on an "as-is" and "as available" basis. Cervantes Realty makes no representations or warranties of any kind, express or implied, as to the operation of the Services or the information, content, or materials included therein.',
    termsLiabilityTitle: "6. Limitation of Liability",
    termsLiabilityBody:
      "To the fullest extent permitted by law, Cervantes Realty shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of or related to your use of the Services.",
    termsLawTitle: "7. Governing Law",
    termsLawBody:
      "These Terms shall be governed by and construed in accordance with the laws of the State of California, without regard to its conflict of law principles.",
    termsContactTitle: "8. Contact Information",
    termsContactBody:
      "If you have any questions about these Terms, please contact us through our Contact page.",

    notFoundTitle: "Lost?",
    notFoundBody: "That page isn’t here. Pick a clear next step.",
    notFoundHomes: "Homes",
    notFoundNewHomes: "New homes",
    notFoundContact: "Contact",
    pageNotFoundTitle: "Page not found",
    openingSnh: "Opening SoCal’s New Homes…",
    continueLabel: "Continue",
    caseStudyEyebrow: "Case study",
    storyNotFound: "Story not found.",
    browseHomesLink: "Browse homes",
    emailPrefix: "Email",
    clarityCall: "15-min clarity call",
    footerAdmin: "Admin",

    briefLoading: "Loading brief…",
    briefNotFound: "Listing not found.",
    briefBack: "← Back to listing",
    briefPrint: "Print / Save PDF",
    briefEyebrow: "Cervantes Realty · Property brief",
    briefSize: "Size",
    briefType: "Type",
    briefAbout: "About",
    briefSpecs: "Specifications",
    briefInterior: "Interior",
    briefFlooring: "Flooring",
    briefGarage: "Garage",
    briefNeighborhood: "Neighborhood",
    briefArchitecture: "Architecture",
    briefPaymentEst: "Payment estimate",
    briefPerMoPI: "/mo P&I",
    briefAssumes:
      "Assumes {down}% down · {rate}% · {term}-yr. Estimate only — not a lender quote.",
    briefDisclaimer:
      "Information believed accurate but not guaranteed. Buyers should verify all facts. Cervantes Realty.",

    titleHomes: "Homes — Active & recently closed",
    titleNewHomes: "New construction showcase",
    titleBuy: "Buy guide",
    titleSell: "Sell with Concierge",
    titleContact: "Contact",
    titleJoin: "Join Our Team",
    titleMarkets: "Markets we know",
    titleCompare: "New construction vs resale",
    titleCalculator: "Mortgage calculator",
    titleRentVsBuy: "Rent vs buy",
    titleShowcase: "Showcase",
    titleMarket: "Market",
    titleServiceArea: "Service area",
    titleCaseStudy: "Case study",
    titlePropertyBrief: "Property brief",
    titleAbout: "About Us",
    titleTeam: "Our Team",
    titlePrivacy: "Privacy Policy",
    titleTerms: "Terms of Use",
    titleSupport: "Support",
    titleCityRealEstate: "{city} real estate",

    findACity: "Find a city",
    wholeServiceArea: "Whole service area",
    citiesOnMap: "Cities on the map",
    mapAriaLabel: "Interactive map of Southern California service areas",

    weeklyRateSubject: "Weekly mortgage rate updates",
    weeklyRateBody: "Hi Aaron, please email me weekly mortgage rate updates.",

    showcaseBrowseOnlyBadge: "SoCal’s New Homes · Browse only",
    showcasePhotosAsk: "Photos coming soon — ask SoCal’s New Homes for a private look.",
    cardEstLine: "Est. {amount}/mo · {down}% down · {rate}%",
    mipLabel: "MIP",
    rateUpdatedDate: "Nov 20, 2026",
    sellerNetEyebrow: "Rough seller net",
    sellerNetTitle: "What might you walk away with?",
    sellerNetListPrice: "Expected list price",
    sellerNetCosts: "Est. costs (~{pct}%)",
    sellerNetRough: "Rough net",
    sellerNetNote:
      "Ballpark only — commissions, concessions, repairs, and prorations vary. Concierge runs your real net before you list.",
    badgeRepBuyer: "Represented Buyer",
    badgeRepSeller: "Represented Seller",
    badgeRepingBuyer: "Representing Buyer",
    badgeRepingSeller: "Representing Seller",
    downWord: "down",

    mapLoadsAsYouScroll: "Map loads as you scroll",
    unincorporatedCounty: "Unincorporated {county}",
    openGuide: "Open guide",
    tapACity: "Tap a city",
    pickACity: "Pick a city",
    citiesOnTheMap: "cities on the map",
    noCityOnMap: "No city by that name on the map.",
    openCityGuide: "Open the {name} guide",
    mapCreditSuffix: "Map: OpenFreeMap © OpenMapTiles, OpenStreetMap",
    listingInquirySubject: "Listing inquiry: {address}",
    listingInquiryBody: "Hi Aaron, I'm looking at {address}.",
    listingInquiryBodySold:
      "Hi Aaron, I'm looking at {address} (sold — want something similar).",
    defaultDocTitle: "Find Your Home in the World",
    defaultMetaDesc:
      "Cervantes Realty × SoCal’s New Homes — enclosed resale you can tour, new construction to study, Concierge for sellers.",

    mapZoom: "Map zoom",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",

    exclusiveCollab: "An exclusive collaboration",
  },
  es: {
    langLabel: "EN",
    navHomes: "Casas",
    navNewHomes: "Nuevas",
    navBuy: "Comprar",
    navSell: "Vender",
    navContact: "Contacto",
    heroBrand: "Cervantes Realty",
    heroTitle: "Encuentra tu hogar.",
    heroSub: "Reventa para recorrer. Obra nueva para estudiar.",
    heroEnclosedCta: "Inventario cerrado",
    heroNewCta: "Obra nueva",
    heroExplore: "Explorar",
    doorsEyebrow: "Dos caminos claros",
    doorsTitle: "Nuestros listados, u obra nueva para explorar.",
    enclosedTitle: "Listados de Cervantes Realty",
    enclosedBody:
      "Activas y recién cerradas — dirección completa, tours y siguientes pasos claros.",
    showcaseTitle: "Escaparate de SoCal’s New Homes",
    showcaseBody:
      "Obra nueva para inspirarse — no es inventario de Cervantes.",
    buyTitle: "Comprar, paso a paso",
    buyEyebrow: "Compra con Cervantes",
    buyLead:
      "Guía de lujo con claridad útil — reventa que puedes recorrer y contexto de obra nueva cuando ayuda.",
    sellTitle: "Vende con claridad. Sal con más.",
    sellEyebrow: "Cervantes Concierge",
    sellLead:
      "Relájate. Corremos un proceso pensado para vender con menos estrés para ti.",
    contactTitle: "Contáctanos",
    contactLead:
      "Empieza por el camino que te conviene — guías primero, formularios cuando estés listo.",
    joinTitle: "Únete al equipo",
    joinLead:
      "Dos caminos claros. Sin híbridos. Excelencia, infraestructura compartida y una colaboración exclusiva con SoCal’s New Homes.",
    reply: "Respondemos en",
    hours: "horas",
    marketsEyebrow: "Dónde trabajamos",
    marketsTitle: "Mercados que conocemos",
    marketsBody:
      "Long Beach · Condado de LA · Inland Empire · High Desert — cuatro páginas de mercado con vibe y pagos de ejemplo.",
    marketsCta: "Explorar mercados →",
    wantBuy: "Quiero comprar",
    wantSell: "Quiero vender",
    buyGuide: "Guía de compra",
    sellGuide: "Guía de venta",

    footerCollab:
      "Cervantes Realty colabora con SoCal’s New Homes para ayudar a compradores a entender tanto oportunidades de reventa cerrada como el panorama de obra nueva — con pasos claros en ambos caminos.",
    footerFollow: "Síguenos",
    footerExplore: "Explorar",
    footerCompany: "Empresa",
    footerLegal: "Legal",
    footerSnhIg: "SoCal’s New Homes en Instagram →",
    footerSnhSocial: "+ SoCal’s New Homes en redes",
    footerNewHomes: "Escaparate de nuevas",
    footerMarkets: "Mercados",
    footerCompare: "Nueva vs reventa",
    footerRentVsBuy: "Rentar vs comprar",
    footerCalculator: "Calculadora hipotecaria",
    footerJoin: "Únete al equipo",
    footerCaseStudy: "Caso de estudio",
    footerSellConcierge: "Vender / Concierge",
    footerAbout: "Nosotros",
    footerTeam: "Nuestro equipo",
    footerPrivacy: "Privacidad",
    footerTerms: "Términos",
    footerSupport: "Soporte",
    footerMarketsKnown:
      "Mercados que conocemos: Long Beach · Condado de Los Ángeles · Inland Empire · High Desert",
    footerCopyright: "Copyright 2026. Todos los derechos reservados.",

    homesEyebrow: "Inventario cerrado",
    homesTitle: "Activas y recién cerradas",
    homesLead:
      "Tu libro de reventa Cervantes — recorre lo activo, estudia lo que acabamos de cerrar. El estado va en cada tarjeta.",
    filterAll: "Todas",
    filterActive: "Activas",
    filterClosed: "Cerradas",
    homesLoading: "Cargando listados…",
    homesEmptyActiveTitle: "No hay casas activas ahora",
    homesEmptyActiveBody:
      "Encontraremos la siguiente. Mientras tanto, aquí va prueba reciente — o inicia una conversación de compra.",
    homesStartBuy: "Iniciar conversación de compra",
    homesEmptyClosed: "Aún no hay listados cerrados.",
    homesServiceMap: "Mapa de servicio",
    homesSoCal: "Sur de California",
    homesMarketPages: "Páginas de mercado →",
    homesMapNote:
      "Solo orientación — no es un mapa con pin por cada listado. Usa los filtros arriba y {markets} para perspectiva local.",
    homesMapMarketsLink: "mercados",

    newHomesFromIg: "Desde Instagram",
    newHomesFromIgBody:
      "Bienvenido — explora el escaparate de SoCal’s New Homes. Solo descubrimiento; contacta a SoCal’s New Homes para detalles de comunidad.",
    newHomesTitle: "Escaparate de obra nueva",
    newHomesLead:
      "Patrones comunes de obra nueva de los que hablamos — a propósito generales. No son listados de Cervantes.",
    newHomesBrowseOnly:
      "Solo exploración — no son listados de Cervantes. Contacta a SoCal’s New Homes para detalles.",
    newHomesCompareLink: "Compara nueva vs reventa",
    newHomesOr: "o",
    newHomesBuyLink: "inicia una conversación de compra",
    newHomesFootnote:
      "Cervantes × SoCal’s New Homes — escaparate de descubrimiento, no inventario que listamos.",
    newHomesLoading: "Cargando escaparate…",

    showcaseLoading: "Cargando escaparate…",
    showcaseNotFound: "No se encontró este ítem del escaparate.",
    showcaseBack: "Volver al escaparate",
    showcaseBackShort: "← Escaparate",
    fromPrice: "Desde",
    bedsLabel: "rec.",
    bathsLabel: "baños",
    communitySnapshot: "Resumen de la comunidad",
    labelGeneralArea: "Área general",
    labelPriceRange: "Rango de precio",
    labelBeds: "Recámaras",
    labelBaths: "Baños",
    labelSqft: "Pies cuadrados",
    labelStyle: "Estilo",
    labelHoa: "HOA",
    labelAssessments: "Evaluaciones especiales",
    labelIncentives: "Incentivos del constructor",
    showcaseBadge: "Escaparate · SoCal’s New Homes",
    showcasePriceNote:
      "Precios y disponibilidad se basan en información publicada y pueden cambiar sin aviso.",
    photosComingSoon: "Fotos próximamente",
    contactSnh: "Preguntar a SoCal’s New Homes",
    whyBuyersTitle: "Siguiente paso",
    whyCompareTitle: "Por qué la comparan con reventa",
    notCervantesListing: "SoCal’s New Homes",
    notCervantesBody:
      "Destacado para conciencia de mercado — no es un listado de Cervantes Realty. Pregunta a SoCal’s New Homes por disponibilidad, incentivos y un tour privado. ¿Quieres ayuda estratégica nueva vs reventa? Usa la herramienta de comparación o habla con Cervantes en general.",
    newVsResale: "Nueva vs reventa",
    estPaymentFrom: "Pago est. desde",
    specsBeds: "Rec.",
    specsBaths: "Baños",
    specsFullBaths: "Baños completos",
    specsHalfBaths: "Medios baños",
    specsSqft: "Pies²",
    estPaymentLabel: "Pago est.",

    marketsFourEyebrow: "Cuatro mercados · a propósito",
    marketsLead:
      "No cuarenta y siete páginas de ciudad — cuatro bolsillos claros con vibe, contexto de mediana y un pago de ejemplo.",
    marketNotFound: "Mercado no encontrado.",

    svcEyebrow: "Áreas de servicio",
    svcTitle: "Elige tu ciudad",
    svcTitleEm: "en el mapa.",
    svcLead:
      "Cada ciudad tiene su página con valores de vivienda y un estimado de pago mensual.",
    svcSeeEvery: "Ver todas las áreas →",
    svcPageTitle: "Áreas de servicio",
    svcPageHeading: "135 ciudades SoCal. Un equipo.",
    svcPageLead:
      "Elige tu ciudad en el mapa o búscala. Cada una tiene valores y un estimado de pago mensual.",
    svcDisclaimer:
      "Los valores típicos del mapa son estimados de planeación de índices públicos — no una avalúo. Verifica con comps locales antes de escribir.",
    svcCityLead:
      "¿Comprar o vender en {city}? Te ayudamos a leer la cuadra, el pago y los trade-offs — sin relleno.",
    svcCityNext: "Siguiente paso",
    svcCityBody:
      "Empieza con la forma del pago para el valor típico de esta ciudad, luego hablemos estrategia — tours de reventa, contexto de obra nueva, o ambos.",
    svcCityBuyCta: "Hablar con Cervantes",
    svcCityBrowse: "Ver casas",
    svcCityBack: "← Todas las áreas",
    marketsAll: "Todos los mercados",
    marketsBack: "← Mercados",
    localPerspective: "La perspectiva local",
    contentReviewed: "Contenido revisado",
    talkMarketWithUs: "Hablar de {name} con nosotros",
    samplePayment: "Pago de ejemplo en {name}",

    compareTitle: "Obra nueva vs. reventa",
    compareLead:
      "Una comparación editorial — no un quiz. Ajusta precios de ejemplo para ver la forma del pago con la misma matemática hipotecaria del sitio ({down}% de enganche · {rate}% · {term} años). HOA y Mello-Roos van aparte.",
    sampleResalePrice: "Precio de reventa de ejemplo",
    sampleNewPrice: "Precio desde de obra nueva de ejemplo",
    estPI: "P&I est.",
    compareTopic: "Tema",
    compareResaleCol: "Reventa · Cervantes",
    compareNewCol: "Nueva · lente SoCal’s New Homes",
    compareFoot:
      "Las casas nuevas del escaparate siguen solo exploración — esta herramienta educa; no toma consultas de comunidades de constructores.",
    compareBuyGuide: "Continuar con la guía de compra",
    compareBrowseShowcase: "explorar el escaparate",
    compareRows: [
      {
        label: "Precio de compra",
        resale: "A menudo negociable según comps y condición",
        neu: "Suele fijarlo el constructor por fases; incentivos pueden mover el precio efectivo",
      },
      {
        label: "HOA",
        resale: "Varía — muchas casas independientes no tienen",
        neu: "Común en tractos/townhomes — inclúyelo en el mensual desde temprano",
      },
      {
        label: "Mello-Roos / CFD",
        resale: "Menos común en inventario viejo; igual verifica",
        neu: "Frecuente en comunidades nuevas — puede cambiar materialmente el pago",
      },
      {
        label: "Impuestos prediales",
        resale: "Según valor tasado; suplementario tras la compra",
        neu: "Nueva tasación + posibles impuestos especiales — modela ambos",
      },
      {
        label: "Mantenimiento",
        resale: "Edad de techo, HVAC y plomería define gasto cercano",
        neu: "Sistemas más nuevos; paisajismo/reglas de HOA aún importan",
      },
      {
        label: "Garantías",
        resale: "Tal cual después de créditos de inspección",
        neu: "Garantías del constructor suelen cubrir estructura/sistemas los primeros años",
      },
      {
        label: "Incentivos",
        resale: "Créditos del vendedor / buydowns de tasa en negociación",
        neu: "Buydowns, costos de cierre, upgrades — cuando están verificados",
      },
      {
        label: "Sensación del barrio",
        resale: "Árboles establecidos, carácter de calle, vecinos conocidos",
        neu: "Calle nueva; el paquete de amenidades depende de la comunidad",
      },
      {
        label: "Negociación",
        resale: "Precio, reparaciones, tiempos, contingencias",
        neu: "Upgrades, primas de lote, créditos de cierre más que recortes de lista",
      },
    ],

    calcEyebrow: "Herramientas",
    calcTitle: "¿Cuánto costará tu hipoteca?",
    calcLead:
      "Ajusta los números — incluyendo un estimado opcional de impuestos y seguro. Luego pide ayuda de preaprobación cuando estés listo.",
    calcYourEstimate: "Tu estimado",
    calcBrowseHomes: "Ver casas",

    rentEyebrow: "Educación",
    rentTitle: "Rentar vs. comprar — con calma",
    rentLead:
      "Una comparación mensual simple con nuestra matemática hipotecaria compartida. No es consejo financiero — impuestos, HOA, mantenimiento y costo de oportunidad aún importan.",
    monthlyRent: "Renta mensual",
    homePrice: "Precio de la casa",
    rentVsBuyAboveRent:
      "El P&I de compra corre unos {amount}/mes por encima de esta renta.",
    rentVsBuyAboveBuy:
      "Esta renta corre unos {amount}/mes por encima del P&I estimado.",
    rentVsBuyNote:
      "Suma impuestos, seguro, HOA y mantenimiento antes de decidir. Te ayudamos a modelar el número completo.",
    continueBuyGuide: "Continuar a la guía de compra",

    teamTitle: "Nuestro equipo",
    teamLead:
      "Profesionales dedicados a encontrar tu hogar perfecto en el mundo.",
    trustedPartners: "Socios de confianza",
    partnersList:
      "Prestamista · Inspector · Escrow · Título · Coordinación de transacción",
    partnersNote:
      "Presentamos profesionales verificados según haga falta — sin muro de logos ni colocaciones pagadas. Pregúntanos quién encaja en tu trato.",

    ctaEyebrow: "Listos cuando tú lo estés",
    ctaTitle: "Encontremos tu próximo paso",
    ctaBody:
      "Ya sea que compres o vendas en el Sur de California, Cervantes Realty está listo para poner cada ventaja a tu favor.",

    timelineEyebrow: "Cervantes Concierge",
    timelineTitle: "Línea de tiempo de venta",
    timelineLead:
      "Qué manejamos en cada etapa — para que la transacción se sienta gestionada, no misteriosa. Los tiempos varían por mercado y condición; no prometemos velocidad que no controlamos.",
    timelineStages: [
      {
        n: "01",
        title: "Consulta y valuación",
        body: "Recorremos tus metas, sacamos comps en vivo y armamos estrategia de precio para tu cuadra — no un Zestimate.",
      },
      {
        n: "02",
        title: "Preparación de la propiedad",
        body: "Guía de staging, reparaciones que valen la pena y un plan para que el lanzamiento se vea intencional — Concierge coordina el lío.",
      },
      {
        n: "03",
        title: "Lanzamiento de marketing",
        body: "Fotografía, copy con historia y distribución que llega a los pools correctos — MLS más nuestros canales.",
      },
      {
        n: "04",
        title: "Ofertas y negociación",
        body: "Leemos términos con el mismo cuidado que el precio. Lo más alto no siempre es lo mejor — protegemos tu neto y tu timeline.",
      },
      {
        n: "05",
        title: "Escrow y due diligence",
        body: "Inspecciones, avalúo, disclosures y updates claros para que nunca adivines en qué día de escrow estás.",
      },
      {
        n: "06",
        title: "Cierre y transición",
        body: "Walkthrough final, firma, fondeo y llaves — luego un handoff limpio para que sigas adelante.",
      },
    ],

    valuesEyebrow: "Cómo trabajamos",
    valuesBody:
      "Guía bilingüe · Cervantes Concierge para vendedores · Reventa que puedes recorrer + SoCal’s New Homes para estudiar",

    proofEyebrow: "Prueba · voces de Google fijadas",
    rateChip: "Tasa de referencia",
    thirtyYrEstimate: "estimado a 30 años",
    calcLink: "Calculadora →",
    caseStudyLink: "Caso de estudio →",
    googleReview: "Reseña de Google",
    rateLiveLabel: "En vivo",
    rateLiveTitle: "Tasa hipotecaria de hoy",
    rateEstimateBadge: "Estimado del sitio",
    rateMetaLine: "Fija a 30 años · Al {date} · Estimado de planeación",
    rateWeeklyCta: "Recibe un correo semanal",
    rateWeeklySub: "Correo · ~{hours}h respuesta",

    statusActive: "Activa",
    statusPending: "Pendiente",
    statusClosed: "Cerrada",

    breadcrumbHome: "Inicio",
    share: "Compartir",
    copied: "Copiado",
    beds: "Rec.",
    baths: "Baños",
    estMoAdjust: "Est. {amount}/mes · Ajustar",
    emailBtn: "Correo",
    likeThis: "Como esta",
    tourBtn: "Tour",

    mortgageEstimate: "Estimado hipotecario",
    estimatePayment: "Estima tu pago",
    thirtyYrUpdated: "30 años · Actualizado {date}",
    downPayment: "Enganche ({pct}%)",
    interestRate: "Tasa de interés (%)",
    loanTerm: "Plazo del préstamo",
    yrSuffix: "años",
    addTaxIns: "Incluir impuestos prediales y seguro de vivienda",
    estMonthlyTotal: "Total mensual estimado",
    estMonthlyPI: "P&I mensual estimado",
    perMonth: "/mes",
    loanAmount: "Préstamo",
    totalInterest: "Interés total",
    mortgageDisclaimer:
      "Solo estimado — no es cotización de prestamista. Pueden aplicar evaluaciones especiales y Mello-Roos.",
    openFullCalc: "Abrir calculadora completa →",
    getPreapproval: "¿Listo? Ayuda de preaprobación →",
    piTaxIns: "P&I {pi} · Imp. {tax} · Seg. {ins}",
    loanDetails: "Detalles del préstamo",
    downPaymentLabel: "Enganche",
    siteRateLabel: "Estimado del sitio",
    enterOwnRate: "Ingresar propia",
    editTaxInsHoa: "Editar impuestos, seguro y HOA",
    hoaMonthlyLabel: "HOA (mensual)",
    taxRateAnnualLabel: "Tasa de impuesto (anual %)",
    insuranceRateAnnualLabel: "Tasa de seguro (anual %)",
    monthlyPaymentLabel: "Pago mensual",
    atRateTerm: "a {rate}% · fija a {term} años",
    principalInterest: "Capital e interés",
    propertyTaxes: "Impuestos prediales",
    homeInsurance: "Seguro de vivienda",
    payoffDate: "Liquidación",
    getMyRateCta: "Ayuda de preaprobación",
    noCreditImpact: "Llamada de estrategia — sin revisar tu crédito",
    yearsWord: "años",
    promoRateLabel: "Obra nueva",
    totalInterestPaid: "Interés total",
    assumptionsLabel: "Supuestos",
    assumeRateShort: "tasa",
    assumeTaxShort: "imp.",
    assumeHoaShort: "HOA",

    buySteps: [
      {
        n: "01",
        title: "Obtén preaprobación",
        body: "Una carta real vence a una adivinanza. Te conectamos con prestamistas que cierran a tiempo.",
      },
      {
        n: "02",
        title: "Conoce el mensual completo",
        body: "Usa nuestra calculadora para P&I, luego suma impuestos, seguro y HOA.",
      },
      {
        n: "03",
        title: "Recorre las casas correctas",
        body: "Reventas cerradas en las que puedes ofertar — más contexto de obra nueva solo para explorar.",
      },
      {
        n: "04",
        title: "Oferta con estrategia",
        body: "Precio, contingencias, tiempos — competitivo sin pagar de más a ciegas.",
      },
      {
        n: "05",
        title: "De escrow a llaves",
        body: "Inspección, avalúo, contingencias, walkthrough — nunca adivinas el día.",
      },
    ],
    buyFaqs: [
      {
        q: "¿Necesito 20% de enganche?",
        a: "No. FHA puede ir a 3.5%; muchas opciones convencionales empiezan en 3–5%. Menos de 20% suele significar PMI — lo sopesamos frente a entrar a la casa correcta.",
      },
      {
        q: "¿Qué es la sorpresa del impuesto suplementario?",
        a: "En California, comprar suele disparar un impuesto suplementario según el nuevo valor tasado. Lo señalamos antes de que te llegue por correo.",
      },
      {
        q: "¿Debo esperar a que bajen las tasas?",
        a: "Quienes están listos a menudo aseguran cuando la casa es la correcta y refinancian después. Esperar el fondo le cuesta a más gente que el ruido de tasas.",
      },
      {
        q: "¿Precalificación vs preaprobación?",
        a: "Precalificación es un estimado en servilleta. Preaprobación está verificada. Los vendedores de SoCal ignoran la matemática de servilleta.",
      },
      {
        q: "¿Puedo comprar con crédito imperfecto?",
        a: "A menudo sí — el producto depende del score y la historia. Te encaminamos a prestamistas que sí cierran esos expedientes.",
      },
    ],
    buyerFaq: "Preguntas del comprador",
    startBuyConversation: "Iniciar conversación de compra",
    runCalculator: "Usar la calculadora",
    preferBrowse: "¿Prefieres explorar?",

    sellFaqs: [
      {
        q: "¿Y si pongo el precio demasiado alto?",
        a: "Sobreprecio es la razón #1 de que las casas se estanquen. Precificamos a la cuadra y al pool actual de compradores — no a la esperanza.",
      },
      {
        q: "¿Cuánto tardará?",
        a: "Depende del bolsillo y la condición. Damos un rango real de días con comps en vivo, no una promesa genérica.",
      },
      {
        q: "¿Vale la pena el staging?",
        a: "A menudo sí en casas vacías o desactualizadas. Te decimos cuándo un staging de $2k gana a un corte de $20k.",
      },
      {
        q: "¿Tengo que estar en cada showing?",
        a: "No — eso es Concierge. Relájate; corremos el proceso y te mantenemos al día.",
      },
    ],
    sellerFaq: "Preguntas del vendedor",
    getConciergeValuation: "Obtener valuación Concierge",
    contactTeam: "Contactar al equipo",

    questionnaireTitle: "Cuéntanos qué buscas",
    questionnaireBody:
      "Abre el cuestionario en vivo — comunidades, tiempos e incentivos — y vuelve aquí por contexto de reventa cuando quieras ambos caminos claros.",
    questionnaireCta: "Empezar el cuestionario",
    questionnaireFoot:
      "Se abre en una pestaña nueva · Recarga forzada si el formulario se ve desactualizado",

    homeViewAll: "Ver todas las casas →",
    homeShowcasePopular: "Obra nueva popular que estamos viendo",
    homeBrowseShowcase: "Ver escaparate →",
    homeShowcaseNote:
      "Solo para contexto de mercado. No son listados de Cervantes — sin consultas en estos productos.",
    homeConciergeBody:
      "Concierge te ayuda a vender más rápido y por más dinero — sin complicaciones para ti.",
    homeConciergeQuote:
      "“Vendimos en 6 días por encima del asking.” — Michael S.",
    homeStartSelling: "Empezar a vender",
    homeToolsEyebrow: "Útil, no ruidoso",
    homeToolsTitle: "Herramientas para compradores y vendedores",
    homeToolCalcTitle: "Calculadora hipotecaria",
    homeToolCalcCopy: "Precio, enganche, tasa, impuestos/seguro — ve el número.",
    homeToolCompareTitle: "Nueva vs reventa",
    homeToolCompareCopy: "Comparación editorial con la misma matemática de pago.",
    homeToolSellTitle: "Guía de venta",
    homeToolSellCopy: "Timeline Concierge de seis etapas + neto del vendedor.",
    listingLoading: "Cargando propiedad…",
    listingNotFound: "Propiedad no encontrada o ya no disponible.",
    listingWalkthrough: "Recorrido",

    aboutThisHome: "Sobre esta casa",
    viewPropertyBrief: "Ver resumen de la propiedad",
    overviewLabel: "Resumen",
    propertyTypeLabel: "Tipo de propiedad",
    mlsIdLabel: "MLS ID",
    statusLabel: "Estado",
    lastUpdatedLabel: "Última actualización",
    locationHeading: "Ubicación",
    featuresAmenities: "Características y amenidades",
    interiorFeatures: "Características interiores",
    bedroomsLabel: "Recámaras",
    bathroomsLabel: "Baños",
    flooringLabel: "Pisos",
    appliancesLabel: "Electrodomésticos",
    otherInteriorLabel: "Otras características interiores",
    exteriorFeatures: "Características exteriores",
    storiesLabel: "Niveles",
    garageParkingLabel: "Garage y estacionamiento",
    waterSourceLabel: "Fuente de agua",
    airHeatLabel: "Aire acondicionado y calefacción",
    otherExteriorLabel: "Otras características exteriores",
    locationDetails: "Detalles de ubicación y arquitectura",
    neighborhoodLabel: "Vecindario",
    architectureLabel: "Estilo arquitectónico",
    viewLabel: "Vista",
    openInMaps: "Abrir en Google Maps",
    recentlySold: "Recién vendida",
    thisHomeSold: "Esta casa ya se vendió.",
    soldBodySeller:
      "Representamos al vendedor en esta propiedad de {neighborhood}. ¿Buscas algo similar? Te ayudo a encontrarlo.",
    soldBodyBuyer:
      "Representamos al comprador en esta propiedad de {neighborhood}. ¿Buscas algo similar? Te ayudo a encontrarlo.",
    getHomeLikeThis: "Consigue una casa como esta",
    askAaronArea: "Pregúntale a Aaron sobre esta zona",
    listingAgent: "Agente listador",
    emailShort: "Email",
    callShort: "Llamar",
    paymentForHome: "Pago de esta casa",
    tabOverview: "Resumen",
    tabFeatures: "Características y amenidades",
    tabLocation: "Ubicación",
    askAaron: "Preguntar a Aaron",
    getInTouch: "Contactar",
    scheduleATour: "Agendar un tour",
    decisionNotesTitle: "Qué saber de esta casa",
    decisionNotesLead:
      "Consideraciones para compradores según campos verificados del listado — no sustituye inspección, título ni un recorrido.",
    dnNeighborhood: "Contexto del vecindario",
    dnNeighborhoodBody:
      "Ubicada en {neighborhood}. Confirma escuelas, ruido y la sensación de la calle en tu tour — los datos del listado no reemplazan caminar la cuadra.",
    dnLayout: "Distribución y arquitectura",
    dnLayoutBody:
      "{style}{stories}. Observa el flujo entre espacios y si el plano encaja con cómo vives realmente.",
    dnParking: "Estacionamiento",
    dnParkingBody:
      "{value}. Verifica profundidad de entrada, reglas de estacionamiento en calle y restricciones de vehículos del HOA en el tour.",
    dnClimate: "Sistemas de clima",
    dnClimateBody:
      "{value}. Pregunta edad e historial de servicio en la inspección — las descripciones rara vez incluyen vida útil restante.",
    dnRoof: "Techo",
    dnRoofBody:
      "{value}. La edad y vida restante del techo se confirman con inspección, no se asumen del texto del listado.",
    dnFeatures: "Características para ver en persona",
    dnFeaturesBody:
      "{value}. Las fotos comprimen la escala — priorízalas en el walkthrough.",
    dnPropertyType: "Tipo de propiedad",
    dnPropertyTypeBody:
      "{value}. Confirma HOA, CC&Rs y cualquier assessment especial con escrow/título si aplica — no siempre aparece en el listado público.",
    dnView: "Vista / panorama",
    dnViewBody:
      "{value}. Las vistas cambian con la estación, vecinos y construcción futura — verifícalas desde las habitaciones que te importan.",
    dnTaxes: "Impuestos y costos continuos",
    dnTaxesBody:
      "Impuesto predial, posible impuesto suplementario tras la compra, seguro y servicios no se conocen por completo solo con el listado. Te ayudamos a estimar antes de ofertar.",
    gallerySold: "Vendida",
    galleryPending: "Pendiente",
    galleryForSale: "En venta",
    cervantesSignature: "Firma Cervantes",
    viewAllPhotos: "Ver todas las fotos",
    photoGallery: "Galería de fotos",
    closeGallery: "Cerrar galería",
    previousPhoto: "Foto anterior",
    nextPhoto: "Foto siguiente",

    requestTour: "Solicitar un tour",
    tourLead:
      "Elige una ventana — confirmamos por texto o email. Sin pantalla falsa de “reservado”.",
    tourThisWeek: "Esta semana",
    tourThisWeekend: "Este fin de semana",
    tourNextWeek: "La próxima semana",
    tourMorning: "Mañana",
    tourAfternoon: "Tarde",
    tourEvening: "Noche",
    tourInPerson: "En persona",
    tourVideo: "Video",
    timeOfDay: "Hora del día",
    fullNamePh: "Nombre completo",
    emailAddressPh: "Correo electrónico",
    phoneNumberPh: "Teléfono",
    specialRequestsPh: "Pedidos especiales o preguntas...",
    emailRequest: "Enviar solicitud",
    orBuyForm: "O continúa en el formulario de compra →",
    tourMailSubject: "Solicitud de tour — {address}",
    tourMailIntro: "Hola Aaron — solicitud de tour para {address}.",
    tourMailWindow: "Ventana: {date}, {time}, {mode}.",
    tourMailName: "Nombre: {name}.",
    tourMailEmail: "Email: {email}.",
    tourMailPhone: "Teléfono: {phone}.",
    tourMailNotes: "Notas: {notes}",

    joinOptionA: "Opción A",
    joinOptionATitle: "Agente de marca independiente",
    joinOptionABody:
      "Únete a Cervantes Realty mientras construyes y operas tus propias plataformas sociales y cartera. Conservas tu voz de marca; ganas apoyo del equipo e infraestructura compartida.",
    joinOptionAItems: [
      "Opera tus propias redes y marca personal",
      "Genera y posee tu propio pipeline",
      "Accede a sistemas, cultura y respaldo del equipo",
    ],
    joinOptionB: "Opción B",
    joinOptionBTitle: "Agente de SoCal’s New Homes",
    joinOptionBBody:
      "Únete a Cervantes Realty y participa en la plataforma de marketing de SoCal’s New Homes — marketing centralizado y posibles oportunidades asignadas a través de esa colaboración.",
    joinOptionBItems: [
      "Participa en el marketing de SoCal’s New Homes",
      "Campañas centralizadas y presencia de marca",
      "Posibles oportunidades asignadas vía la plataforma",
    ],
    joinNoHybrid:
      "No hay camino híbrido. No anunciamos leads garantizados, ingresos ni splits de comisión no aprobados — las conversaciones son honestas.",
    contactToApply: "Contáctanos para aplicar",

    aboutTitle: "Sobre nosotros",
    aboutP1:
      "En Cervantes Realty creemos que encontrar la casa de tus sueños es más que una transacción: es una experiencia que cambia la vida. Nuestra dedicación a la excelencia, la integridad y el servicio personalizado asegura que cada cliente se sienta valorado y comprendido.",
    aboutP2:
      "Con años de experiencia en el mercado de lujo en el Sur de California, nuestro equipo tiene el conocimiento y las conexiones para ayudarte a navegar la compra o venta de una propiedad. Usamos sistemas de IA y un enfoque digital para ofrecer un proceso moderno, eficiente y sin fricción.",
    aboutP3:
      "Ya sea que busques invertir, mudarte o encontrar tu hogar para siempre, Cervantes Realty es tu socio de confianza. Déjanos ayudarte a encontrar tu hogar en el mundo.",

    supportTitle: "Soporte",
    supportLead:
      "Estamos aquí para ayudarte con cualquier pregunta o inquietud sobre nuestros servicios, propiedades o tu camino inmobiliario.",
    supportNeedHelp: "¿Necesitas ayuda inmediata?",
    supportBody:
      "La forma más rápida de contactar a nuestro equipo es por la página de contacto, donde puedes dirigir tu consulta al área correcta.",
    supportContactCta: "Ir a Contacto",
    supportReplyNote:
      "Nuestro equipo de soporte suele responder en 24 horas en días hábiles.",

    privacyTitle: "Política de privacidad",
    privacyUpdated: "Última actualización: junio 2026",
    privacyIntro:
      "En Cervantes Realty nos tomamos tu privacidad en serio. Esta Política de privacidad explica cómo recopilamos, usamos, divulgamos y protegemos tu información cuando visitas nuestro sitio web o usas nuestros servicios. Léela con cuidado. Si no estás de acuerdo con sus términos, no accedas al sitio.",
    privacyCollectTitle: "Información que recopilamos",
    privacyCollectBody:
      "Podemos recopilar información de identificación personal de los usuarios de varias formas, incluyendo, entre otras, cuando visitan nuestro sitio, llenan un formulario y en relación con otras actividades, servicios, funciones o recursos que ofrecemos. Se puede pedir, según corresponda, nombre, email, dirección postal y teléfono.",
    privacyUseTitle: "Cómo usamos la información recopilada",
    privacyUseBody:
      "Cervantes Realty puede recopilar y usar la información personal de los usuarios para: mejorar el servicio al cliente, personalizar la experiencia, mejorar nuestro sitio y enviar emails periódicos sobre actualizaciones u oportunidades inmobiliarias relevantes.",
    privacyContact:
      "Si tienes preguntas sobre esta Política de privacidad, las prácticas de este sitio o tu relación con él, contáctanos a través de nuestra página de Contacto.",

    termsTitle: "Términos de servicio",
    termsUpdated: "Última actualización: junio 2026",
    termsIntro:
      'Bienvenido a Cervantes Realty. Estos Términos de servicio ("Términos") rigen tu acceso y uso del sitio web, servicios y aplicaciones de Cervantes Realty (en conjunto, los "Servicios"). Al acceder o usar nuestros Servicios, aceptas quedar vinculado por estos Términos.',
    termsAcceptTitle: "1. Aceptación de los términos",
    termsAcceptBody:
      "Al usar nuestros Servicios, aceptas estos Términos. Si no estás de acuerdo, no uses los Servicios. Podemos actualizar estos Términos de vez en cuando; el uso continuo constituye aceptación de esos cambios.",
    termsDescTitle: "2. Descripción de los servicios",
    termsDescBody:
      "Cervantes Realty ofrece servicios de corretaje inmobiliario, incluyendo listados, información de mercado y servicios Concierge relacionados. Nuestros Servicios buscan ayudar a comprar, vender y gestionar propiedades.",
    termsConductTitle: "3. Conducta del usuario",
    termsConductBody:
      "Aceptas usar los Servicios solo con fines legales. No debes transmitir material ilegal, difamatorio, ofensivo u objetable. Aceptas no intentar obtener acceso no autorizado a ninguna parte de los Servicios ni a sistemas o redes conectados.",
    termsIpTitle: "4. Propiedad intelectual",
    termsIpBody:
      "Todo el contenido, marcas, logos y propiedad intelectual mostrados en los Servicios son de Cervantes Realty o de sus respectivos dueños. No puedes usar, reproducir ni distribuir contenido sin nuestro consentimiento previo por escrito.",
    termsDisclaimerTitle: "5. Renuncia de garantías",
    termsDisclaimerBody:
      'Los Servicios se ofrecen "tal cual" y "según disponibilidad". Cervantes Realty no hace representaciones ni garantías de ningún tipo, expresas o implícitas, sobre el funcionamiento de los Servicios o la información, contenido o materiales incluidos.',
    termsLiabilityTitle: "6. Limitación de responsabilidad",
    termsLiabilityBody:
      "En la máxima medida permitida por la ley, Cervantes Realty no será responsable por daños indirectos, incidentales, especiales, consecuentes o punitivos derivados de o relacionados con tu uso de los Servicios.",
    termsLawTitle: "7. Ley aplicable",
    termsLawBody:
      "Estos Términos se rigen e interpretan conforme a las leyes del Estado de California, sin consideración a sus principios de conflicto de leyes.",
    termsContactTitle: "8. Información de contacto",
    termsContactBody:
      "Si tienes preguntas sobre estos Términos, contáctanos a través de nuestra página de Contacto.",

    notFoundTitle: "¿Te perdiste?",
    notFoundBody: "Esa página no está aquí. Elige un siguiente paso claro.",
    notFoundHomes: "Casas",
    notFoundNewHomes: "Nuevas",
    notFoundContact: "Contacto",
    pageNotFoundTitle: "Página no encontrada",
    openingSnh: "Abriendo SoCal’s New Homes…",
    continueLabel: "Continuar",
    caseStudyEyebrow: "Caso de estudio",
    storyNotFound: "Historia no encontrada.",
    browseHomesLink: "Ver casas",
    emailPrefix: "Email",
    clarityCall: "Llamada de claridad de 15 min",
    footerAdmin: "Admin",

    briefLoading: "Cargando resumen…",
    briefNotFound: "Listado no encontrado.",
    briefBack: "← Volver al listado",
    briefPrint: "Imprimir / Guardar PDF",
    briefEyebrow: "Cervantes Realty · Resumen de propiedad",
    briefSize: "Tamaño",
    briefType: "Tipo",
    briefAbout: "Acerca de",
    briefSpecs: "Especificaciones",
    briefInterior: "Interior",
    briefFlooring: "Pisos",
    briefGarage: "Garage",
    briefNeighborhood: "Vecindario",
    briefArchitecture: "Arquitectura",
    briefPaymentEst: "Estimado de pago",
    briefPerMoPI: "/mes P&I",
    briefAssumes:
      "Asume {down}% de enganche · {rate}% · {term} años. Solo estimado — no es cotización de prestamista.",
    briefDisclaimer:
      "Información creída precisa pero no garantizada. Los compradores deben verificar todos los datos. Cervantes Realty.",

    titleHomes: "Casas — Activas y recién cerradas",
    titleNewHomes: "Escaparate de obra nueva",
    titleBuy: "Guía de compra",
    titleSell: "Vende con Concierge",
    titleContact: "Contacto",
    titleJoin: "Únete al equipo",
    titleMarkets: "Mercados que conocemos",
    titleCompare: "Obra nueva vs reventa",
    titleCalculator: "Calculadora hipotecaria",
    titleRentVsBuy: "Rentar vs comprar",
    titleShowcase: "Escaparate",
    titleMarket: "Mercado",
    titleServiceArea: "Área de servicio",
    titleCaseStudy: "Caso de estudio",
    titlePropertyBrief: "Resumen de propiedad",
    titleAbout: "Sobre nosotros",
    titleTeam: "Nuestro equipo",
    titlePrivacy: "Política de privacidad",
    titleTerms: "Términos de uso",
    titleSupport: "Soporte",
    titleCityRealEstate: "Bienes raíces en {city}",

    findACity: "Buscar una ciudad",
    wholeServiceArea: "Toda el área de servicio",
    citiesOnMap: "Ciudades en el mapa",
    mapAriaLabel: "Mapa interactivo de áreas de servicio del Sur de California",

    weeklyRateSubject: "Actualizaciones semanales de tasa hipotecaria",
    weeklyRateBody:
      "Hola Aaron, por favor envíame actualizaciones semanales de la tasa hipotecaria.",

    showcaseBrowseOnlyBadge: "SoCal’s New Homes · Solo explorar",
    showcasePhotosAsk: "Fotos pronto — pregunta a SoCal’s New Homes por una vista privada.",
    cardEstLine: "Est. {amount}/mes · {down}% enganche · {rate}%",
    mipLabel: "MIP",
    rateUpdatedDate: "20 nov 2026",
    sellerNetEyebrow: "Neto aproximado del vendedor",
    sellerNetTitle: "¿Con cuánto podrías salir?",
    sellerNetListPrice: "Precio de lista esperado",
    sellerNetCosts: "Costos est. (~{pct}%)",
    sellerNetRough: "Neto aproximado",
    sellerNetNote:
      "Solo aproximado — comisiones, concesiones, reparaciones y prorrateos varían. Concierge calcula tu neto real antes de listar.",
    badgeRepBuyer: "Representó al comprador",
    badgeRepSeller: "Representó al vendedor",
    badgeRepingBuyer: "Representando al comprador",
    badgeRepingSeller: "Representando al vendedor",
    downWord: "enganche",

    mapLoadsAsYouScroll: "El mapa carga al hacer scroll",
    unincorporatedCounty: "No incorporado · {county}",
    openGuide: "Abrir guía",
    tapACity: "Toca una ciudad",
    pickACity: "Elige una ciudad",
    citiesOnTheMap: "ciudades en el mapa",
    noCityOnMap: "No hay una ciudad con ese nombre en el mapa.",
    openCityGuide: "Abrir la guía de {name}",
    mapCreditSuffix: "Mapa: OpenFreeMap © OpenMapTiles, OpenStreetMap",
    listingInquirySubject: "Consulta de listado: {address}",
    listingInquiryBody: "Hola Aaron, estoy viendo {address}.",
    listingInquiryBodySold:
      "Hola Aaron, estoy viendo {address} (vendida — busco algo similar).",
    defaultDocTitle: "Encuentra tu hogar en el mundo",
    defaultMetaDesc:
      "Cervantes Realty × SoCal’s New Homes — reventa cerrada para recorrer, obra nueva para estudiar, Concierge para vendedores.",

    mapZoom: "Zoom del mapa",
    zoomIn: "Acercar",
    zoomOut: "Alejar",

    exclusiveCollab: "Una colaboración exclusiva",
  },
};

type I18nCtx = {
  lang: Lang;
  t: Strings;
  toggle: () => void;
  setLang: (l: Lang) => void;
};

const Ctx = createContext<I18nCtx | null>(null);

function readStoredLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "es" || v === "en") return v;
  } catch {
    /* ignore */
  }
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() =>
    typeof window === "undefined" ? "en" : readStoredLang(),
  );

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18nCtx>(
    () => ({
      lang,
      t: STRINGS[lang],
      setLang,
      toggle: () => setLang(lang === "en" ? "es" : "en"),
    }),
    [lang],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLang requires LanguageProvider");
  return ctx;
}

export function LangToggle({ className = "" }: { className?: string }) {
  const { t, toggle, lang } = useLang();
  return (
    <button
      type="button"
      onClick={toggle}
      className={`text-[10px] font-bold uppercase tracking-widest border border-gray-300 px-2.5 py-1 hover:border-[#c9a84c] transition-colors ${className}`}
      aria-label={lang === "en" ? "Switch to Spanish" : "Cambiar a inglés"}
    >
      {t.langLabel}
    </button>
  );
}

/** Replace `{key}` placeholders in a string template. */
export function fill(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] != null ? String(vars[key]) : `{${key}}`,
  );
}
