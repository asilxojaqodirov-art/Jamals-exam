// Large Bluebook-style multi-level question bank for Jamals International Academy
// Reading, Writing, and Math across Foundation, Bootcamp, Pre-SAT, and Advanced SAT

export const BUILTIN_BANK = [
  // ================= READING (16 questions) =================
  {
    id: 'R-101', sec: 'Reading', module: 1, level: 'PRE-SAT', topic: 'Vocabulary in Context',
    passage: 'Although the botanist expected the desert shrub to wither during the prolonged drought, the plant proved remarkably resilient, sending roots deeper into the aquifer.',
    q: 'As used in the text, what does "resilient" most nearly mean?',
    opts: ['Fragile', 'Adaptable and tough', 'Ornamental', 'Short-lived'], a: 1,
    explanation: 'The shrub survived a prolonged drought by adapting its roots, showing toughness and adaptability.'
  },
  {
    id: 'R-102', sec: 'Reading', module: 1, level: 'PRE-SAT', topic: 'Main Idea',
    passage: 'Urban streets lined with mature trees consistently record lower afternoon surface temperatures than treeless streets, reducing cooling energy demand in nearby buildings.',
    q: 'Which choice best states the main idea of the text?',
    opts: ['Tree-lined streets increase traffic congestion.', 'Mature urban trees help cool streets and lower building energy use.', 'Treeless streets require more frequent repaving.', 'Afternoon temperatures are identical across all neighborhoods.'], a: 1,
    explanation: 'The passage directly links mature street trees to lower surface temperatures and reduced cooling energy demand.'
  },
  {
    id: 'R-103', sec: 'Reading', module: 1, level: 'PRE-SAT', topic: 'Inference',
    passage: 'Before 1920, astronomers assumed the Milky Way encompassed the entire universe. Edwin Hubble’s measurements of Cepheid variables in Andromeda revealed distances far beyond our galaxy.',
    q: 'Based on the text, what did Hubble’s measurements demonstrate?',
    opts: ['Cepheid variables exist only inside the Milky Way.', 'The universe extends far beyond the Milky Way.', 'Andromeda is closer to Earth than the Sun.', 'Telescopes before 1920 were completely unusable.'], a: 1,
    explanation: 'Measuring distances far beyond our galaxy disproved the assumption that the Milky Way was the entire universe.'
  },
  {
    id: 'R-104', sec: 'Reading', module: 1, level: 'FOUNDATION', topic: 'Detail',
    passage: 'Sea otters wrap themselves in kelp fronds before sleeping so ocean currents do not carry them away from their feeding grounds.',
    q: 'Why do sea otters wrap themselves in kelp?',
    opts: ['To hide from eagles', 'To keep from drifting away while sleeping', 'To warm up in winter', 'To digest shellfish faster'], a: 1,
    explanation: 'The text states they wrap in kelp so currents do not carry them away.'
  },
  {
    id: 'R-105', sec: 'Reading', module: 1, level: 'BOOTCAMP', topic: 'Author Purpose',
    passage: 'While critics dismissed the 19th-century composer’s symphonies as overly complex, modern musicologists praise her daring harmonic shifts as ahead of their time.',
    q: 'What is the primary purpose of the sentence?',
    opts: ['To contrast past criticism with modern appreciation', 'To explain how to tune an orchestra', 'To argue that modern symphonies lack harmony', 'To list every symphony written in the 1800s'], a: 0,
    explanation: 'It contrasts 19th-century critics’ dismissal with modern praise.'
  },
  {
    id: 'R-106', sec: 'Reading', module: 1, level: 'ADVANCED', topic: 'Evidence',
    passage: 'Historian Amina Patel argues that medieval Samarkand thrived not merely as a transit stop, but as a manufacturing hub for high-grade rag paper exported across Eurasia.',
    q: 'Which finding would most directly support Patel’s argument?',
    opts: ['Traveler diaries praising Samarkand’s inns', 'Archaeological remains of water-powered paper mills and export ledgers in Samarkand', 'Coins from Rome found in coastal Spain', 'Poetry written in 18th-century London'], a: 1,
    explanation: 'Paper mills and export ledgers directly prove local manufacturing and export.'
  },
  {
    id: 'R-107', sec: 'Reading', module: 2, level: 'PRE-SAT', topic: 'Vocabulary in Context',
    passage: 'The committee’s report was intentionally terse, omitting anecdotes so policymakers could grasp the budget shortfall in under two minutes.',
    q: 'As used in the text, "terse" most nearly means:',
    opts: ['Brief and direct', 'Hostile', 'Confusing', 'Overly decorative'], a: 0,
    explanation: 'Omitting anecdotes for a 2-minute read indicates brevity and directness.'
  },
  {
    id: 'R-108', sec: 'Reading', module: 2, level: 'PRE-SAT', topic: 'Function of Sentence',
    passage: 'Honeybees communicate flower locations through a waggle dance. However, cloudy skies can obscure the Sun’s position they use as a compass. In such conditions, bees rely on polarized light patterns invisible to humans.',
    q: 'What function does the second sentence serve?',
    opts: ['It introduces a challenge that the third sentence resolves.', 'It contradicts the claim that honeybees dance.', 'It describes how humans navigate without a compass.', 'It concludes the passage with an unrelated fact.'], a: 0,
    explanation: 'Cloudy skies create a navigation problem, and the next sentence explains how bees solve it.'
  },
  {
    id: 'R-109', sec: 'Reading', module: 2, level: 'ADVANCED', topic: 'Data Interpretation',
    passage: 'A 2024 trial tested soil moisture retention: Plot A (bare soil) lost 42% moisture in 7 days; Plot B (straw mulch) lost 14%; Plot C (compost + mulch) lost 9%.',
    q: 'Which conclusion is best supported by the trial data?',
    opts: ['Bare soil retains the most water.', 'Adding compost with mulch yielded the lowest moisture loss.', 'Straw mulch increased evaporation.', 'All three plots lost identical amounts of moisture.'], a: 1,
    explanation: 'Plot C lost only 9%, the lowest of all three plots.'
  },
  {
    id: 'R-110', sec: 'Reading', module: 2, level: 'BOOTCAMP', topic: 'Vocabulary',
    passage: 'Ephemeral desert wildflowers bloom for only a few days after rare spring rains before dropping seeds and vanishing.',
    q: 'Which word is closest in meaning to "ephemeral"?',
    opts: ['Permanent', 'Short-lived', 'Poisonous', 'Underground'], a: 1,
    explanation: 'Blooming for only a few days defines short-lived.'
  },
  {
    id: 'R-111', sec: 'Reading', module: 2, level: 'FOUNDATION', topic: 'Inference',
    passage: 'When the library extended its evening hours until 10 PM, student attendance after 6 PM tripled within a single month.',
    q: 'What can be inferred from the passage?',
    opts: ['Students preferred studying at home.', 'Many students wanted to use the library in the evening.', 'The library closed on weekends.', 'Book prices increased that month.'], a: 1,
    explanation: 'Tripling attendance after 6 PM indicates strong demand for evening study hours.'
  },
  {
    id: 'R-112', sec: 'Reading', module: 2, level: 'ADVANCED', topic: 'Claim Evaluation',
    passage: 'Economist Lee argues that high-speed rail reduces short-haul air traffic only when city-center stations save at least 45 minutes over airport security and transit.',
    q: 'Under Lee’s claim, which rail line is most likely to reduce air travel?',
    opts: ['A line whose station is 40 km outside the city', 'A downtown-to-downtown line that is 60 minutes faster door-to-door than flying', 'A freight-only rail line', 'A rail line slower than driving'], a: 1,
    explanation: 'A 60-minute door-to-door savings exceeds the 45-minute threshold.'
  },

  // ================= WRITING (14 questions) =================
  {
    id: 'W-201', sec: 'Writing', module: 1, level: 'PRE-SAT', topic: 'Subject-Verb Agreement',
    q: 'Choose the grammatically correct completion: "Neither the coach nor the players ___ satisfied with the first-half defense."',
    opts: ['was', 'were', 'is', 'has been'], a: 1,
    explanation: 'With "neither...nor", the verb agrees with the nearer subject ("players" -> plural "were").'
  },
  {
    id: 'W-202', sec: 'Writing', module: 1, level: 'PRE-SAT', topic: 'Transitions',
    q: '"The observatory’s primary mirror was slightly misaligned. ___, every image captured during January appeared blurred."',
    opts: ['Consequently', 'Nevertheless', 'For instance', 'Similarly'], a: 0,
    explanation: 'Misalignment caused blurred images, so a cause-effect transition ("Consequently") fits.'
  },
  {
    id: 'W-203', sec: 'Writing', module: 1, level: 'FOUNDATION', topic: 'Verb Tense',
    q: 'Select the clearest sentence:',
    opts: ['She has wrote three essays today.', 'She has written three essays today.', 'She writing three essays today.', 'She have written three essays today.'], a: 1,
    explanation: 'Present perfect requires "has" + past participle "written".'
  },
  {
    id: 'W-204', sec: 'Writing', module: 1, level: 'BOOTCAMP', topic: 'Punctuation',
    q: 'Choose the best punctuation: "The Silk Road connected Chang’an to the Mediterranean ___ it carried silk, spices, and scientific ideas."',
    opts: ['Mediterranean, it', 'Mediterranean; it', 'Mediterranean it', 'Mediterranean: and it'], a: 1,
    explanation: 'Two independent clauses without a conjunction require a semicolon.'
  },
  {
    id: 'W-205', sec: 'Writing', module: 1, level: 'PRE-SAT', topic: 'Modifiers',
    q: 'Which sentence avoids a dangling modifier?',
    opts: ['Walking into the lab, the microscope gleamed on the table.', 'Walking into the lab, Elena spotted the gleaming microscope.', 'Walking into the lab, it was clear the microscope gleamed.', 'Walking into the lab, the table held a gleaming microscope.'], a: 1,
    explanation: 'Elena is the one walking into the lab, so she must follow the introductory phrase.'
  },
  {
    id: 'W-206', sec: 'Writing', module: 1, level: 'ADVANCED', topic: 'Parallelism',
    q: '"The fellowship trains young researchers to design experiments, analyze datasets, and ___."',
    opts: ['publishing their findings', 'to publish their findings', 'publish their findings', 'the publication of findings'], a: 2,
    explanation: 'Parallel infinitive complements: "(to) design..., analyze..., and publish...".'
  },
  {
    id: 'W-207', sec: 'Writing', module: 2, level: 'PRE-SAT', topic: 'Conciseness',
    q: 'Which revision is most concise without losing meaning? "Due to the fact that the battery was depleted, the drone landed."',
    opts: ['Because the battery was depleted, the drone landed.', 'Owing to the reason that the battery was depleted, the drone landed.', 'The battery was depleted, and because of that fact, the drone landed.', 'In light of the fact of battery depletion, the drone landed.'], a: 0,
    explanation: '"Because" replaces the wordy phrase "Due to the fact that".'
  },
  {
    id: 'W-208', sec: 'Writing', module: 2, level: 'BOOTCAMP', topic: 'Pronoun Clarity',
    q: '"When Maya handed Sara her notebook, ___ thanked her." Which choice removes ambiguity?',
    opts: ['she', 'Sara', 'one', 'they'], a: 1,
    explanation: 'Using "Sara" clarifies who said thank you.'
  },
  {
    id: 'W-209', sec: 'Writing', module: 2, level: 'ADVANCED', topic: 'Transitions',
    q: '"Solar panel prices fell by 80% over the decade. ___, grid storage costs remained a major bottleneck until recently."',
    opts: ['Therefore', 'By contrast', 'In addition', 'Specifically'], a: 1,
    explanation: 'Falling panel prices contrast with stubbornly high storage costs.'
  },
  {
    id: 'W-210', sec: 'Writing', module: 2, level: 'PRE-SAT', topic: 'Apostrophes',
    q: 'Choose the correct form: "The ___ migration route spans three continents." (referring to multiple birds)',
    opts: ['birds', 'bird’s', 'birds’', 'birds’s'], a: 2,
    explanation: 'Plural possessive of "birds" is "birds’".'
  },
  {
    id: 'W-211', sec: 'Writing', module: 2, level: 'FOUNDATION', topic: 'Prepositions',
    q: '"The train arrives ___ Tashkent at 08:30."',
    opts: ['in', 'on', 'between', 'under'], a: 0,
    explanation: 'We arrive "in" a city.'
  },
  {
    id: 'W-212', sec: 'Writing', module: 2, level: 'ADVANCED', topic: 'Rhetorical Synthesis',
    q: 'Notes: (1) Lake Aral shrank dramatically after 1960. (2) Northern restoration dams raised water levels in the Small Aral by 2005. Which sentence best emphasizes the partial recovery?',
    opts: ['Lake Aral is located in Central Asia.', 'Although Lake Aral shrank after 1960, northern dams helped raise Small Aral water levels by 2005.', 'Dams were built in 1960.', 'Water levels never changed anywhere.'], a: 1,
    explanation: 'It accurately pairs the historical decline with the 2005 partial recovery.'
  },

  // ================= MATH (16 questions) =================
  {
    id: 'M-301', sec: 'Math', module: 1, level: 'FOUNDATION', topic: 'Linear Equations',
    q: 'If 3x + 7 = 22, what is the value of x?',
    opts: ['3', '5', '7', '15'], a: 1,
    explanation: '3x = 15 -> x = 5.'
  },
  {
    id: 'M-302', sec: 'Math', module: 1, level: 'FOUNDATION', topic: 'Percentages',
    q: 'What is 15% of 200?',
    opts: ['20', '25', '30', '35'], a: 2,
    explanation: '0.15 * 200 = 30.'
  },
  {
    id: 'M-303', sec: 'Math', module: 1, level: 'BOOTCAMP', topic: 'Geometry',
    q: 'A rectangle has length 9 and width 4. What is its perimeter?',
    opts: ['13', '26', '36', '18'], a: 1,
    explanation: '2 * (9 + 4) = 26.'
  },
  {
    id: 'M-304', sec: 'Math', module: 1, level: 'PRE-SAT', topic: 'Algebra',
    q: 'If 2(x - 3) = 14, what is the value of x?',
    opts: ['7', '8', '10', '11'], a: 2,
    explanation: 'x - 3 = 7 -> x = 10.'
  },
  {
    id: 'M-305', sec: 'Math', module: 1, level: 'BOOTCAMP', topic: 'Ratios & Rates',
    q: 'A car travels 180 km in 3 hours at constant speed. How far will it travel in 5 hours?',
    opts: ['240 km', '270 km', '300 km', '360 km'], a: 2,
    explanation: 'Speed = 60 km/h; 60 * 5 = 300 km.'
  },
  {
    id: 'M-306', sec: 'Math', module: 1, level: 'PRE-SAT', topic: 'Slope & Lines',
    q: 'What is the slope of the line passing through (2, 5) and (6, 17)?',
    opts: ['2', '3', '4', '12'], a: 1,
    explanation: '(17 - 5) / (6 - 2) = 12 / 4 = 3.'
  },
  {
    id: 'M-307', sec: 'Math', module: 1, level: 'ADVANCED', topic: 'Quadratics',
    q: 'What is the sum of the solutions to x^2 - 7x + 10 = 0?',
    opts: ['2', '5', '7', '10'], a: 2,
    explanation: 'By Vieta’s formulas, sum of roots = -(-7)/1 = 7 (roots are 2 and 5).'
  },
  {
    id: 'M-308', sec: 'Math', module: 1, level: 'PRE-SAT', topic: 'Systems of Equations',
    q: 'If x + y = 14 and x - y = 4, what is the value of y?',
    opts: ['4', '5', '9', '10'], a: 1,
    explanation: 'Subtracting: 2y = 10 -> y = 5.'
  },
  {
    id: 'M-309', sec: 'Math', module: 2, level: 'PRE-SAT', topic: 'Functions',
    q: 'If f(x) = 3x^2 - 4, what is f(3)?',
    opts: ['5', '14', '23', '27'], a: 2,
    explanation: '3(9) - 4 = 27 - 4 = 23.'
  },
  {
    id: 'M-310', sec: 'Math', module: 2, level: 'ADVANCED', topic: 'Exponents',
    q: 'If 2^(x + 1) = 32, what is x?',
    opts: ['3', '4', '5', '6'], a: 1,
    explanation: '32 = 2^5, so x + 1 = 5 -> x = 4.'
  },
  {
    id: 'M-311', sec: 'Math', module: 2, level: 'BOOTCAMP', topic: 'Triangles',
    q: 'In a right triangle, the two legs have lengths 6 and 8. What is the length of the hypotenuse?',
    opts: ['10', '12', '14', '48'], a: 0,
    explanation: 'sqrt(6^2 + 8^2) = sqrt(100) = 10.'
  },
  {
    id: 'M-312', sec: 'Math', module: 2, level: 'ADVANCED', topic: 'Statistics',
    q: 'The average (arithmetic mean) of 5 numbers is 18. If four of the numbers are 12, 16, 20, and 22, what is the fifth number?',
    opts: ['18', '20', '22', '24'], a: 1,
    explanation: 'Total = 5 * 18 = 90; 12+16+20+22 = 70; 90 - 70 = 20.'
  },
  {
    id: 'M-313', sec: 'Math', module: 2, level: 'PRE-SAT', topic: 'Probability',
    q: 'A bag contains 4 red, 5 green, and 3 blue marbles. If one marble is drawn at random, what is the probability it is green?',
    opts: ['1/4', '1/3', '5/12', '5/7'], a: 2,
    explanation: 'Total = 12; green = 5 -> 5/12.'
  },
  {
    id: 'M-314', sec: 'Math', module: 2, level: 'ADVANCED', topic: 'Circles',
    q: 'A circle has area 49pi. What is its circumference?',
    opts: ['7pi', '14pi', '28pi', '49pi'], a: 1,
    explanation: 'r^2 = 49 -> r = 7; C = 2*pi*7 = 14pi.'
  },
  {
    id: 'M-315', sec: 'Math', module: 2, level: 'FOUNDATION', topic: 'Inequalities',
    q: 'Which value of x satisfies 4x - 5 > 11?',
    opts: ['2', '3', '4', '5'], a: 3,
    explanation: '4x > 16 -> x > 4, so x = 5.'
  },
  {
    id: 'M-316', sec: 'Math', module: 2, level: 'ADVANCED', topic: 'Percent Change',
    q: 'A jacket priced at $80 is discounted by 25%, then taxed by 10%. What is the final price?',
    opts: ['$64', '$66', '$68', '$72'], a: 1,
    explanation: '80 * 0.75 = 60; 60 * 1.10 = $66.'
  },
]

