/**
 * Gemini AI Integration for Project Quantum Leap
 * Advanced AI-powered pension analysis and recommendations
 * 
 * @version 1.0.0 - HackYeah 2025 Competition
 * @author Project Quantum Leap Team
 */

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || 'demo-key';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

/**
 * Generate demo analysis when API key is not available
 */
const generateDemoAnalysis = (userProfile, pensionResults, language = 'en') => {
  const pensionGap = Math.max(0, userProfile.expectedPension - pensionResults.forecast);
  const replacementRatio = (pensionResults.forecast / userProfile.grossSalary * 100).toFixed(1);
  const yearsToRetirement = userProfile.retirementAge - userProfile.age;
  
  const isPolish = language === 'pl';
  let analysis = '';
  let recommendations = [];
  
  if (pensionGap > 1000) {
    analysis = isPolish ? 
      `Twoja prognozowana emerytura (${pensionResults.forecast} PLN) jest znacznie niższa od oczekiwanej (${userProfile.expectedPension} PLN). Różnica wynosi ${pensionGap} PLN miesięcznie.` :
      `Your forecasted pension (${pensionResults.forecast} PLN) is significantly lower than expected (${userProfile.expectedPension} PLN). The difference is ${pensionGap} PLN monthly.`;
    recommendations = isPolish ? [
      'Rozpocznij dodatkowe oszczędności emerytalne',
      'Rozważ pracę w niepełnym wymiarze po emeryturze',
      'Zbadaj opcje inwestycyjne z wyższym zyskiem'
    ] : [
      'Start additional retirement savings',
      'Consider part-time work after retirement',
      'Explore investment options with higher returns'
    ];
  } else if (pensionGap > 0) {
    analysis = isPolish ?
      `Twoja prognozowana emerytura (${pensionResults.forecast} PLN) jest nieco niższa od oczekiwanej (${userProfile.expectedPension} PLN). Różnica wynosi ${pensionGap} PLN miesięcznie.` :
      `Your forecasted pension (${pensionResults.forecast} PLN) is slightly lower than expected (${userProfile.expectedPension} PLN). The difference is ${pensionGap} PLN monthly.`;
    recommendations = isPolish ? [
      'Rozważ niewielkie zwiększenie składek',
      'Monitoruj rozwój sytuacji finansowej',
      'Planuj budżet z uwzględnieniem tej różnicy'
    ] : [
      'Consider a small increase in contributions',
      'Monitor your financial situation development',
      'Plan your budget considering this difference'
    ];
  } else {
    analysis = isPolish ?
      `Gratulacje! Twoja prognozowana emerytura (${pensionResults.forecast} PLN) spełnia Twoje oczekiwania.` :
      `Congratulations! Your forecasted pension (${pensionResults.forecast} PLN) meets your expectations.`;
    recommendations = isPolish ? [
      'Kontynuuj obecną strategię oszczędnościową',
      'Rozważ dodatkowe inwestycje na luksusy',
      'Planuj aktywne życie emerytalne'
    ] : [
      'Continue your current savings strategy',
      'Consider additional investments for luxuries',
      'Plan an active retirement life'
    ];
  }
  
  return {
    analysis,
    recommendations,
    riskLevel: pensionGap > 1000 ? 'high' : pensionGap > 0 ? 'medium' : 'low',
    replacementRatio: parseFloat(replacementRatio),
    yearsToRetirement
  };
};

/**
 * Generate AI-powered pension analysis
 * @param {Object} userProfile - User's financial profile
 * @param {Object} pensionResults - Calculated pension results
 * @returns {Promise<Object>} AI analysis and recommendations
 */
