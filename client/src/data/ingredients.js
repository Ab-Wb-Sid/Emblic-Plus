// Ingredient content for the Ingredients page and the home-page highlights.
// To change which four show on the home page, flip `featured: true` below.
// short + line are what the Ingredients page rows show; name, tagline and the rest appear in the detail panel.
// evidence: "human" = human study exists · "lab" = lab / animal / hair-fibre research · "traditional" = traditional use, little direct research

// The sections of the Ingredients page. Rows follow the order of the INGREDIENTS list below.
export const GROUPS = [
  { id: "oils", title: "Oils", categories: ["oils"], image: "/images/ing-group-oils.webp" },
  { id: "leaves-flowers", title: "Leaves and flowers", categories: ["leaves", "flowers"], image: "/images/ing-group-leaves.webp" },
  { id: "seeds", title: "Seeds", categories: ["seeds"], image: "/images/ing-group-seeds.webp", wide: true },
  { id: "herbs-roots", title: "Herbs and roots", categories: ["herbs"], image: "/images/ing-group-herbs.webp" },
];

export const EVIDENCE = {
  human: { label: "Studied in people", hint: "At least one study in people" },
  lab: { label: "Lab tested", hint: "Lab, animal or hair-fibre tests" },
  traditional: { label: "Traditional use", hint: "Long traditional use, little direct research" },
};

const PMC_OILS = { label: "Hair Oils: Indigenous Knowledge Revisited (Int J Trichology, 2022)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9231528/" };
const REVIEW_HERBS = { label: "Selected Traditional Herbs for Alopecia and Hair Health (J Nat Remedies, 2026)", url: "https://informaticsjournals.com/api/article/6b03311ce3933ba0459045af/pdf" };

