export const getRandomFact = (language) => {
    const facts = {
      pl: [
        "Najwyższą emeryturę w Polsce otrzymuje mieszkaniec województwa śląskiego - 18 450 PLN. Pracował przez 47 lat i nigdy nie był na zwolnieniu lekarskim.",
        "Średnia długość zwolnień lekarskich w ciągu życia zawodowego to 180 dni dla kobiet i 120 dni dla mężczyzn.",
        "Odroczenie emerytury o 5 lat może zwiększyć wysokość świadczenia nawet o 30%.",
        "W Polsce emerytury są obliczane na podstawie składek zgromadzonych na koncie w ZUS przez cały okres aktywności zawodowej.",
      ],
      en: [
        "The highest pension in Poland is received by a resident of the Silesian Voivodeship - 18,450 PLN. They worked for 47 years and were never on sick leave.",
        "The average length of sick leave during working life is 180 days for women and 120 days for men.",
        "Postponing retirement by 5 years can increase the benefit amount by up to 30%.",
        "In Poland, pensions are calculated based on contributions accumulated in the ZUS account throughout the entire period of professional activity.",
      ],
    };
    const selectedFacts = facts[language] || facts.pl;
    return selectedFacts[Math.floor(Math.random() * selectedFacts.length)];
  };
  
  export const getHealthScore = (forecast, expected, age, retirementAge) => {
    let score = 0;
    let status = "";
  
    // Base score on how close forecast is to expected
    const diff = forecast - expected;
    if (diff >= 0) {
      score += 50; // Base for meeting or exceeding expected
    } else if (diff > -1000) {
      score += 30; // Slightly below
    } else {
      score += 10; // Significantly below
    }
  
    // Adjust based on age and retirement age
    const yearsToRetirement = retirementAge - age;
    if (yearsToRetirement > 20) {
      score += 20; // More time to save
    } else if (yearsToRetirement > 10) {
      score += 10;
    }
  
    // Further adjustments based on other factors (simplified for now)
    // For example, if forecast is very high, boost score
    if (forecast > 10000) score += 10;
    if (forecast > 15000) score += 10;
  
    // Cap score at 100
    score = Math.min(100, score);
  
    if (score >= 80) status = "excellent";
    else if (score >= 60) status = "good";
    else if (score >= 40) status = "fair";
    else status = "poor";
  
    return { score, status };
  };
  
  export const getAgeDistributionData = () => [
    { name: "18-30", value: 25 },
    { name: "31-45", value: 35 },
    { name: "46-60", value: 30 },
    { name: "60+", value: 10 },
  ];
  
  export const getGenderDistributionData = () => [
    { name: "Mężczyźni", value: 48, color: "var(--zus-mid-blue)" },
    { name: "Kobiety", value: 52, color: "var(--zus-orange)" },
  ];
  
  export const getDailyUsageData = () => [
    { name: "Pon", value: 400 },
    { name: "Wt", value: 300 },
    { name: "Śr", value: 500 },
    { name: "Czw", value: 450 },
    { name: "Pt", value: 600 },
    { name: "Sb", value: 200 },
    { name: "Nd", value: 150 },
  ];
  
  export const getGeographicDistributionData = () => [
    { name: "Mazowieckie", value: 20 },
    { name: "Śląskie", value: 15 },
    { name: "Małopolskie", value: 12 },
    { name: "Wielkopolskie", value: 10 },
    { name: "Dolnośląskie", value: 8 },
    { name: "Inne", value: 35 },
  ];