export const generateAIAnalysis = async (userProfile, pensionResults, language = 'en') => {
  // Demo mode if no API key
  if (GEMINI_API_KEY === 'demo-key') {
    return generateDemoAnalysis(userProfile, pensionResults, language);
  }
  
  try {
    const pensionGap = Math.max(0, (userProfile.expectedPension || 0) - (pensionResults.forecast || 0));
    const replacementRatio = ((pensionResults.forecast || 0) / (userProfile.grossSalary || 1) * 100).toFixed(1);
    const yearsToRetirement = (userProfile.retirementAge || 65) - (userProfile.age || 30);
    
    const isPolish = language === 'pl';
    const prompt = isPolish ? `
Jesteś osobistym doradcą emerytalnym w Polsce. ODPOWIADAJ TYLKO W JĘZYKU POLSKIM. Przeanalizuj sytuację tego konkretnego użytkownika i udziel bardzo osobistych, konkretnych rad:

PROFIL UŻYTKOWNIKA:
- Wiek: ${userProfile.age} lat (${userProfile.gender === 'male' ? 'mężczyzna' : 'kobieta'})
- Wynagrodzenie: ${(userProfile.grossSalary || 0).toLocaleString()} PLN/miesiąc
- Do emerytury: ${yearsToRetirement} lat
- Oczekiwana emerytura: ${(userProfile.expectedPension || 0).toLocaleString()} PLN
- Aktualna prognoza: ${(pensionResults.forecast || 0).toLocaleString()} PLN
- Luka emerytalna: ${pensionGap.toLocaleString()} PLN (${((pensionGap/(userProfile.expectedPension || 1))*100).toFixed(1)}%)
- Wskaźnik zastąpienia: ${replacementRatio}%

ANALIZA SYTUACJI:
${pensionGap > 0 ? 
  `❌ PROBLEM: Masz lukę emerytalną ${pensionGap.toLocaleString()} PLN miesięcznie!` : 
  `✅ DOBRZE: Twoja prognoza pokrywa oczekiwania!`
}

${replacementRatio < 60 ? 
  `⚠️ UWAGA: Wskaźnik zastąpienia ${replacementRatio}% jest za niski (zalecane 70-80%)` :
  `✅ DOBRZE: Wskaźnik zastąpienia ${replacementRatio}% jest odpowiedni`
}

${userProfile.age < 35 ? 
  `💡 SZANSA: Jesteś młody - masz czas na poprawę sytuacji!` :
  userProfile.age > 50 ? 
  `⏰ PILNE: Zostało mało czasu - działaj szybko!` :
  `📊 KLUCZOWE: To najlepszy czas na optymalizację!`
}

Udziel bardzo konkretnych, osobistych rad dla tej osoby. Skup się na:

1. **OCENA SYTUACJI**: Czy ${userProfile.age || 30}-letni ${userProfile.gender === 'male' ? 'mężczyzna' : 'kobieta'} z pensją ${(userProfile.grossSalary || 0).toLocaleString()} PLN jest na dobrej drodze do emerytury?

2. **KONKRETNE DZIAŁANIA**: Co dokładnie powinien/powinna zrobić w najbliższych miesiącach?

3. **LICZBY I KWOTY**: Podaj konkretne kwoty oszczędności, które powinien/powinna odkładać miesięcznie

4. **RYZYKA**: Jakie są największe zagrożenia dla jego/jej emerytury?

5. **SZANSE**: Jakie ma możliwości poprawy sytuacji w wieku ${userProfile.age} lat?

6. **PILNOŚĆ**: Czy to pilne czy może poczekać?

Odpowiedz w formie osobistej rozmowy z tą konkretną osobą. Używaj "Ty", "Twoja", "Twoje". Bądź konkretny i praktyczny.

Odpowiedz w formacie JSON z polami: analysis, recommendations, risks, opportunities, actionPlan
` : `
You are a personal pension advisor in Poland. RESPOND ONLY IN ENGLISH. Analyze this specific user's situation and provide very personal, specific advice:

USER PROFILE:
- Age: ${userProfile.age} years (${userProfile.gender === 'male' ? 'male' : 'female'})
- Salary: ${(userProfile.grossSalary || 0).toLocaleString()} PLN/month
- Years to retirement: ${yearsToRetirement} years
- Expected pension: ${(userProfile.expectedPension || 0).toLocaleString()} PLN
- Current forecast: ${(pensionResults.forecast || 0).toLocaleString()} PLN
- Pension gap: ${pensionGap.toLocaleString()} PLN (${((pensionGap/(userProfile.expectedPension || 1))*100).toFixed(1)}%)
- Replacement ratio: ${replacementRatio}%

SITUATION ANALYSIS:
${pensionGap > 0 ? 
  `❌ PROBLEM: You have a pension gap of ${pensionGap.toLocaleString()} PLN monthly!` : 
  `✅ GOOD: Your forecast covers your expectations!`
}

${replacementRatio < 60 ? 
  `⚠️ WARNING: Replacement ratio ${replacementRatio}% is too low (recommended 70-80%)` :
  `✅ GOOD: Replacement ratio ${replacementRatio}% is appropriate`
}

${userProfile.age < 35 ? 
  `💡 OPPORTUNITY: You're young - you have time to improve the situation!` :
  userProfile.age > 50 ? 
  `⏰ URGENT: Little time left - act quickly!` :
  `📊 CRITICAL: This is the best time for optimization!`
}

Provide very specific, personal advice for this person. Focus on:

1. **SITUATION ASSESSMENT**: Is a ${userProfile.age || 30}-year-old ${userProfile.gender === 'male' ? 'man' : 'woman'} with a salary of ${(userProfile.grossSalary || 0).toLocaleString()} PLN on the right track for retirement?

2. **CONCRETE ACTIONS**: What exactly should they do in the coming months?

3. **NUMBERS AND AMOUNTS**: Provide specific savings amounts they should set aside monthly

4. **RISKS**: What are the biggest threats to their retirement?

5. **OPPORTUNITIES**: What opportunities do they have to improve the situation at age ${userProfile.age}?

6. **URGENCY**: Is this urgent or can it wait?

Answer in the form of a personal conversation with this specific person. Use "You", "Your". Be specific and practical.

Respond in JSON format with fields: analysis, recommendations, risks, opportunities, actionPlan
`;

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates[0].content.parts[0].text;
    
    // Try to parse JSON response, fallback to text
    try {
      return JSON.parse(aiResponse);
    } catch {
      return {
        analysis: aiResponse,
        recommendations: [],
        risks: [],
        opportunities: [],
        actionPlan: []
      };
    }
  } catch (error) {
    console.error('Gemini AI Error:', error);
    console.error('Error details:', error.message);
    console.error('API Key:', GEMINI_API_KEY.substring(0, 10) + '...');
    return {
      analysis: "Przepraszamy, analiza AI jest tymczasowo niedostępna. Skontaktuj się z doradcą emerytalnym.",
      recommendations: [
        "Zwiększ miesięczne oszczędności o 200-500 PLN",
        "Rozważ dodatkowe ubezpieczenie emerytalne",
        "Sprawdź możliwości inwestycyjne w OFE lub IKE"
      ],
      risks: ["Ryzyko inflacji", "Ryzyko długowieczności", "Ryzyko rynkowe"],
      opportunities: ["Dodatkowe składki ZUS", "Inwestycje długoterminowe", "Optymalizacja podatkowa"],
      actionPlan: [
        "Krok 1: Przeanalizuj obecne oszczędności",
        "Krok 2: Ustaw automatyczne oszczędzanie",
        "Krok 3: Skonsultuj się z doradcą finansowym"
      ]
    };
  }
};

/**
 * Generate personalized pension advice based on user's situation
 * @param {Object} userProfile - User's profile
 * @param {Object} pensionResults - Pension calculation results
 * @returns {Promise<Object>} Personalized advice
 */
export const generatePersonalizedAdvice = async (userProfile, pensionResults, language = 'en') => {
  try {
    const isPolish = language === 'pl';
    const prompt = isPolish ? `
Jako ekspert od emerytur w Polsce, udziel krótkiej, konkretnej rady dla użytkownika:

Wiek: ${userProfile.age} lat
Wynagrodzenie: ${userProfile.grossSalary} PLN
Prognozowana emerytura: ${pensionResults.forecast} PLN
Oczekiwana emerytura: ${userProfile.expectedPension} PLN

Daj 3 konkretne, wykonalne rady w maksymalnie 2 zdaniach każda. Używaj języka polskiego i bądź motywujący.
` : `
As a pension expert in Poland, provide brief, specific advice for the user:

Age: ${userProfile.age} years
Salary: ${userProfile.grossSalary} PLN
Forecasted pension: ${pensionResults.forecast} PLN
Expected pension: ${userProfile.expectedPension} PLN

Give 3 specific, actionable pieces of advice in maximum 2 sentences each. Use English and be motivating.
`;

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.8,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 500,
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error('Gemini AI Error:', error);
    return "Skontaktuj się z doradcą emerytalnym ZUS, aby uzyskać spersonalizowaną analizę Twojej sytuacji emerytalnej.";
  }
};

/**
 * Generate educational content about pension system
 * @param {string} topic - Topic to explain
 * @returns {Promise<string>} Educational content
 */
export const generateEducationalContent = async (topic) => {
  try {
    const prompt = `
Wyjaśnij w prosty sposób temat: "${topic}" w kontekście polskiego systemu emerytalnego ZUS. 
Używaj języka polskiego, bądź zwięzły (maksymalnie 200 słów) i praktyczny.
`;

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.6,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 300,
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error('Gemini AI Error:', error);
    return "Informacje edukacyjne są tymczasowo niedostępne. Skontaktuj się z ZUS po więcej informacji.";
  }
};

/**
 * Generate FAQ answers
 * @param {string} question - User's question
 * @returns {Promise<string>} AI-generated answer
 */
export const generateFAQAnswer = async (question) => {
  try {
    const prompt = `
Odpowiedz na pytanie użytkownika o polskim systemie emerytalnym ZUS: "${question}"

Odpowiedz krótko, konkretnie i w języku polskim. Maksymalnie 150 słów.
`;

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.5,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 200,
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error('Gemini AI Error:', error);
    return "Przepraszamy, nie mogę odpowiedzieć na to pytanie. Skontaktuj się z ZUS po pomoc.";
  }
};