export const INGREDIENTS = [
  // ───────────── OILS ─────────────
  {
    slug: "coconut-oil", name: "Coconut Oil", category: "oils", botanical: "Cocos nucifera",
    short: "Coconut", line: "The best-studied oil for protecting the hair shaft.",
    tagline: "The best-studied oil for protecting the hair shaft.",
    benefits: ["Reduces protein loss from hair when used before washing", "Lauric acid penetrates the shaft", "Natural shine and softness"],
    about: "Coconut oil is mostly lauric acid, a small straight-chain fatty acid with a high affinity for hair protein. In a controlled study of mineral, sunflower and coconut oils, coconut oil was the only one that significantly reduced protein loss in both damaged and undamaged hair.",
    evidence: "lab",
    note: "The study was carried out by researchers at Marico, a coconut-oil company, and measured damage to hair fibres rather than hair growth.",
    sources: [
      { label: "Rele & Mohile, Mineral, sunflower and coconut oil on hair damage (J Cosmet Sci, 2003)", url: "https://pubmed.ncbi.nlm.nih.gov/12715094/" },
      PMC_OILS,
    ],
  },
  {
    slug: "pumpkin-oil", name: "Pumpkin Oil", category: "oils", botanical: "Cucurbita pepo",
    short: "Pumpkin", line: "One of the few oils with a placebo-controlled hair trial.",
    tagline: "One of the few oils with a placebo-controlled hair trial.",
    benefits: ["Phytosterols that may block 5-alpha reductase", "Rich in zinc and fatty acids", "Trial: +40% hair count vs +10% on placebo"],
    about: "In a 24-week double-blind trial of 76 men with mild to moderate pattern hair loss, those taking 400 mg of pumpkin seed oil daily gained about 40% in hair count versus about 10% on placebo. A separate mouse study found topical pumpkin seed oil helped counter testosterone-induced hair loss.",
    evidence: "human",
    note: "The human trial used oral capsules in men with androgenetic alopecia. Topical results in people have not been established.",
    sources: [
      { label: "Cho et al., Pumpkin seed oil and hair growth in men (Evid Based Complement Alternat Med, 2014)", url: "https://pubmed.ncbi.nlm.nih.gov/24864154/" },
      { label: "Hajhashemi et al., Topical pumpkin seed oil in a mouse model (2019)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6823528" },
    ],
  },
  {
    slug: "almond-oil", name: "Almond Oil", category: "oils", botanical: "Prunus amygdalus",
    short: "Almond", line: "Light and rich in vitamin E. Softens dry hair.",
    tagline: "A light, vitamin E-rich oil that softens dry hair.",
    benefits: ["Softens and moisturises dry hair", "Adds elasticity by filling gaps between cuticle cells", "Supplies vitamin E"],
    about: "Almond oil is rich in oleic and linoleic acids and vitamin E. In hair-care reviews it is described as an emollient that smooths the cuticle, improves softness and elasticity, and in lab work has shown protection against UV-induced damage.",
    evidence: "lab",
    note: "Unlike coconut oil, almond oil has not been shown to reduce protein loss because it does not penetrate the hair shaft well. It works mainly as a conditioner.",
    sources: [PMC_OILS],
  },
  {
    slug: "mustard-oil", name: "Cold Pressed Mustard Oil", category: "oils", botanical: "Brassica species",
    short: "Mustard, cold pressed", line: "A warming oil, traditional for scalp massage.",
    tagline: "A warming, traditional scalp-massage oil.",
    benefits: ["Antioxidant fatty acids and vitamin E", "Lab tests show it limits fungal growth on hair", "Coats strands against dryness"],
    about: "Cold pressed mustard oil (sarson ka tel) has been used for scalp massage across South Asia for generations. It contains oleic, linoleic and erucic acids, tocopherols and carotenoids. Lab studies report broad antimicrobial activity and reduced fungal penetration of hair.",
    evidence: "lab",
    note: "In the same lab comparison it was less effective against hair fungus than coconut or amla oil. Used here as a traditional base, not as a stand-alone treatment.",
    sources: [PMC_OILS],
  },
  {
    slug: "sesame-oil", name: "Sesame Oil", category: "oils", botanical: "Sesamum indicum",
    short: "Sesame", line: "Rich in lignans and prized in traditional hair oiling.",
    tagline: "Lignan-rich oil prized in traditional hair oiling.",
    benefits: ["Sesamin and sesamol are antioxidants", "Anti-inflammatory lignans", "Forms a protective coat on the hair shaft"],
    about: "Sesame (til) oil is a classic base for Ayurvedic and Unani hair oils. Its lignans (sesamin, sesamolin, sesaminol) are naturally stable antioxidants, and the oil is reported to moisturise the scalp and coat hair against damage.",
    evidence: "traditional",
    note: "Claims that sesame oil grows hair come mainly from traditional use; controlled hair-growth trials are lacking.",
    sources: [PMC_OILS],
  },
  {
    slug: "jojoba-oil", name: "Jojoba Oil", category: "oils", botanical: "Simmondsia chinensis",
    short: "Jojoba", line: "A liquid wax very close to the scalp’s own sebum.",
    tagline: "A liquid wax that closely resembles the scalp's own sebum.",
    benefits: ["Mimics natural sebum, so it feels light", "Conditions without heavy greasiness", "Anti-inflammatory properties in lab work"],
    about: "Jojoba oil is about 98% wax esters rather than triglycerides, which makes it chemically similar to human sebum. Reviews describe it as moisturising, anti-inflammatory and widely used in conditioners and scalp products.",
    evidence: "lab",
    note: "Most of the evidence is lab-based or from skin studies; there are few trials on hair growth.",
    sources: [
      { label: "Jojoba Oil: An Updated Comprehensive Review (Polymers, 2021)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8197201" },
      { label: "Jojoba in dermatology: a succinct review (G Ital Dermatol Venereol, 2013)", url: "https://pubmed.ncbi.nlm.nih.gov/24442052/" },
    ],
  },
  {
    slug: "coriander-oil", name: "Coriander Oil", category: "oils", botanical: "Coriandrum sativum",
    short: "Coriander", line: "Fragrant, with antioxidant plant compounds.",
    tagline: "A fragrant botanical oil with antioxidant and antimicrobial properties.",
    benefits: ["Antioxidant plant compounds", "Antimicrobial linalool", "Early lab data on the hair growth phase"],
    about: "Coriander is best known as a spice, but its seed oil is rich in linalool and other aromatic compounds with antioxidant and antibacterial properties. A patent describes lab data suggesting coriander extract may extend the hair growth phase by encouraging follicle cell proliferation.",
    evidence: "lab",
    note: "Research on coriander and hair is very limited and early-stage. The patent source is not peer-reviewed, so treat this as potential, not proof.",
    sources: [{ label: "US Patent 6,139,852: coriander extract as hair growth phase extender", url: "https://patents.google.com/patent/US6139852" }],
  },
  {
    slug: "vitamin-e-oil", name: "Vitamin E Oil", category: "oils", botanical: "Tocopherols and tocotrienols",
    short: "Vitamin E", line: "An antioxidant that also helps keep the oils fresh.",
    tagline: "An antioxidant that helps protect scalp and oils from oxidation.",
    benefits: ["Fights oxidative stress linked to hair loss", "Helps keep oils fresh", "Oral tocotrienol trial: more hairs counted"],
    about: "Vitamin E is a family of fat-soluble antioxidants. Oxidative stress is associated with hair loss, and in an 8-month randomised trial of 38 volunteers, those taking 100 mg of mixed tocotrienols daily had a 34.5% increase in hair count versus 0.1% on placebo.",
    evidence: "human",
    note: "That trial used a capsule taken by mouth. It does not prove that vitamin E applied to the scalp has the same effect.",
    sources: [{ label: "Beoy et al., Tocotrienol supplementation and hair growth (Trop Life Sci Res, 2010)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3819075" }],
  },
  {
    slug: "black-seed-oil", home: "Thymoquinone-rich oil that soothes the scalp.", name: "Black Seed Oil", category: "oils", botanical: "Nigella sativa", icon: "fa-circle-dot", featured: true,
    short: "Black seed oil", line: "Rich in thymoquinone, traditionally used to soothe the scalp.",
    tagline: "Thymoquinone-rich oil traditionally used to soothe the scalp.",
    benefits: ["Soothes scalp irritation", "Antioxidant and antimicrobial in lab tests", "Small trial: denser, thicker hair in shedding"],
    about: "Pressed from the seeds of Nigella sativa (kalonji), black seed oil contains thymoquinone, a compound studied for antioxidant, anti-inflammatory and antimicrobial effects. In a small 2013 placebo-controlled pilot, 20 women with stress-related shedding (telogen effluvium) used a 0.5% black seed lotion daily for 3 months and showed improved hair density and thickness compared with placebo.",
    evidence: "human",
    note: "That trial was small and looked at telogen effluvium, not pattern baldness, so it is encouraging rather than conclusive.",
    sources: [
      { label: "Rossi et al., Telogen Effluvium pilot study (J Cosmet Dermatol Sci Appl, 2013)", url: "https://doi.org/10.4236/jcdsa.2013.33A1002" },
      { label: "Healthline: black seed oil for hair", url: "https://www.healthline.com/health/black-seed-oil-for-hair" },
    ],
  },
  {
    slug: "castor-oil", home: "Thick, moisturising oil that softens dry strands.", name: "Castor Oil", category: "oils", botanical: "Ricinus communis", featured: true,
    short: "Castor oil", line: "A thick, moisturising oil that softens dry strands.",
    tagline: "A thick, moisturising oil that coats and softens strands.",
    benefits: ["Ricinoleic acid moisturises hair and scalp", "Antifungal and antimicrobial in lab tests", "Thick texture helps coat dry, brittle hair"],
    about: "Castor oil is mostly ricinoleic acid. It is valued as a heavy emollient that seals in moisture and may help protect the scalp against microbes. A computer-based (in silico) study suggested ricinoleic acid could act on the prostaglandin pathway linked to hair loss.",
    evidence: "traditional",
    note: "Popular claims about faster hair growth rest on traditional use and early lab work. No clinical trial in these sources proves castor oil makes hair grow.",
    sources: [
      PMC_OILS,
      { label: "Systematic review: coconut, castor and argan oils on hair (J Drugs Dermatol, 2022)", url: "https://jddonline.com/articles/dermatology/S1545961622P0751X" },
    ],
  },

  // ───────────── LEAVES ─────────────
  {
    slug: "neem-leaves", name: "Neem Leaves", category: "leaves", botanical: "Azadirachta indica",
    short: "Neem", line: "Traditionally used for a scaly, itchy scalp.",
    tagline: "A time-honoured scalp purifier.",
    benefits: ["Antifungal and antibacterial activity", "Traditionally used for scaly, itchy scalp", "Anti-inflammatory and antioxidant compounds"],
    about: "Neem leaf and oil have been used in Indian and Pakistani households for scalp problems. Lab studies show activity against dermatophytes, Candida and many bacteria, and dermatology reviews describe neem leaf paste and oil being used for scaly scalp.",
    evidence: "lab",
    note: "Neem supports scalp hygiene; it has not been shown to regrow hair.",
    sources: [
      { label: "Neem in dermatology practice (Indian Dermatol Online J)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8906293" },
      { label: "The Antimicrobial Potential of the Neem Tree (Front Pharmacol, 2022)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9195866" },
    ],
  },
  {
    slug: "mehendi-leaves", name: "Mehendi Leaves (Henna)", category: "leaves", botanical: "Lawsonia inermis",
    short: "Mehendi", line: "Henna, the classic natural conditioner and tint.",
    tagline: "The classic natural conditioner and tint.",
    benefits: ["Lawsone binds to hair for natural colour and body", "Antifungal and antibacterial in lab tests", "Traditionally used for scalp and dandruff care"],
    about: "Henna leaves contain lawsone, a red-orange pigment used for centuries to colour and condition hair. Reviews report antioxidant, antibacterial and antifungal activity, including activity against Malassezia, a yeast linked to dandruff.",
    evidence: "lab",
    note: "Pure henna is generally well tolerated on the skin, but products sold as \"black henna\" often contain para-phenylenediamine (PPD) and can cause severe reactions. Emblic Plus uses leaves only.",
    sources: [
      { label: "Therapeutic potential of Lawsonia inermis (Naunyn-Schmiedeberg's Arch Pharmacol, 2024)", url: "https://pubmed.ncbi.nlm.nih.gov/38010396/" },
      { label: "Henna beyond skin arts: literature review (J Pak Assoc Dermatol, 2016)", url: "https://applications.emro.who.int/imemrf/J_Pak_Assoc_Dermatol/J_Pak_Assoc_Dermatol_2016_26_1_58_65.pdf" },
    ],
  },
  {
    slug: "curry-leaves", name: "Curry Leaves", category: "leaves", botanical: "Murraya koenigii",
    short: "Curry leaves", line: "Boiled into hair tonics here for generations.",
    tagline: "A South Asian kitchen leaf boiled into hair tonics for generations.",
    benefits: ["Carbazole alkaloids with antioxidant action", "Traditionally cooked in coconut oil as a hair tonic", "Antimicrobial leaf oil"],
    about: "Curry leaves are rich in carbazole alkaloids, flavonoids and phenolics. Traditional practice boils fresh leaves in coconut oil to make a dark tonic for hair, and lab studies report antioxidant and antimicrobial effects.",
    evidence: "traditional",
    note: "We found no clinical trials of curry leaf on hair growth or greying; the benefits listed are traditional and laboratory findings.",
    sources: [{ label: "Medicinal Profile of Murraya koenigii (Antioxidants, 2020)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7070712" }],
  },
  {
    slug: "lemon-leaves", name: "Lemon Leaves", category: "leaves", botanical: "Citrus limon",
    short: "Lemon leaves", line: "Aromatic citrus leaves with antifungal oils.",
    tagline: "Aromatic citrus leaves with antifungal oils.",
    benefits: ["Fresh citrus aroma", "Leaf oil showed antifungal activity in lab tests", "Source of antioxidant flavonoids"],
    about: "Lemon leaf oil contains limonene, neral, geranial and related aromatic compounds. In one lab study, lemon leaf essential oil slowed the growth of fungi more strongly than oil from the peel.",
    evidence: "traditional",
    note: "That study used laboratory fungal cultures, not scalp yeast, and we found no direct research on lemon leaves and hair. Included for its traditional use and fragrance.",
    sources: [{ label: "Lemon leaf and peel essential oils, antifungal activity (Front Plant Sci, 2022)", url: "https://doi.org/10.3389/fpls.2022.898846" }],
  },
  {
    slug: "hibiscus-leaves", name: "Hibiscus Leaves", category: "leaves", botanical: "Hibiscus rosa-sinensis",
    short: "Hibiscus leaves", line: "The more potent part of the plant in hair studies.",
    tagline: "The more potent part of the hibiscus plant in hair studies.",
    benefits: ["Leaf extract promoted hair growth in rats", "Mucilage conditions and detangles", "Traditionally used against dandruff"],
    about: "In a classic 2003 study, extracts of hibiscus leaves and flowers were applied to rats and to cultured follicles. The leaf extract promoted hair growth more strongly than the flower extract in both the rat and the cultured-follicle tests.",
    evidence: "lab",
    note: "Results come from rat and cell-culture experiments, not human trials.",
    sources: [
      { label: "Adhirajan et al., Hair growth potential of Hibiscus rosa-sinensis (J Ethnopharmacol, 2003)", url: "https://pubmed.ncbi.nlm.nih.gov/12963149/" },
      REVIEW_HERBS,
    ],
  },
  {
    slug: "rosemary-leaves", home: "A favourite herb for scalp care, studied for hair density.", name: "Rosemary Leaves", category: "leaves", botanical: "Rosmarinus officinalis", featured: true,
    short: "Rosemary", line: "A favourite herb for scalp care, studied for hair density.",
    tagline: "Today's most talked-about hair herb, with a real clinical trial behind it.",
    benefits: ["May improve scalp microcirculation", "Antioxidant and anti-inflammatory", "Trial: hair count rose over 6 months"],
    about: "In a 6-month randomised trial of 100 people with androgenetic alopecia, rosemary oil and 2% minoxidil both increased hair count at the 6-month mark, with no significant difference between them, and rosemary users reported less scalp itching. Lab work also suggests rosemary compounds may inhibit 5-alpha reductase.",
    evidence: "human",
    note: "Independent reviewers point out that the comparison was against 2% minoxidil (weaker than the 5% dose usually recommended) and had no placebo group. Rosemary can cause contact allergy in some people.",
    sources: [
      { label: "Panahi et al., Rosemary oil vs minoxidil 2% (Skinmed, 2015)", url: "https://pubmed.ncbi.nlm.nih.gov/25842469/" },
      { label: "Natural alternatives for androgenetic alopecia, with emphasis on rosemary oil (2024)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11549889" },
      { label: "Critical reading of the rosemary trial (Lab Muffin)", url: "https://labmuffin.com/does-rosemary-oil-work-for-hair-growth-the-science/" },
    ],
  },

  // ───────────── FLOWERS ─────────────
  {
    slug: "hibiscus-flowers", name: "Hibiscus Flowers", category: "flowers", botanical: "Hibiscus rosa-sinensis",
    short: "Hibiscus flowers", line: "Gurhal blooms that hydrate and soften.",
    tagline: "Gurhal blooms rich in mucilage and anthocyanins.",
    benefits: ["Mucilage hydrates and softens", "Flavonoids and anthocyanins are antioxidants", "Traditionally used to condition hair and calm dandruff"],
    about: "Hibiscus flowers contain mucilage, amino acids, vitamin C and anthocyanin pigments. Rat studies found that flower extract supported hair growth, and traditional hair oils infuse the blooms in coconut or sesame oil.",
    evidence: "lab",
    note: "In the 2003 comparison the leaf extract was more potent than the flower extract. The flowers are included mainly for conditioning and tradition.",
    sources: [
      { label: "Adhirajan et al., Hair growth potential of Hibiscus rosa-sinensis (J Ethnopharmacol, 2003)", url: "https://pubmed.ncbi.nlm.nih.gov/12963149/" },
      REVIEW_HERBS,
    ],
  },

  // ───────────── SEEDS ─────────────
  {
    slug: "fenugreek-seeds", name: "Fenugreek Seeds", category: "seeds", botanical: "Trigonella foenum-graecum",
    short: "Fenugreek", line: "Methi seeds, a staple of home hair masks.",
    tagline: "Methi seeds, a staple of home hair masks.",
    benefits: ["Protein and lecithin that soften and strengthen strands", "Antifungal activity against dandruff yeast in lab tests", "Small study: fuller hair reported with oral extract"],
    about: "Fenugreek seeds contain protein, saponins such as diosgenin, flavonoids and lecithin. A small 2006 study reported that most people taking fenugreek extract capsules for 6 months saw improved hair volume and thickness, and lab studies show antifungal activity.",
    evidence: "human",
    note: "The human evidence is limited, was oral rather than topical, and relied partly on self-reported results. Fenugreek is best seen as a conditioning and scalp-care ingredient.",
    sources: [
      { label: "Healthline: fenugreek for hair", url: "https://www.healthline.com/nutrition/fenugreek-for-hair" },
      { label: "A review on ethnobotanical and therapeutic uses of fenugreek (J Evid Based Complementary Altern Med, 2016)", url: "https://pubmed.ncbi.nlm.nih.gov/25922446/" },
      PMC_OILS,
    ],
  },
  {
    slug: "black-onion-seeds", name: "Black Onion Seeds", category: "seeds", botanical: "Nigella sativa",
    short: "Black onion seeds", line: "Kalonji, the whole seed behind black seed oil.",
    tagline: "Kalonji: the whole seed behind black seed oil.",
    benefits: ["Source of thymoquinone", "Antioxidant and antifungal in lab tests", "Traditionally used for scalp health"],
    about: "Black onion seeds (kalonji) are the seeds of Nigella sativa, the same plant that yields black seed oil. Infusing the whole seed adds its fragrance and antioxidant compounds. See Black Seed Oil for the clinical findings on this plant.",
    evidence: "human",
    note: "The small human trial used a 0.5% black seed lotion, not whole seeds.",
    sources: [
      { label: "Rossi et al., Telogen Effluvium pilot study (2013)", url: "https://doi.org/10.4236/jcdsa.2013.33A1002" },
      { label: "Healthline: black seed oil for hair", url: "https://www.healthline.com/health/black-seed-oil-for-hair" },
    ],
  },
  {
    slug: "black-cumin", name: "Black Cumin (Kala Zeera)", category: "seeds", botanical: "Bunium persicum",
    short: "Kala zeera", line: "A rare Himalayan spice, different from kalonji.",
    tagline: "A rare Himalayan spice, different from kalonji.",
    benefits: ["Cuminaldehyde and terpenes with antioxidant action", "Antimicrobial essential oil", "Traditional Unani and Persian use"],
    about: "Kala zeera (Bunium persicum, also called black caraway) grows in the Himalayas and Central Asia and is not the same plant as kalonji. Reviews describe antioxidant, anti-inflammatory and antimicrobial properties in its seeds and essential oil.",
    evidence: "traditional",
    note: "We found no studies of kala zeera on hair, so its role here rests on traditional use and general antioxidant research.",
    sources: [
      { label: "Critical review of Bunium persicum (Explor Drug Sci, 2025)", url: "https://doi.org/10.37349/eds.2025.100893" },
      { label: "Bunium persicum: ethnopharmacology and biological activities (Trad Integr Med, 2020)", url: "https://doi.org/10.18502/tim.v5i3.4322" },
    ],
  },

  // ───────────── HERBS & ROOTS ─────────────
  {
    slug: "reetha", name: "Reetha", category: "herbs", botanical: "Sapindus mukorossi",
    short: "Reetha", line: "Soapnut, a gentle natural cleanser.",
    tagline: "Soapnut, nature's own gentle cleanser.",
    benefits: ["Saponins cleanse without harsh sulfates", "Traditionally used against dandruff", "Leaves hair soft and manageable"],
    about: "Reetha fruit is rich in saponins that foam in water and lift oil and dirt. It has been used as a hair wash for centuries and appears in herbal shampoos for its cleansing and mild anti-dandruff properties.",
    evidence: "traditional",
    note: "Evidence is mostly about cleansing power and formulation; it has not been shown to regrow hair. Keep it out of your eyes.",
    sources: [
      { label: "Tropical plants in shampoo formulations (review, 2023)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10685248/" },
      { label: "Pharmacological effects of Sapindus mukorossi (Rev Inst Med Trop Sao Paulo, 2012)", url: "https://www.doi.org/10.1590/S0036-46652012000500007" },
    ],
  },
  {
    slug: "shikakai", name: "Shikakai", category: "herbs", botanical: "Acacia concinna",
    short: "Shikakai", line: "Cleans without stripping, and adds volume.",
    tagline: "The \"fruit for hair\", a mild natural cleanser.",
    benefits: ["Gentle saponins cleanse without stripping", "Conditions and adds volume", "Traditional anti-dandruff use"],
    about: "Shikakai pods have been used in South Asia as a gentle hair wash for centuries. Their saponins act as a mild surfactant that cleans while leaving natural oils largely intact, and the pods are often paired with reetha and amla.",
    evidence: "traditional",
    note: "Support comes from traditional use and formulation studies, not clinical hair-growth trials.",
    sources: [{ label: "Tropical plants in shampoo formulations (review, 2023)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10685248/" }],
  },
  {
    slug: "ratanjot", name: "Ratanjot (Alkanet)", category: "herbs", botanical: "Alkanna tinctoria",
    short: "Ratanjot", line: "A red root that gives oils a natural tint.",
    tagline: "A red root infused in oils for tint and scalp care.",
    benefits: ["Alkannin and shikonin pigments with anti-inflammatory action", "Gives oils a natural red tint", "Lab data on follicle cell growth"],
    about: "Ratanjot root has been macerated in coconut or sesame oil across the Middle East and South Asia. Its naphthoquinone pigments (alkannin and shikonin) are reported to be antioxidant and anti-inflammatory and to stimulate dermal papilla cell growth in lab studies.",
    evidence: "lab",
    note: "Evidence comes from cell and animal work and traditional use. Its pigment can stain light-coloured fabric.",
    sources: [REVIEW_HERBS],
  },
  {
    slug: "baal-char", name: "Baal Char (Jatamansi)", category: "herbs", botanical: "Nardostachys jatamansi",
    short: "Baal char", line: "A Himalayan root used in Ayurvedic hair oils.",
    tagline: "Spikenard: a Himalayan root used in Ayurvedic hair oils.",
    benefits: ["Compounds that promoted hair growth in rats", "Antioxidant, calming traditional herb", "Used for strengthening hair and delaying greying"],
    about: "Baal char (also sold as jatamansi or spikenard) is the aromatic rhizome of a Himalayan herb. In a 2011 rat study, a hexane extract and its isolated terpenoids (nardin and jatamansic acid) shortened the time to hair regrowth, though less than minoxidil.",
    evidence: "lab",
    note: "Animal data only. The plant is endangered in the wild and listed under CITES Appendix II, so responsible sourcing matters.",
    sources: [
      { label: "Gottumukkala et al., Hair growth studies on Nardostachys jatamansi (Pharmacogn Mag, 2011)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3113354/" },
      REVIEW_HERBS,
    ],
  },
  {
    slug: "khas", name: "Khas (Vetiver)", category: "herbs", botanical: "Chrysopogon zizanioides",
    short: "Khas", line: "Vetiver root, cooling and earthy.",
    tagline: "Cooling vetiver root, loved for its earthy fragrance.",
    benefits: ["Antioxidant and anti-inflammatory root compounds", "Traditionally cooling and soothing for the scalp", "Astringent, helps balance excess oil"],
    about: "Khas (khus) root is used in South Asian hair oils and herbal washes for its cooling effect and distinctive scent. Reviews report antioxidant, anti-inflammatory and antimicrobial activity from vetiver root extract and oil.",
    evidence: "traditional",
    note: "Claims about vetiver and hair growth are traditional; we did not find clinical trials on hair.",
    sources: [
      { label: "Chrysopogon zizanioides (Vetiver): comprehensive review (Biomolecules, 2025)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12467945" },
      REVIEW_HERBS,
    ],
  },
  {
    slug: "amla", home: "Vitamin C-rich fruit that nourishes scalp and hair.", name: "Amla", category: "herbs", botanical: "Phyllanthus emblica", featured: true,
    short: "Amla", line: "Vitamin C-rich fruit, and the namesake of Emblic Plus.",
    tagline: "Indian gooseberry: the namesake of Emblic Plus.",
    benefits: ["One of the richest natural sources of vitamin C", "Antioxidant tannins such as emblicanin", "Lab and early clinical work on hair growth"],
    about: "Amla is the fruit that gives Emblic Plus its name. It is rich in vitamin C and polyphenols. In a randomised trial, women with female pattern hair loss who took an amla syrup showed an increase in the proportion of hairs in the growth phase. In lab tests, amla extract was among the stronger plant inhibitors of 5-alpha reductase.",
    evidence: "human",
    note: "The clinical trial used an oral syrup, and the authors called for further studies. Topical amla oil is supported mainly by traditional use and lab data.",
    sources: [
      { label: "Amla syrup and female androgenetic alopecia: RCT (J Ethnopharmacol, 2024)", url: "https://pubmed.ncbi.nlm.nih.gov/37487962/" },
      { label: "5-alpha reductase inhibition by Thai plants incl. Phyllanthus emblica (J Ethnopharmacol, 2012)", url: "https://pubmed.ncbi.nlm.nih.gov/22178180/" },
      PMC_OILS,
    ],
  },
];

// How many ingredients the recipe has in all, as printed on the box: the ones listed above plus the secret ones.
export const TOTAL = "35+";

// Edit this block to change the secret-ingredients band at the end of the page.
export const SECRET = {
  title: "Plus the secret ingredients of our recipe.",
  text: `Emblic Plus has ${TOTAL} ingredients in all, every one natural. We name ${INGREDIENTS.length} of them here and keep the rest to ourselves.`,
};

// image file names differ from slugs for three ingredients
const IMG_FILE = { "baal-char": "balchar", "hibiscus-flowers": "hibiscus-flower", khas: "khus" };
export const imageFor = (ing) => `/images/ingredients/${IMG_FILE[ing.slug] || ing.slug}.webp`;

const HOME_ORDER = ["amla", "rosemary-leaves", "black-seed-oil", "castor-oil"];
export const FEATURED = INGREDIENTS.filter((i) => i.featured).sort((a, b) => HOME_ORDER.indexOf(a.slug) - HOME_ORDER.indexOf(b.slug));