export function shuffleArr(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Deterministic hash so different groups get different subsets from the bank
function groupHash(str = '') {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function rotatePick(pool, count, seed) {
  if (!pool.length) return []
  const offset = seed % pool.length
  const rotated = [...pool.slice(offset), ...pool.slice(0, offset)]
  return shuffleArr(rotated.slice(0, Math.min(count, rotated.length)))
}

export function getExamBlueprint(exam, breakMin = 10) {
  const lvl = (exam?.level || 'PRE-SAT').toUpperCase()
  const isSat = lvl.includes('PRE-SAT') || lvl.includes('ADVANCED')
  if (isSat) {
    return {
      isModular: true,
      engMod1Count: 6,
      engMod2Count: 6,
      engMod1Min: 12,
      engMod2Min: 12,
      breakMin,
      mathMod1Count: 5,
      mathMod2Count: 5,
      mathMod1Min: 12,
      mathMod2Min: 12,
      totalQuestions: 22,
      totalMin: 48 + breakMin,
    }
  }
  return {
    isModular: false,
    engMod1Count: 8,
    engMod2Count: 0,
    engMod1Min: 16,
    engMod2Min: 0,
    breakMin,
    mathMod1Count: 7,
    mathMod2Count: 0,
    mathMod1Min: 14,
    mathMod2Min: 0,
    totalQuestions: 15,
    totalMin: 30 + breakMin,
  }
}

export function buildBluebookExam({ exam, group, customBank = [], breakMin = 10 }) {
  const bp = getExamBlueprint(exam, breakMin)
  const seed = groupHash(`${group || ''}:${exam?.id || ''}`)
  const combined = [...customBank, ...BUILTIN_BANK]

  const wrapQuestion = (q) => {
    const tagged = q.opts.map((text, idx) => ({ text, isCorrect: idx === q.a }))
    const shuffledOpts = shuffleArr(tagged)
    return {
      ...q,
      shuffledOpts: shuffledOpts.map((o) => o.text),
      correctIdx: shuffledOpts.findIndex((o) => o.isCorrect),
    }
  }

  const engPool1 = combined.filter((q) => (q.sec === 'Reading' || q.sec === 'Writing') && (q.module === 1 || !q.module))
  const engPool2 = combined.filter((q) => (q.sec === 'Reading' || q.sec === 'Writing') && q.module === 2)
  const mathPool1 = combined.filter((q) => q.sec === 'Math' && (q.module === 1 || !q.module))
  const mathPool2 = combined.filter((q) => q.sec === 'Math' && q.module === 2)

  const eng1 = rotatePick(engPool1.length ? engPool1 : combined.filter((q) => q.sec !== 'Math'), bp.engMod1Count, seed).map(wrapQuestion)
  const eng2 = bp.isModular
    ? rotatePick(engPool2.length ? engPool2 : combined.filter((q) => q.sec !== 'Math'), bp.engMod2Count, seed + 7).map(wrapQuestion)
    : []
  const math1 = rotatePick(mathPool1.length ? mathPool1 : combined.filter((q) => q.sec === 'Math'), bp.mathMod1Count, seed + 13).map(wrapQuestion)
  const math2 = bp.isModular
    ? rotatePick(mathPool2.length ? mathPool2 : combined.filter((q) => q.sec === 'Math'), bp.mathMod2Count, seed + 19).map(wrapQuestion)
    : []

  const stages = [
    { key: 'eng1', title: bp.isModular ? 'Section 1: English — Module 1' : 'Section 1: English (Reading & Writing)', durationSec: bp.engMod1Min * 60, questions: eng1 },
  ]
  if (bp.isModular && eng2.length) {
    stages.push({ key: 'eng2', title: 'Section 1: English — Module 2', durationSec: bp.engMod2Min * 60, questions: eng2 })
  }
  stages.push({ key: 'break', title: `Tanaffus / Break (${bp.breakMin} daqiqa)`, durationSec: bp.breakMin * 60, questions: [], isBreak: true })
  stages.push({ key: 'math1', title: bp.isModular ? 'Section 2: Math — Module 1' : 'Section 2: Math', durationSec: bp.mathMod1Min * 60, questions: math1 })
  if (bp.isModular && math2.length) {
    stages.push({ key: 'math2', title: 'Section 2: Math — Module 2', durationSec: bp.mathMod2Min * 60, questions: math2 })
  }

  return { blueprint: bp, stages }
}
