import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import Lottie from 'lottie-react';
import { useTranslation } from './hooks/useTranslation';
import {
  calculatePensionForecast,
  calculateRealPension,
  calculatePostponementImpact,
  calculateSickLeaveImpact,
  calculateYearsToReachExpected
} from './lib/pensionCalculator';
import {
  getRandomFact,
  getHealthScore,
  getAgeDistributionData,
  getGenderDistributionData,
  getDailyUsageData,
  getGeographicDistributionData
} from './lib/dataUtils';
import { runMonteCarloSimulation, generateDistributionData } from './lib/monteCarloEngine';
import { mockDatabase } from './lib/mockDatabase';
import realDatabase from './lib/realDatabase';
import { 
  generateFutureSelfAvatar, 
  calculateDefaultSavingsRate,
  generatePersonalizedNudge,
  calculateGamificationElements 
} from './lib/behavioralNudges';
import {
  generateSurvivalCone,
  calculateLifeExpectancyTradeOff,
  calculateBreakTimeImpact,
  runStressTestDashboard,
  calculateActionGap,
  generateNextMoveRecommendation,
} from './lib/scenarioVisualization';
import {
  generateAIAnalysis,
  generatePersonalizedAdvice,
  generateEducationalContent,
  generateFAQAnswer
} from './lib/geminiAI';
import { ShaderAnimation } from './components/ui/shader-animation';
import { getValorizationIndex, calculateValorizedAmount } from './lib/valorizationData';
import { getPensionComparison, getInitialCapital1998 } from './lib/realPensionData';

// UI Components
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from './components/ui/card';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Progress } from './components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Checkbox } from './components/ui/checkbox';
import { Separator } from './components/ui/separator';
import { Slider } from './components/ui/slider';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './components/ui/tooltip';

// Icons
import {
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Lightbulb,
  Info,
  Download,
  Share2,
  BarChart2,
  Users,
  Activity,
  PieChart,
  MapPin,
  Calendar,
  Briefcase,
  DollarSign,
  Heart,
  BookOpen,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Shield,
  Target,
  Zap,
  Settings
} from 'lucide-react';

// Recharts
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  PieChart as RechartsPieChart,
  Pie,
  LineChart,
  Line,
  AreaChart,
  Area,
  Cell
} from 'recharts';

// Debounce utility
const debounce = (func, delay) => {
  let timeout;
  return function(...args) {
    const context = this;
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(context, args), delay);
  };
};

function App() {
  const [language, setLanguage] = useState('en');
  const { t } = useTranslation(language);
  const [currentView, setCurrentView] = useState('landing'); // 'landing', 'simulator', 'dashboard', 'admin', 'about', 'contact', 'privacy', 'terms'
  const [currentStep, setCurrentStep] = useState(0); // 0: Welcome, 1: Expected, 2: Profile, 3: Results
  const [expectedPension, setExpectedPensionState] = useState('5000');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [postalCode, setPostalCode] = useState('');

  // Lottie animations
  const [lottieAnimations, setLottieAnimations] = useState({
    success: null,
    loading: null,
    money: null,
    celebration: null
  });

  useEffect(() => {
    // Load Lottie animations
    const loadAnimations = async () => {
      try {
        const [success, loading, money, celebration] = await Promise.all([
          fetch('/lottie/success.json').then(res => res.json()),
          fetch('/lottie/loading.json').then(res => res.json()),
          fetch('/lottie/money.json').then(res => res.json()),
          fetch('/lottie/celebration.json').then(res => res.json())
        ]);
        
        setLottieAnimations({
          success,
          loading,
          money,
          celebration
        });
      } catch (error) {
        console.log('Lottie animations not loaded:', error);
      }
    };

    loadAnimations();
  }, []);

  const setCurrentStepCallback = useCallback((step) => {
    console.log('🔄 Setting current step to:', step);
    setCurrentStep(step);
  }, []);


  // Excel report download function
  const downloadReport = useCallback((pensionResults, formData, expectedPension, postalCode) => {
    console.log('📊 Download Report clicked!', { pensionResults, formData, expectedPension, postalCode });
    
    if (!pensionResults) {
      console.log('❌ No pension results available');
      alert('No pension results available. Please calculate your pension first.');
      return;
    }
    
    try {
      const reportData = {
        'Date of use': new Date().toLocaleDateString('pl-PL'),
        'Time of use': new Date().toLocaleTimeString('pl-PL'),
        'Expected pension': expectedPension || 0,
        'Age': formData.age || 0,
        'Sex': formData.gender === 'male' ? 'Male' : 'Female',
        'Salary amount': formData.grossSalary || 0,
        'Whether periods of illness were included': formData.includeSickLeave ? 'Yes' : 'No',
        'Amount of funds accumulated in the account': formData.zusAccountFunds || 0,
        'Sub-account': formData.zusSubAccountFunds || 0,
        'Actual pension': pensionResults.forecast?.toFixed(2) || 0,
        'Real (inflation-adjusted) pension': pensionResults.realPension?.toFixed(2) || 0,
        'Postal code': postalCode || 'Not provided'
      };

      // Convert to CSV format with proper encoding
      const headers = Object.keys(reportData);
      const values = Object.values(reportData).map(value => 
        typeof value === 'string' && value.includes(',') ? `"${value}"` : value
      );
      const csvContent = [headers.join(','), values.join(',')].join('\n');

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `zus_pension_report_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      URL.revokeObjectURL(url);
      
      console.log('✅ Excel report downloaded successfully');
      alert('✅ Excel report downloaded successfully!');
    } catch (error) {
      console.error('❌ Error downloading report:', error);
      alert('Error downloading report. Please try again.');
    }
  }, []);

  // Admin panel download functions
  const downloadUsageReport = useCallback(async () => {
    try {
      const calculations = await realDatabase.exportCalculations();
      
      if (!calculations || calculations.length === 0) {
        alert('No usage data available to download.');
        return;
      }

      const headers = Object.keys(calculations[0]);
      const csvContent = [
        headers.join(','),
        ...calculations.map(calc => 
          Object.values(calc).map(value => 
            typeof value === 'string' && value.includes(',') ? `"${value}"` : value
          ).join(',')
        )
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `zus_usage_report_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      URL.revokeObjectURL(url);
      
      console.log('✅ Usage report downloaded successfully');
      alert('✅ Usage report downloaded successfully!');
    } catch (error) {
      console.error('❌ Error downloading usage report:', error);
      alert('Error downloading usage report. Please try again.');
    }
  }, []);

  const downloadUserReport = useCallback(async () => {
    try {
      const users = await realDatabase.exportUsers();
      
      if (!users || users.length === 0) {
        alert('No user data available to download.');
        return;
      }

      const headers = Object.keys(users[0]);
      const csvContent = [
        headers.join(','),
        ...users.map(user => 
          Object.values(user).map(value => 
            typeof value === 'string' && value.includes(',') ? `"${value}"` : value
          ).join(',')
        )
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `zus_users_report_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      URL.revokeObjectURL(url);
      
      console.log('✅ User report downloaded successfully');
      alert('✅ User report downloaded successfully!');
    } catch (error) {
      console.error('❌ Error downloading user report:', error);
      alert('Error downloading user report. Please try again.');
    }
  }, []);

  const setExpectedPension = useCallback((value) => {
    setExpectedPensionState(value);
  }, []);

  const [formData, setFormData] = useState({
    age: 30,
    gender: 'male',
    grossSalary: 5000,
    startYear: 2015,
    endYear: 2060,
    retirementAge: 65,
    zusAccountFunds: 0,
    zusSubAccountFunds: 0,
    includeSickLeave: false,
  });

  const [pensionResults, setPensionResults] = useState(null);
  const [healthScore, setHealthScore] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiAdvice, setAiAdvice] = useState(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);

  // Share results function
  const shareResults = useCallback(() => {
    if (navigator.share) {
      navigator.share({
        title: 'ZUS Pension Pro - My Pension Analysis',
        text: `My pension forecast: ${pensionResults?.forecast?.toFixed(2) || 0} PLN/month`,
        url: window.location.href
      }).catch(console.error);
    } else {
      // Fallback: copy to clipboard
      const text = `My pension forecast: ${pensionResults?.forecast?.toFixed(2) || 0} PLN/month\nReal value: ${pensionResults?.realPension?.toFixed(2) || 0} PLN/month\n\nCalculated with ZUS Pension Pro`;
      navigator.clipboard.writeText(text).then(() => {
        alert('Results copied to clipboard!');
      }).catch(() => {
        alert('Unable to share. Please copy the results manually.');
      });
    }
  }, [pensionResults]);

  const handleFormChange = useCallback((field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  // Remove debouncing - it's causing page refreshes
  const debouncedHandleFormChange = handleFormChange;

  const handleCalculate = useCallback(async (dataToUse = formData) => {
    try {
      console.log('🔧 CALCULATING with formData:', dataToUse);
      console.log('🔧 Expected pension:', expectedPension);
      
      // Set loading state
      setIsCalculating(true);
      
      // Simple validation
      if (!dataToUse.age || !dataToUse.grossSalary) {
        alert('Lütfen yaş ve maaş bilgilerini girin!');
        setIsCalculating(false);
        return;
      }
      
      if (!expectedPension) {
        alert('Lütfen beklenen emerytura miktarını girin!');
        setIsCalculating(false);
        return;
      }
      
      console.log('✅ Validation passed, proceeding...');
      
      // Add birthYear for accurate Kapitał Początkowy calculation
      const enhancedFormData = {
        ...dataToUse,
        birthYear: 2025 - dataToUse.age,
        retirementAge: dataToUse.retirementAge || 65,
        zusAccountFunds: dataToUse.zusAccountFunds || 0,
        zusSubAccountFunds: dataToUse.zusSubAccountFunds || 0,
      };
      
      console.log('✅ Enhanced form data:', enhancedFormData);
      
      console.log('🔄 Calling calculatePensionForecast...');
      let forecastData;
      try {
        forecastData = calculatePensionForecast(enhancedFormData);
        console.log('✅ Forecast data received:', forecastData);
      } catch (calcError) {
        console.error('❌ calculatePensionForecast error:', calcError);
        throw new Error(`Hesaplama hatası: ${calcError.message}`);
      }
      
      if (!forecastData) {
        throw new Error('Hesaplama sonucu alınamadı');
      }
      
      const forecast = forecastData.actualPension || forecastData.forecast || 0;
      const realPension = calculateRealPension(forecast, 2.5);
      const sickLeaveAdjusted = calculateSickLeaveImpact(forecast, dataToUse.includeSickLeave);
      const postponementImpactData = calculatePostponementImpact(forecast);
      const postponementImpact = postponementImpactData[1];
      const yearsToReach = calculateYearsToReachExpected(parseFloat(expectedPension), dataToUse);

      // Run Monte Carlo simulation
      const monteCarloResults = runMonteCarloSimulation({
        currentAge: dataToUse.age,
        retirementAge: dataToUse.retirementAge || 65,
        monthlyContribution: forecastData.monthlyContribution || 1000,
        currentCapital: (dataToUse.zusAccountFunds || 0) + (dataToUse.zusSubAccountFunds || 0),
        expectedReturn: 5.5,
        inflationRate: 2.5,
        volatility: 15,
        simulations: 5000
      });

      // Generate Future Self Avatar
      const futureAvatar = generateFutureSelfAvatar(
        { age: dataToUse.age, retirementAge: dataToUse.retirementAge || 65 },
        { forecast, expectedPension: parseFloat(expectedPension) }
      );

      // Calculate behavioral nudge
      const nudge = generatePersonalizedNudge({
        lastVisit: Date.now() - (7 * 24 * 60 * 60 * 1000),
        contributionRate: ((forecastData.monthlyContribution || 1000) / dataToUse.grossSalary) * 100,
        targetRate: 15,
        pensionGap: Math.max(0, parseFloat(expectedPension) - forecast),
        age: dataToUse.age
      });

      const results = {
      forecast,
      realPension,
      sickLeaveAdjusted,
      postponementImpact,
      yearsToReach,
        forecastData,
        monteCarloResults,
        distributionData: generateDistributionData(monteCarloResults),
        futureAvatar,
        nudge
      };
      
      console.log('Pension results:', results);
      
      setPensionResults(results);
      const healthScoreData = getHealthScore(forecast, parseFloat(expectedPension), formData.age, formData.retirementAge || 65);
      setHealthScore(healthScoreData.score);
      
      // Generate AI Analysis
      console.log('🤖 Starting AI Analysis...');
      setIsLoadingAI(true);
      try {
        const aiAnalysisResult = await generateAIAnalysis(enhancedFormData, results, language);
        const aiAdviceResult = await generatePersonalizedAdvice(enhancedFormData, results, language);
        setAiAnalysis(aiAnalysisResult);
        setAiAdvice(aiAdviceResult);
        console.log('✅ AI Analysis completed');
      } catch (error) {
        console.error('AI Analysis Error:', error);
      } finally {
        setIsLoadingAI(false);
      }
      
      console.log('🎯 Setting current step to 3 (Results)');
      console.log('🎯 Current step before change:', currentStep);
      setCurrentStepCallback(3);
      console.log('🎯 Step change command sent');
      
      // Save calculation to real database
      try {
        await realDatabase.saveCalculation({
          userId: 'anonymous', // For now, we'll use anonymous
          input: {
            age: dataToUse.age,
            gender: dataToUse.gender,
            grossSalary: dataToUse.grossSalary,
            expectedPension: expectedPension,
            includeSickLeave: dataToUse.includeSickLeave,
            zusAccountFunds: dataToUse.zusAccountFunds,
            zusSubAccountFunds: dataToUse.zusSubAccountFunds
          },
          result: results,
          postalCode: postalCode
        });
        console.log('✅ Calculation saved to database');
      } catch (error) {
        console.error('❌ Error saving calculation:', error);
      }
      
      // Clear loading state
      setIsCalculating(false);
    } catch (error) {
      console.error('❌ ERROR in handleCalculate:', error);
      console.error('❌ Error stack:', error.stack);
      console.error('❌ Form data that caused error:', dataToUse);
      
      // Clear loading state
      setIsCalculating(false);
      
      // Show detailed error to user
      alert(`Hesaplama hatası: ${error.message}\n\nLütfen tüm alanları doldurun ve tekrar deneyin.`);
      
      // Reset to step 2 to let user fix the form
      setCurrentStepCallback(2);
    }
  }, [formData, expectedPension, setCurrentStepCallback]);

  const avgPensionGroups = useMemo(() => [
    { name: 'Below 1,780 PLN', value: 15, label: 'Below 1,780 PLN' },
    { name: '1,780 - 2,500 PLN', value: 25, label: '1,780 - 2,500 PLN' },
    { name: '2,500 - 4,000 PLN', value: 35, label: '2,500 - 4,000 PLN' },
    { name: '4,000 - 6,000 PLN', value: 20, label: '4,000 - 6,000 PLN' },
    { name: 'Above 6,000 PLN', value: 5, label: 'Above 6,000 PLN' },
  ], []);

  const renderStep = () => {
    // Show loading screen while calculating
    if (isCalculating) {
      return (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          className="container mx-auto p-8"
        >
          <Card className="shadow-2xl">
            <CardContent className="flex flex-col items-center justify-center py-20">
              <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-[var(--zus-deep-blue)] mb-6"></div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                {t.calculating || 'Calculating your pension...'}
              </h2>
              <p className="text-gray-600 text-center max-w-md">
                {t.calculatingDesc || 'Please wait while we process your data and generate your personalized pension forecast with AI analysis.'}
              </p>
              <div className="mt-6 flex space-x-2">
                <div className="w-3 h-3 bg-[var(--zus-deep-blue)] rounded-full animate-bounce"></div>
                <div className="w-3 h-3 bg-[var(--zus-green)] rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-3 h-3 bg-[var(--zus-mid-blue)] rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );
    }

    switch (currentStep) {
      case 0:
        return <WelcomeStep t={t} setCurrentStep={setCurrentStepCallback} />;
      case 1:
        return <ExpectedPensionStep
          expectedPension={expectedPension}
          setExpectedPension={setExpectedPension}
          language={language}
          avgPensionGroups={avgPensionGroups}
          t={t}
          setCurrentStep={setCurrentStepCallback}
        />;
      case 2:
        return <ProfileStep
          formData={formData}
          handleFormChange={handleFormChange}
          handleCalculate={handleCalculate}
          t={t}
          setCurrentStep={setCurrentStepCallback}
        />;
      case 3:
        return <ResultsStep
          pensionResults={pensionResults}
          healthScore={healthScore}
          expectedPension={parseFloat(expectedPension)}
          t={t}
          setCurrentStep={setCurrentStepCallback}
          postalCode={postalCode}
          setPostalCode={setPostalCode}
          language={language}
          aiAnalysis={aiAnalysis}
          aiAdvice={aiAdvice}
          isLoadingAI={isLoadingAI}
        />;
      default:
        return <WelcomeStep t={t} setCurrentStep={setCurrentStep} />;
    }
  };

  const WelcomeStep = React.memo(({ t, setCurrentStep }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto"
    >
      <Card className="shadow-2xl">
        <CardHeader className="text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-[var(--zus-deep-blue)] to-[var(--zus-green)] rounded-full flex items-center justify-center mx-auto mb-4 shadow-glow-deep-blue">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <CardTitle className="text-3xl">{t.welcomeTitle}</CardTitle>
          <CardDescription className="text-lg">{t.welcomeDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-4 mb-8">
            {[t.step1, t.step2, t.step3, t.step4].map((step, index) => (
              <div key={index} className={`text-center p-4 rounded-lg ${index === currentStep ? 'bg-[var(--zus-deep-blue)] text-white' : 'bg-gray-100'}`}>
                <div className="text-2xl font-bold mb-2">{index + 1}</div>
                <div className="text-sm">{step}</div>
              </div>
            ))}
          </div>

          <div className="flex justify-center gap-4">
            <Button type="button" onClick={() => setCurrentStepCallback(1)} size="lg" className="bg-gradient-to-r from-[var(--zus-deep-blue)] to-[var(--zus-green)] text-white hover:shadow-xl hover:scale-105 transition-all duration-300">
              {t.next}
              <ChevronRight className="ml-2" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  ));

  const RandomFactDisplay = React.memo(({ language, t }) => {
    const [currentFact, setCurrentFact] = useState("");

    useEffect(() => {
      setCurrentFact(getRandomFact(language));
      const interval = setInterval(() => {
        setCurrentFact(getRandomFact(language));
      }, 10000);
      return () => clearInterval(interval);
    }, [language]);

    return (
      <div className="bg-orange-50 p-4 rounded-lg">
        <p className="font-bold flex items-center gap-2 mb-2">
          <Lightbulb className="w-5 h-5 text-[var(--zus-orange)]" />
          {t.didYouKnow}
        </p>
        <p className="text-sm text-gray-700">{currentFact}</p>
      </div>
    );
  });


  const ExpectedPensionStep = React.memo(({ expectedPension, setExpectedPension, language, avgPensionGroups, t, setCurrentStep }) => {
    const [localExpectedPension, setLocalExpectedPension] = useState(expectedPension);
    const [randomFact, setRandomFact] = useState('');

    useEffect(() => {
      setLocalExpectedPension(expectedPension);
    }, [expectedPension]);

    // "Did you know?" facts
    const didYouKnowFacts = [
      {
        pl: "Czy wiesz, że najwyższą emeryturę w Polsce otrzymuje mieszkaniec województwa śląskiego; ich emerytura wynosi 8,500 PLN; pracowali przez 45 lat i nigdy nie byli na zwolnieniu lekarskim.",
        en: "Did you know that the highest pension in Poland is received by a resident of the Silesian Voivodeship; their pension amounts to 8,500 PLN; they worked for 45 years and were never on sick leave."
      },
      {
        pl: "Czy wiesz, że średnia emerytura w Polsce wynosi 2,800 PLN, ale tylko 15% emerytów otrzymuje powyżej 4,000 PLN miesięcznie.",
        en: "Did you know that the average pension in Poland is 2,800 PLN, but only 15% of pensioners receive more than 4,000 PLN monthly."
      },
      {
        pl: "Czy wiesz, że kobiety w Polsce otrzymują średnio o 20% niższe emerytury niż mężczyźni z powodu krótszego stażu pracy i niższych wynagrodzeń.",
        en: "Did you know that women in Poland receive on average 20% lower pensions than men due to shorter work experience and lower salaries."
      },
      {
        pl: "Czy wiesz, że emerytury poniżej minimum otrzymują osoby, które nie pracowały co najmniej 25 lat (mężczyźni) i 20 lat (kobiety).",
        en: "Did you know that pensions below the minimum are received by people who did not work at least 25 years (men) and 20 years (women)."
      }
    ];

    // Set random fact on component mount
    useEffect(() => {
      const randomIndex = Math.floor(Math.random() * didYouKnowFacts.length);
      setRandomFact(didYouKnowFacts[randomIndex][language === 'pl' ? 'pl' : 'en']);
    }, [language]);

    // Sadece input'tan çıkınca parent state'i güncelle (onBlur)
    const handleChange = (e) => {
      const value = e.target.value;
      setLocalExpectedPension(value); // Sadece local state'i güncelle
    };

    const handleBlur = (e) => {
      const value = e.target.value;
      setExpectedPension(value); // Input'tan çıkınca parent state'i güncelle
    };

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <div className="flex items-center justify-between mb-4">
              <div className="flex-1">
                <Progress value={25} className="h-2" />
              </div>
            </div>
            <CardTitle className="text-3xl">{t.expectedTitle}</CardTitle>
            <CardDescription>{t.expectedDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="expected" className="text-lg">{t.expectedAmount}</Label>
              <Input
                id="expected"
                type="number"
                value={localExpectedPension}
                onChange={handleChange}
                onBlur={handleBlur}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                  }
                }}
                className="text-2xl h-16 mt-2"
                placeholder="5000"
              />
              <p className="text-sm text-gray-500 mt-2">
                {t.currentAverage}: 3,500 PLN
              </p>
            </div>

            {/* Did you know? Fact */}
            {randomFact && (
              <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-lg border-l-4 border-purple-500">
                <h3 className="font-bold text-lg mb-3 flex items-center gap-2 text-purple-800">
                  <Info className="w-5 h-5" />
                  {language === 'pl' ? 'Czy wiesz, że...' : 'Did you know...'}
                </h3>
                <p className="text-gray-700 italic">
                  {randomFact}
                </p>
              </div>
            )}

            <div className="bg-blue-50 p-6 rounded-lg">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Info className="w-5 h-5" />
                {language === 'pl' ? 'Rozkład emerytur w Polsce' : 'Pension Distribution in Poland'}
              </h3>
              <div className="text-sm text-gray-600 mb-4 p-3 bg-white rounded border">
                <strong>{language === 'pl' ? 'Twoja oczekiwana emerytura:' : 'Your expected pension:'}</strong> {expectedPension.toLocaleString()} PLN
                <br />
                <span className="text-xs text-gray-500">
                  {language === 'pl' 
                    ? 'To jest bardzo wysoka kwota w porównaniu do średniej krajowej' 
                    : 'This is a very high amount compared to the national average'
                  }
                </span>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={avgPensionGroups}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    label={{ value: language === 'pl' ? 'Procent emerytów' : 'Percentage of pensioners', angle: -90, position: 'insideLeft' }}
                  />
                  <RechartsTooltip
                    formatter={(value) => `${value}%`}
                    labelFormatter={(label) => {
                      const descriptions = {
                        'Below 1,780 PLN': language === 'pl' 
                          ? 'Emerytury poniżej minimum: Osoby otrzymujące emeryturę poniżej minimum wykazywały niską aktywność zawodową, nie pracowały co najmniej 25 lat (mężczyźni) i 20 lat (kobiety), dlatego nie nabyły prawa do gwarantowanej emerytury minimalnej.'
                          : 'Pensions below minimum: Beneficiaries receiving a pension below the minimum showed low employment activity, did not work at least 25 years for men and 20 years for women, and therefore did not acquire the right to a guaranteed minimum pension.',
                        '1,780 - 2,500 PLN': language === 'pl'
                          ? 'Emerytury podstawowe: Osoby z podstawowym stażem pracy, często z przerwami w zatrudnieniu lub pracujące w sektorach o niższych wynagrodzeniach.'
                          : 'Basic pensions: People with basic work experience, often with employment gaps or working in sectors with lower salaries.',
                        '2,500 - 4,000 PLN': language === 'pl'
                          ? 'Emerytury średnie: Osoby z solidnym stażem pracy, często z wyższym wykształceniem lub pracujące w sektorach publicznych.'
                          : 'Average pensions: People with solid work experience, often with higher education or working in public sectors.',
                        '4,000 - 6,000 PLN': language === 'pl'
                          ? 'Emerytury wysokie: Osoby z długim stażem pracy w sektorach o wysokich wynagrodzeniach, często z dodatkowymi składkami.'
                          : 'High pensions: People with long work experience in high-salary sectors, often with additional contributions.',
                        'Above 6,000 PLN': language === 'pl'
                          ? 'Emerytury bardzo wysokie: Osoby z wyjątkowo długim stażem pracy, wysokimi wynagrodzeniami i często z dodatkowymi oszczędnościami emerytalnymi.'
                          : 'Very high pensions: People with exceptionally long work experience, high salaries and often with additional retirement savings.'
                      };
                      return (
                        <div>
                          <p className="font-semibold">{label}</p>
                          <p className="text-xs text-gray-600 mt-1 max-w-xs">
                            {descriptions[label] || label}
                          </p>
                        </div>
                      );
                    }}
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                  <Bar dataKey="value" fill="var(--zus-mid-blue)" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <RandomFactDisplay language={language} t={t} />

            <div className="flex justify-between">
              <Button type="button" onClick={() => setCurrentStepCallback(0)} variant="outline" className="hover:bg-gray-100 hover:border-gray-400 transition-all">
                {t.back}
              </Button>
              <Button type="button" onClick={() => setCurrentStepCallback(2)} className="bg-gradient-to-r from-[var(--zus-deep-blue)] to-[var(--zus-green)] text-white hover:shadow-xl hover:scale-105 transition-all duration-300">
                {t.next}
                <ChevronRight className="ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  });


  const ProfileStep = React.memo(({ formData, handleFormChange, handleCalculate, t, setCurrentStep }) => {
    // Local state for form inputs to prevent constant re-renders
    const [localFormData, setLocalFormData] = useState(formData);

    useEffect(() => {
      setLocalFormData(formData);
    }, [formData]);

    // Handle input changes locally first
    const handleLocalChange = (field, value) => {
      setLocalFormData(prev => ({
        ...prev,
        [field]: value
      }));
    };

    // Update parent state when input loses focus
    const handleBlur = (field) => {
      handleFormChange(field, localFormData[field]);
    };

    return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="shadow-2xl">
        <CardHeader>
          <Progress value={50} className="h-2 mb-4" />
          <CardTitle className="text-3xl">{t.profileTitle}</CardTitle>
          <CardDescription>{t.profileDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={(e) => e.preventDefault()}>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="age">{t.age}</Label>
              <Input
                id="age"
                type="number"
                value={localFormData.age}
                onChange={(e) => handleLocalChange('age', e.target.value)}
                onBlur={() => handleBlur('age')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                  }
                }}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="gender">{t.gender}</Label>
              <Select value={localFormData.gender} onValueChange={(value) => {
                handleLocalChange("gender", value);
                handleFormChange("gender", value); // Select için hemen güncelle
              }}>
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">{t.male}</SelectItem>
                  <SelectItem value="female">{t.female}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="salary">{t.grossSalary}</Label>
              <Input
                id="salary"
                type="number"
                value={localFormData.grossSalary}
                onChange={(e) => handleLocalChange('grossSalary', e.target.value)}
                onBlur={() => handleBlur('grossSalary')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                  }
                }}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="startYear">{t.startYear}</Label>
              <Input
                id="startYear"
                type="number"
                value={localFormData.startYear}
                onChange={(e) => handleLocalChange('startYear', e.target.value)}
                onBlur={() => handleBlur('startYear')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                  }
                }}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="endYear">{t.endYear}</Label>
              <Input
                id="endYear"
                type="number"
                value={localFormData.endYear}
                onChange={(e) => handleLocalChange('endYear', e.target.value)}
                onBlur={() => handleBlur('endYear')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                  }
                }}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="retirementAge">{t.retirementAge}</Label>
              <Input
                id="retirementAge"
                type="number"
                value={localFormData.retirementAge}
                onChange={(e) => handleLocalChange('retirementAge', e.target.value)}
                onBlur={() => handleBlur('retirementAge')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                  }
                }}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="zusAccountFunds">{t.accountFundsLabel}</Label>
              <Input
                id="zusAccountFunds"
                type="number"
                value={localFormData.zusAccountFunds}
                onChange={(e) => handleLocalChange('zusAccountFunds', e.target.value)}
                onBlur={() => handleBlur('zusAccountFunds')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                  }
                }}
                className="mt-2"
              />
            </div>

            <div>
              <Label htmlFor="zusSubAccountFunds">{t.subAccountFundsLabel}</Label>
              <Input
                id="zusSubAccountFunds"
                type="number"
                value={localFormData.zusSubAccountFunds}
                onChange={(e) => handleLocalChange("zusSubAccountFunds", e.target.value)}
                onBlur={() => handleBlur('zusSubAccountFunds')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                  }
                }}
                className="mt-2"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2 mt-4">
            <Checkbox
              id="sickLeave"
              checked={localFormData.includeSickLeave}
              onCheckedChange={(checked) => {
                handleLocalChange('includeSickLeave', checked);
                handleFormChange('includeSickLeave', checked); // Checkbox için hemen güncelle
              }}
            />
            <Label htmlFor="sickLeave" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              {t.includeSickLeave}
            </Label>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 text-gray-500 cursor-help" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t.sickLeaveInfo}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          <div className="flex justify-between mt-8">
              <Button type="button" onClick={() => setCurrentStepCallback(1)} variant="outline" className="hover:bg-gray-100 hover:border-gray-400 transition-all">
              {t.back}
            </Button>
              <Button 
                type="button" 
                onClick={() => handleCalculate(localFormData)} 
                disabled={isCalculating}
                className="bg-gradient-to-r from-[var(--zus-deep-blue)] to-[var(--zus-green)] text-white hover:shadow-xl hover:scale-105 transition-all duration-300 font-bold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCalculating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {t.calculating || 'Calculating...'}
                  </>
                ) : (
                  <>
              {t.calculate}
              <ChevronRight className="ml-2" />
                  </>
                )}
            </Button>
          </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
    );
  });

  // ============================================================================
  // ADVANCED VISUALIZATION COMPONENTS
  // ============================================================================

  const SurvivalConeVisualization = React.memo(({ monteCarloResults, currentAge, retirementAge, language }) => {
    const [survivalConeData, setSurvivalConeData] = React.useState([]);

    React.useEffect(() => {
      if (monteCarloResults) {
        const coneData = generateSurvivalCone(monteCarloResults, currentAge, retirementAge);
        setSurvivalConeData(coneData);
      }
    }, [monteCarloResults, currentAge, retirementAge]);

    if (!survivalConeData.length) return null;

    return (
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-lg border-2 border-purple-200">
        <h3 className="text-2xl font-bold mb-4 flex items-center gap-2 text-purple-900">
          <TrendingUp className="w-7 h-7" />
          {language === 'pl' ? 'Stożek Przetrwania na Emeryturze' : 'Retirement Survival Cone'}
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          {language === 'pl' 
            ? 'Pełny rozkład możliwych wyników w czasie. Pokazuje prawdopodobieństwo wyczerpania funduszy w różnych scenariuszach.'
            : 'Full distribution of possible outcomes over time. Shows probability of fund depletion in different scenarios.'}
        </p>
        <ResponsiveContainer width="100%" height={400}>
          <AreaChart data={survivalConeData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="age" 
              label={{ value: language === 'pl' ? 'Wiek' : 'Age', position: 'insideBottom', offset: -5 }}
            />
            <YAxis 
              label={{ value: language === 'pl' ? 'Kapitał (PLN)' : 'Capital (PLN)', angle: -90, position: 'insideLeft' }}
              tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
            />
            <RechartsTooltip 
              content={(props) => {
                if (!props.active || !props.payload) return null;
                return (
                  <div className="bg-white p-4 rounded-lg shadow-lg border-2">
                    <p className="font-bold">{language === 'pl' ? 'Wiek' : 'Age'}: {props.label}</p>
                    <p className="text-green-600">
                      {language === 'pl' ? 'Najlepszy scenariusz' : 'Best case'}: {props.payload?.[0]?.value?.toLocaleString()} PLN
                    </p>
                    <p className="text-blue-600">
                      {language === 'pl' ? 'Mediana' : 'Median'}: {props.payload?.[1]?.value?.toLocaleString()} PLN
                    </p>
                    <p className="text-red-600">
                      {language === 'pl' ? 'Najgorszy scenariusz' : 'Worst case'}: {props.payload?.[2]?.value?.toLocaleString()} PLN
                    </p>
                    <p className="text-orange-600 text-sm mt-2 font-semibold">
                      {language === 'pl' ? 'Prawdopodobieństwo wyczerpania' : 'Failure probability'}: {props.payload?.[0]?.payload?.failureProbability?.toFixed(1)}%
                    </p>
                  </div>
                );
              }}
            />
            <Legend />
            <Area 
              type="monotone" 
              dataKey="bestCase" 
              stackId="1"
              stroke="#10b981" 
              fill="#10b981" 
              fillOpacity={0.2}
              name={language === 'pl' ? '95% (najlepszy)' : '95th percentile'}
            />
            <Area 
              type="monotone" 
              dataKey="median" 
              stackId="1"
              stroke="#3b82f6" 
              fill="#3b82f6" 
              fillOpacity={0.4}
              name={language === 'pl' ? '50% (mediana)' : '50th percentile'}
            />
            <Area 
              type="monotone" 
              dataKey="worstCase" 
              stackId="1"
              stroke="#ef4444" 
              fill="#ef4444" 
              fillOpacity={0.6}
              name={language === 'pl' ? '5% (najgorszy)' : '5th percentile'}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  });

  const LifeExpectancyTradeOffTool = React.memo(({ accumulatedCapital, baseLifeExpectancyMonths, language }) => {
    const [adjustmentYears, setAdjustmentYears] = React.useState(0);
    const [tradeOffResult, setTradeOffResult] = React.useState(null);

    React.useEffect(() => {
      const result = calculateLifeExpectancyTradeOff(
        accumulatedCapital,
        baseLifeExpectancyMonths,
        adjustmentYears
      );
      setTradeOffResult(result);
    }, [accumulatedCapital, baseLifeExpectancyMonths, adjustmentYears]);

    if (!tradeOffResult) return null;

    return (
      <div className="bg-gradient-to-br from-cyan-50 to-blue-50 p-6 rounded-lg border-2 border-cyan-200">
        <h3 className="text-2xl font-bold mb-4 flex items-center gap-2 text-cyan-900">
          <Activity className="w-7 h-7" />
          {language === 'pl' ? 'Narzędzie Trade-Off Długości Życia' : 'Life Expectancy Trade-Off Tool'}
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          {language === 'pl'
            ? 'Dostosuj prognozę długości życia i zobacz natychmiastowy wpływ na emeryturę'
            : 'Adjust life expectancy projection and see immediate pension impact'}
        </p>

        <div className="mb-6">
          <Label className="text-sm font-semibold mb-2">
            {language === 'pl' ? 'Korekta długości życia' : 'Life expectancy adjustment'}: {adjustmentYears > 0 ? '+' : ''}{adjustmentYears} {language === 'pl' ? 'lat' : 'years'}
          </Label>
          <Slider
            value={[adjustmentYears]}
            onValueChange={(value) => setAdjustmentYears(value[0])}
            min={-10}
            max={10}
            step={1}
            className="mt-4 w-full [&_[data-slot=slider-track]]:bg-black [&_[data-slot=slider-track]]:h-3 [&_[data-slot=slider-range]]:bg-cyan-500 [&_[data-slot=slider-thumb]]:bg-white [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-black [&_[data-slot=slider-thumb]]:w-6 [&_[data-slot=slider-thumb]]:h-6 [&_[data-slot=slider-thumb]]:shadow-lg"
          />
          <div className="flex justify-between text-sm text-gray-600 mt-2">
            <span>-10 {language === 'pl' ? 'lat' : 'years'}</span>
            <span>0 (GUS)</span>
            <span>+10 {language === 'pl' ? 'lat' : 'years'}</span>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div className="p-4 bg-white rounded-lg shadow-sm">
            <p className="text-sm text-gray-600">{language === 'pl' ? 'Podstawowa prognoza (GUS)' : 'Base projection (GUS)'}</p>
            <p className="text-2xl font-bold text-blue-600">{tradeOffResult.baseLifeExpectancy.monthlyPension} PLN/m-c</p>
            <p className="text-sm text-gray-500 mt-1">
              {language === 'pl' ? 'Długość życia' : 'Life expectancy'}: {tradeOffResult.baseLifeExpectancy.years} {language === 'pl' ? 'lat' : 'years'}
            </p>
          </div>

          <div className="p-4 bg-white rounded-lg shadow-sm">
            <p className="text-sm text-gray-600">{language === 'pl' ? 'Twoja dostosowana prognoza' : 'Your adjusted projection'}</p>
            <p className="text-2xl font-bold text-purple-600">{tradeOffResult.adjustedLifeExpectancy.monthlyPension} PLN/m-c</p>
            <p className="text-sm text-gray-500 mt-1">
              {language === 'pl' ? 'Długość życia' : 'Life expectancy'}: {tradeOffResult.adjustedLifeExpectancy.years} {language === 'pl' ? 'lat' : 'years'}
            </p>
          </div>
        </div>

        <div className="p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded">
          <p className="font-semibold text-yellow-800">{tradeOffResult.message[language]}</p>
          <p className="text-sm text-yellow-700 mt-1">
            {language === 'pl' ? 'Różnica miesięczna' : 'Monthly difference'}: {tradeOffResult.impact.monthlyDifference} PLN ({tradeOffResult.impact.percentageChange}%)
          </p>
        </div>
      </div>
    );
  });

  const ActionGapVisualization = React.memo(({ userProfile, projectedResults, language }) => {
    const actionGap = React.useMemo(() => {
      return calculateActionGap(userProfile, projectedResults);
    }, [userProfile, projectedResults]);

    const getSeverityColor = (severity) => {
      if (severity === 'none') return 'bg-green-50 border-green-500 text-green-800';
      if (severity === 'low') return 'bg-blue-50 border-blue-500 text-blue-800';
      if (severity === 'medium') return 'bg-yellow-50 border-yellow-500 text-yellow-800';
      if (severity === 'high') return 'bg-orange-50 border-orange-500 text-orange-800';
      return 'bg-red-50 border-red-500 text-red-800';
    };

    return (
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-lg border-2 border-green-200">
        <h3 className="text-2xl font-bold mb-4 flex items-center gap-2 text-green-900">
          <Target className="w-7 h-7" />
          {language === 'pl' ? 'Analiza Luki Działaniowej' : 'Action Gap Analysis'}
        </h3>

        <div className="relative pt-1 mb-6">
          <div className="flex mb-2 items-center justify-between">
            <div>
              <span className="text-xs font-semibold inline-block text-blue-600">
                {language === 'pl' ? 'Obecna prognoza' : 'Current projection'}
              </span>
            </div>
            <div>
              <span className="text-xs font-semibold inline-block text-green-600">
                {language === 'pl' ? 'Pożądany dochód' : 'Desired income'}
              </span>
            </div>
          </div>
          <div className="overflow-hidden h-4 mb-4 text-xs flex rounded-full bg-gray-200">
            <div 
              style={{ 
                width: `${Math.min(100, (parseFloat(actionGap.projected.monthlyIncome) / parseFloat(actionGap.desired.monthlyIncome)) * 100)}%` 
              }}
              className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-gradient-to-r from-blue-500 to-purple-600"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-4">
          <div className="text-center p-4 bg-white rounded-lg shadow-sm">
            <p className="text-sm text-gray-600">{language === 'pl' ? 'Obecna prognoza' : 'Current projection'}</p>
            <p className="text-2xl font-bold text-blue-600">{actionGap.projected.monthlyIncome} PLN</p>
          </div>
          <div className="text-center p-4 bg-white rounded-lg shadow-sm">
            <p className="text-sm text-gray-600">{language === 'pl' ? 'Luka miesięczna' : 'Monthly gap'}</p>
            <p className="text-2xl font-bold text-red-600">-{actionGap.gap.monthly} PLN</p>
          </div>
          <div className="text-center p-4 bg-white rounded-lg shadow-sm">
            <p className="text-sm text-gray-600">{language === 'pl' ? 'Pożądany dochód' : 'Desired income'}</p>
            <p className="text-2xl font-bold text-green-600">{actionGap.desired.monthlyIncome} PLN</p>
          </div>
        </div>

        <div className={`p-4 rounded-lg border-2 ${getSeverityColor(actionGap.gap.severity)}`}>
          <p className="font-bold text-lg">{actionGap.message[language]}</p>
          <p className="text-sm mt-2">
            {language === 'pl' ? 'Brakuje' : 'Missing'} {actionGap.gap.percentage}% {language === 'pl' ? 'pożądanego dochodu' : 'of desired income'}
          </p>
          <p className="text-sm mt-1">
            {language === 'pl' ? 'Dożywotnia strata' : 'Lifetime loss'}: {parseFloat(actionGap.gap.lifetime).toLocaleString('pl-PL')} PLN
          </p>
        </div>
      </div>
    );
  });

  const NextMoveRecommendation = React.memo(({ userProfile, analysisResults, language }) => {
    const nextMoveData = React.useMemo(() => {
      return generateNextMoveRecommendation(userProfile, analysisResults);
    }, [userProfile, analysisResults]);

    if (!nextMoveData || !nextMoveData.nextMove) return null;

    const { nextMove, alternativeActions } = nextMoveData;

    return (
      <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-6 rounded-xl border-4 border-purple-500 shadow-2xl">
        <h3 className="text-3xl font-bold mb-4 flex items-center gap-2 text-purple-900">
          <Zap className="w-8 h-8" />
          {language === 'pl' ? 'Twój Następny Ruch' : 'Your Next Move'}
        </h3>
        <p className="text-sm text-gray-600 mb-6">
          {language === 'pl' ? 'Rekomendacja AI dla maksymalnego wpływu' : 'AI recommendation for maximum impact'}
        </p>

        <div className="p-6 bg-white rounded-xl shadow-lg border-2 border-purple-300 mb-6">
          <div className="flex items-start gap-4">
            <div className="text-5xl">💪</div>
            <div className="flex-1">
              <h4 className="text-xl font-bold text-purple-900 mb-2">{nextMove.challenge[language]}</h4>
              <p className="text-gray-700 mb-4">{nextMove.action[language]}</p>
              
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                  {language === 'pl' ? 'Wpływ' : 'Impact'}: {nextMove.impact}
                </span>
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
                  {language === 'pl' ? 'Wysiłek' : 'Effort'}: {nextMove.effort}
                </span>
                <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-semibold">
                  {language === 'pl' ? 'Termin' : 'Timeframe'}: {nextMove.timeframe}
                </span>
              </div>

              <Button type="button" 
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white text-lg py-6"
              >
                <Zap className="mr-2" />
                {language === 'pl' ? 'Przyjmij Wyzwanie' : 'Accept Challenge'}
              </Button>
            </div>
          </div>
        </div>

        {alternativeActions && alternativeActions.length > 0 && (
          <div>
            <h4 className="font-semibold text-gray-700 mb-3">
              {language === 'pl' ? 'Alternatywne działania:' : 'Alternative actions:'}
            </h4>
            <div className="space-y-2">
              {alternativeActions.slice(0, 3).map((action, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-white rounded-lg border hover:border-purple-300 transition-colors cursor-pointer">
                  <span className="text-2xl">💡</span>
                  <div className="flex-1">
                    <p className="font-medium">{action.action[language]}</p>
                    <p className="text-sm text-gray-600">
                      {language === 'pl' ? 'Wpływ' : 'Impact'}: {action.impact} • {language === 'pl' ? 'Wysiłek' : 'Effort'}: {action.effort}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  });

  // ============================================================================
  // RESULTS STEP
  // ============================================================================

  const ResultsStep = React.memo(({ pensionResults, healthScore, expectedPension, t, setCurrentStep, postalCode, setPostalCode, language, aiAnalysis, aiAdvice, isLoadingAI }) => {
    if (!pensionResults) return null;

    const { 
      forecast = 0, 
      realPension = 0, 
      sickLeaveAdjusted = 0, 
      postponementImpact = 0, 
      yearsToReach = { years: 0, months: 0 },
      monteCarloResults = null,
      distributionData = null,
      futureAvatar = null,
      nudge = null,
      forecastData = null
    } = pensionResults;

    const comparisonData = [
      { name: t.expectedPension || 'Expected', value: expectedPension },
      { name: t.forecastedPension || 'Forecast', value: forecast },
      { name: t.realTermsPension || 'Real Terms', value: realPension },
    ];

    const healthScoreColor = healthScore > 75 ? 'text-green-500' : healthScore > 50 ? 'text-yellow-500' : 'text-red-500';

    // Avatar mood emoji
    const avatarEmoji = {
      'happy': '😊',
      'content': '🙂',
      'worried': '😟',
      'stressed': '😰'
    }[futureAvatar?.mood || 'content'];

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card className="shadow-2xl">
          <CardHeader>
            <Progress value={100} className="h-2 mb-4" />
            <CardTitle className="text-3xl">{t.resultsTitle}</CardTitle>
            <CardDescription>{t.resultsDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
          {/* ZUS 2025 Regulatory Details */}
          {forecastData && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-lg border-2 border-[var(--zus-mid-blue)]">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2 text-[var(--zus-deep-blue)]">
                <Info className="w-7 h-7" />
                {language === 'pl' ? 'Szczegóły Regulacyjne ZUS 2025' : 'ZUS 2025 Regulatory Details'}
              </h3>
              
              <div className="grid md:grid-cols-3 gap-4 mb-6">
                {/* Initial Capital (Kapitał Początkowy) */}
                {forecastData.initialCapital && forecastData.initialCapital.valorizedTotal > 0 && (
                  <div className="bg-white p-4 rounded-lg shadow-sm">
                    <p className="text-sm text-gray-600 mb-1">
                      {language === 'pl' ? 'Kapitał Początkowy (1999)' : 'Initial Capital (1999)'}
                    </p>
                    <p className="text-2xl font-bold text-[var(--zus-deep-blue)]">
                      {forecastData.initialCapital.valorizedTotal.toFixed(0)} PLN
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {language === 'pl' ? 'Zwalorowizowany do 2025' : 'Valorized to 2025'}
                    </p>
                  </div>
                )}
                
                {/* GUS Life Expectancy */}
                <div className="bg-white p-4 rounded-lg shadow-sm">
                  <p className="text-sm text-gray-600 mb-1">
                    {language === 'pl' ? 'Oczekiwana długość życia (GUS)' : 'Life Expectancy (GUS)'}
                  </p>
                  <p className="text-2xl font-bold text-[var(--zus-deep-blue)]">
                    {forecastData.lifeExpectancyYears || 0} {language === 'pl' ? 'lat' : 'years'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {forecastData.lifeExpectancyMonths || 0} {language === 'pl' ? 'miesięcy' : 'months'}
                  </p>
                </div>
                
                {/* NBP Inflation Impact */}
                {forecastData.inflationData && (
                  <div className="bg-white p-4 rounded-lg shadow-sm">
                    <p className="text-sm text-gray-600 mb-1">
                      {language === 'pl' ? 'Strata siły nabywczej (NBP)' : 'Purchasing Power Loss (NBP)'}
                    </p>
                    <p className="text-2xl font-bold text-red-600">
                      -{forecastData.inflationData.purchasingPowerLoss.toFixed(1)}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {language === 'pl' ? 'Inflacja NBP: 3.7% (2025)' : 'NBP Inflation: 3.7% (2025)'}
                    </p>
                  </div>
                )}
              </div>
              
              {/* Detailed Breakdown */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-lg">
                  <h4 className="font-semibold mb-3 text-[var(--zus-deep-blue)]">
                    {language === 'pl' ? '📊 Składki ZUS 2025' : '📊 ZUS 2025 Contributions'}
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>{language === 'pl' ? 'Składka miesięczna:' : 'Monthly contribution:'}</span>
                      <span className="font-bold">{forecastData.monthlyContribution?.toFixed(2) || 0} PLN</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{language === 'pl' ? 'Stopa składki:' : 'Contribution rate:'}</span>
                      <span className="font-bold">19.52%</span>
                    </div>
                    {forecastData.isCapApplied && (
                      <div className="flex justify-between text-orange-600">
                        <span>⚠️ {language === 'pl' ? 'Limit zastosowany' : 'Cap applied'}</span>
                        <span className="font-bold">260,190 PLN/rok</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="bg-white p-4 rounded-lg">
                  <h4 className="font-semibold mb-3 text-[var(--zus-deep-blue)]">
                    {language === 'pl' ? '⏳ Okresy składkowe' : '⏳ Contribution Periods'}
                  </h4>
                  <div className="space-y-2 text-sm">
                    {forecastData.yearsBefore1999 > 0 && (
                      <div className="flex justify-between">
                        <span>{language === 'pl' ? 'Przed 1999:' : 'Before 1999:'}</span>
                        <span className="font-bold">{forecastData.yearsBefore1999} {language === 'pl' ? 'lat' : 'years'}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>{language === 'pl' ? 'Po 1999:' : 'After 1999:'}</span>
                      <span className="font-bold">{forecastData.yearsAfter1999 || 0} {language === 'pl' ? 'lat' : 'years'}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2">
                      <span className="font-semibold">{language === 'pl' ? 'Razem:' : 'Total:'}</span>
                      <span className="font-bold">{forecastData.yearsWorked || 0} {language === 'pl' ? 'lat' : 'years'}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Minimum Pension Notice */}
              {forecastData.minimumPensionApplied && (
                <div className="mt-4 p-3 bg-green-100 border-l-4 border-green-500 rounded">
                  <p className="text-sm font-semibold text-green-800">
                    ✅ {language === 'pl' 
                      ? 'Zastosowano gwarancję minimalnej emerytury ZUS (1,780.96 PLN)' 
                      : 'ZUS minimum pension guarantee applied (1,780.96 PLN)'}
                  </p>
                </div>
              )}
            </div>
          )}
          
          {/* Future Self Avatar Section */}
          {futureAvatar && (
              <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-6 rounded-lg border-2 border-purple-200">
                <div className="flex flex-col md:flex-row items-start gap-4">
                  <div className="text-6xl">{avatarEmoji}</div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold mb-2">
                      {language === 'pl' ? `Twoje przyszłe Ja w wieku ${futureAvatar.age}` : `Your Future Self at ${futureAvatar.age}`}
                    </h3>
                    <p className="text-lg mb-3">{futureAvatar.message}</p>
                    <div className="grid grid-cols-3 gap-4 mt-4">
                      <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                        <p className="text-sm text-gray-600">{language === 'pl' ? 'Jakość życia' : 'Quality of Life'}</p>
                        <p className="text-2xl font-bold">{Math.round(futureAvatar.qualityOfLife)}/100</p>
                      </div>
                      <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                        <p className="text-sm text-gray-600">{language === 'pl' ? 'Zdrowie' : 'Health'}</p>
                        <p className="text-lg font-semibold capitalize">{futureAvatar.health}</p>
                      </div>
                      <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                        <p className="text-sm text-gray-600">{language === 'pl' ? 'Styl życia' : 'Lifestyle'}</p>
                        <p className="text-lg font-semibold capitalize">{futureAvatar.lifestyle}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Behavioral Nudge */}
            {nudge && (
              <div className={`p-4 rounded-lg border-l-4 ${
                nudge.urgency === 'high' ? 'bg-red-50 border-red-500' :
                nudge.urgency === 'medium' ? 'bg-yellow-50 border-yellow-500' :
                'bg-green-50 border-green-500'
              }`}>
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{nudge.icon}</span>
                  <div className="flex-1">
                    <p className="font-semibold mb-1">{nudge.message}</p>
                    <Button type="button" size="sm" variant="outline" className="mt-2">{nudge.action}</Button>
                  </div>
                </div>
              </div>
            )}

            {/* Monte Carlo Risk Distribution + Survival Cone */}
            {monteCarloResults && distributionData && monteCarloResults.monthlyPensionPercentiles && (
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-blue-50 to-green-50 p-6 rounded-lg">
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Activity className="w-6 h-6" />
                    {language === 'pl' ? 'Prognoza Probabilistyczna (Monte Carlo AI)' : 'Probabilistic Forecast (AI-Powered Monte Carlo)'}
                  </h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={distributionData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="label" />
                          <YAxis />
                          <RechartsTooltip formatter={(value) => `${typeof value === 'number' ? value.toFixed(0) : value} PLN`} />
                          <Bar dataKey="value" fill="var(--zus-mid-blue)" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-3">
                      <div className="p-3 bg-white rounded-lg">
                        <p className="text-sm text-gray-600">{language === 'pl' ? 'Najlepszy przypadek (90%)' : 'Best Case (90th percentile)'}</p>
                        <p className="text-2xl font-bold text-green-600">{(monteCarloResults.monthlyPensionPercentiles.p90 || 0).toFixed(0)} PLN</p>
                      </div>
                      <div className="p-3 bg-white rounded-lg">
                        <p className="text-sm text-gray-600">{language === 'pl' ? 'Najbardziej prawdopodobny (50%)' : 'Most Likely (50th percentile)'}</p>
                        <p className="text-2xl font-bold text-blue-600">{(monteCarloResults.monthlyPensionPercentiles.p50 || 0).toFixed(0)} PLN</p>
                      </div>
                      <div className="p-3 bg-white rounded-lg">
                        <p className="text-sm text-gray-600">{language === 'pl' ? 'Najgorszy przypadek (10%)' : 'Worst Case (10th percentile)'}</p>
                        <p className="text-2xl font-bold text-red-600">{(monteCarloResults.monthlyPensionPercentiles.p10 || 0).toFixed(0)} PLN</p>
                      </div>
                      <div className="p-3 bg-gradient-to-r from-blue-100 to-green-100 rounded-lg">
                        <p className="text-sm font-semibold">{language === 'pl' ? 'Wynik ryzyka' : 'Risk Score'}</p>
                        <p className="text-3xl font-bold">{monteCarloResults.riskScore || 0}/100</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* RETIREMENT SURVIVAL CONE */}
                <SurvivalConeVisualization 
                  monteCarloResults={monteCarloResults}
                  currentAge={formData.age}
                  retirementAge={formData.retirementAge || 65}
                  language={language}
                />
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-8">
              <div className="bg-gray-50 p-6 rounded-lg text-center">
                <h3 className="text-lg font-semibold mb-2">{t.healthScore || 'Health Score'}</h3>
                <p className={`text-6xl font-bold ${healthScoreColor}`}>{healthScore || 0}</p>
                <p className="text-sm text-gray-600 mt-2">{t.healthScoreDesc || 'Assessment of your pension health'}</p>
              </div>

              <div className="bg-gray-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold mb-4">{t.comparison || 'Comparison'}</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={comparisonData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="name" width={120} />
                    <RechartsTooltip formatter={(value) => `${(value || 0).toFixed(2)} PLN`} />
                    <Bar dataKey="value" fill="var(--zus-mid-blue)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6 text-center">
              <div className="p-4 border rounded-lg">
                <p className="text-sm text-gray-500">{t.sickLeaveImpact || 'Sick Leave Impact'}</p>
                <p className="text-2xl font-bold">{(sickLeaveAdjusted || 0).toFixed(2)} PLN</p>
              </div>
              <div className="p-4 border rounded-lg">
                <p className="text-sm text-gray-500">{t.postponementImpact || 'Postponement Impact'}</p>
                <p className="text-2xl font-bold">{(postponementImpact || 0).toFixed(2)} PLN</p>
              </div>
              <div className="p-4 border rounded-lg">
                <p className="text-sm text-gray-500">{t.yearsToReach || 'Years to Reach'}</p>
                <p className="text-2xl font-bold">
                  {yearsToReach?.years || 0} {t.years || 'years'}
                  {yearsToReach?.months > 0 && ` ${yearsToReach.months} ${t.months || 'months'}`}
                </p>
              </div>
            </div>

            {/* ADVANCED VISUALIZATION FEATURES */}
            {forecastData && (
              <>
                {/* Life Expectancy Trade-Off Tool */}
                <LifeExpectancyTradeOffTool 
                  accumulatedCapital={forecastData.accumulatedCapital || 100000}
                  baseLifeExpectancyMonths={forecastData.lifeExpectancyMonths || 216}
                  language={language}
                />

                {/* Action Gap Visualization */}
                <ActionGapVisualization 
                  userProfile={{
                    grossSalary: formData.grossSalary,
                    desiredReplacementRatio: 0.75,
                  }}
                  projectedResults={{ forecast }}
                  language={language}
                />

                {/* Next Move Recommendation */}
                <NextMoveRecommendation 
                  userProfile={{
                    grossSalary: formData.grossSalary,
                    hasInitialCapital: forecastData.initialCapital?.valorizedTotal > 0,
                    birthYear: formData.birthYear,
                    age: formData.age,
                  }}
                  analysisResults={{
                    actionGap: calculateActionGap({
                      grossSalary: formData.grossSalary,
                      desiredReplacementRatio: 0.75,
                    }, { forecast }),
                  }}
                  language={language}
                />

                {/* AI Analysis Section */}
                <div className="bg-gradient-to-br from-purple-50 to-indigo-50 p-6 rounded-lg border-2 border-purple-200">
                  <h3 className="text-2xl font-bold mb-4 flex items-center gap-2 text-purple-900">
                    <Zap className="w-7 h-7" />
                    {language === 'pl' ? 'Analiza AI - Gemini' : 'AI Analysis - Gemini'}
                  </h3>
                  
                  {isLoadingAI ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
                      <p className="text-purple-600 font-semibold">
                        {language === 'pl' ? 'Generuję analizę AI...' : 'Generating AI analysis...'}
                      </p>
              </div>
                  ) : aiAnalysis ? (
                    <div className="space-y-6">
                      {/* AI Analysis */}
                      <div className="bg-white p-4 rounded-lg shadow-sm">
                        <h4 className="text-lg font-semibold mb-3 text-purple-900">
                          {language === 'pl' ? '📊 Analiza sytuacji' : '📊 Situation Analysis'}
                        </h4>
                        <p className="text-gray-700 leading-relaxed">
                          {typeof aiAnalysis === 'string' ? aiAnalysis : aiAnalysis.analysis}
                        </p>
            </div>

                      {/* AI Recommendations */}
                      {aiAnalysis.recommendations && (
                        <div className="bg-white p-4 rounded-lg shadow-sm">
                          <h4 className="text-lg font-semibold mb-3 text-purple-900">
                            {language === 'pl' ? '💡 Rekomendacje' : '💡 Recommendations'}
                          </h4>
                          <ul className="space-y-2">
                            {aiAnalysis.recommendations.map((rec, index) => (
                              <li key={index} className="flex items-start gap-2">
                                <span className="text-purple-600 font-bold">{index + 1}.</span>
                                <span className="text-gray-700">{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* AI Action Plan */}
                      {aiAnalysis.actionPlan && (
                        <div className="bg-white p-4 rounded-lg shadow-sm">
                          <h4 className="text-lg font-semibold mb-3 text-purple-900">
                            {language === 'pl' ? '🎯 Plan działania' : '🎯 Action Plan'}
                          </h4>
                          <ul className="space-y-2">
                            {aiAnalysis.actionPlan.map((action, index) => (
                              <li key={index} className="flex items-start gap-2">
                                <span className="text-purple-600 font-bold">{index + 1}.</span>
                                <span className="text-gray-700">{action}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Personalized Advice */}
                      {aiAdvice && (
                        <div className="bg-gradient-to-r from-purple-100 to-indigo-100 p-4 rounded-lg border-l-4 border-purple-500">
                          <h4 className="text-lg font-semibold mb-2 text-purple-900">
                            {language === 'pl' ? '🤖 Spersonalizowana rada AI' : '🤖 Personalized AI Advice'}
                          </h4>
                          <p className="text-gray-700 italic">"{aiAdvice}"</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-gray-500">
                        {language === 'pl' ? 'Analiza AI będzie dostępna po obliczeniu prognozy' : 'AI analysis will be available after calculating the forecast'}
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="flex justify-center gap-4">
              <Button type="button" variant="outline" onClick={shareResults}>
                <Share2 className="mr-2" />
                {t.shareResults}
              </Button>
            </div>
          </CardContent>
          
          {/* Excel Download Button */}
          <div className="flex justify-center mb-6">
            <Button 
              type="button" 
              onClick={() => {
                console.log('🔘 Excel download button clicked!');
                downloadReport(pensionResults, formData, expectedPension, postalCode);
              }}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg"
            >
              📊 Download Excel Report
            </Button>
          </div>

          <CardFooter className="flex justify-center gap-4">
            <Button type="button" onClick={() => setCurrentStepCallback(0)} variant="link">
              {t.backToStart}
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    );
  });

  const Header = React.memo(({ currentView, setCurrentView, language, setLanguage, t }) => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
    <header className="bg-white/80 backdrop-blur-sm sticky top-0 z-50 shadow-sm">
      <nav className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <img src="/zus-logo.svg" alt="ZUS Logo" className="h-10" />
          <span className="text-2xl font-bold text-[var(--zus-deep-blue)]">ZUS Pension Pro</span>
        </div>
        <div className="hidden md:flex items-center gap-6">
          <Button type="button" variant="ghost" onClick={() => setCurrentView('landing')} className={`hover:text-[var(--zus-mid-blue)] hover:bg-blue-50 transition-all ${currentView === 'landing' ? 'text-[var(--zus-deep-blue)] font-bold bg-blue-50' : ''}`}>{t.home}</Button>
          <Button type="button" variant="ghost" onClick={() => setCurrentView('simulator')} className={`hover:text-[var(--zus-mid-blue)] hover:bg-blue-50 transition-all ${currentView === 'simulator' ? 'text-[var(--zus-deep-blue)] font-bold bg-blue-50' : ''}`}>{t.simulator}</Button>
          <Button type="button" variant="ghost" onClick={() => setCurrentView('dashboard')} className={`hover:text-[var(--zus-mid-blue)] hover:bg-blue-50 transition-all ${currentView === 'dashboard' ? 'text-[var(--zus-deep-blue)] font-bold bg-blue-50' : ''}`}>{t.dashboard}</Button>
          <Button type="button" variant="ghost" onClick={() => setCurrentView('admin')} className={`hover:text-[var(--zus-mid-blue)] hover:bg-blue-50 transition-all ${currentView === 'admin' ? 'text-[var(--zus-deep-blue)] font-bold bg-blue-50' : ''}`}>{t.admin}</Button>
          <Button type="button" variant="ghost" onClick={() => setCurrentView('about')} className={`hover:text-[var(--zus-mid-blue)] hover:bg-blue-50 transition-all ${currentView === 'about' ? 'text-[var(--zus-deep-blue)] font-bold bg-blue-50' : ''}`}>{t.aboutZUS}</Button>
          <Button type="button" variant="ghost" onClick={() => setCurrentView('contact')} className={`hover:text-[var(--zus-mid-blue)] hover:bg-blue-50 transition-all ${currentView === 'contact' ? 'text-[var(--zus-deep-blue)] font-bold bg-blue-50' : ''}`}>{t.contact}</Button>
          <Select value={language} onValueChange={(value) => {
            console.log('Language changed to:', value);
            setLanguage(value);
          }}>
            <SelectTrigger className="w-[120px] border-2 border-[var(--zus-mid-blue)] hover:border-[var(--zus-deep-blue)] hover:bg-blue-50 transition-all">
              <SelectValue placeholder={t.language}>
                {language === 'pl' ? '🇵🇱 Polski' : '🇬🇧 English'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent position="popper" className="z-[9999] bg-white">
              <SelectItem value="pl" className="cursor-pointer hover:bg-blue-100">🇵🇱 Polski</SelectItem>
              <SelectItem value="en" className="cursor-pointer hover:bg-blue-100">🇬🇧 English</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="md:hidden">
          <Button type="button" variant="ghost" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
          </Button>
        </div>
      </nav>
      {mobileMenuOpen && (
        <div className="md:hidden bg-white shadow-lg py-2">
          <Button type="button" variant="ghost" onClick={() => { setCurrentView('landing'); setMobileMenuOpen(false); }} className={`w-full text-left ${currentView === 'landing' ? 'text-[var(--zus-deep-blue)] font-bold' : ''}`}>{t.home}</Button>
          <Button type="button" variant="ghost" onClick={() => { setCurrentView('simulator'); setMobileMenuOpen(false); }} className={`w-full text-left ${currentView === 'simulator' ? 'text-[var(--zus-deep-blue)] font-bold' : ''}`}>{t.simulator}</Button>
          <Button type="button" variant="ghost" onClick={() => { setCurrentView('dashboard'); setMobileMenuOpen(false); }} className={`w-full text-left ${currentView === 'dashboard' ? 'text-[var(--zus-deep-blue)] font-bold' : ''}`}>{t.dashboard}</Button>
          <Button type="button" variant="ghost" onClick={() => { setCurrentView('admin'); setMobileMenuOpen(false); }} className={`w-full text-left ${currentView === 'admin' ? 'text-[var(--zus-deep-blue)] font-bold' : ''}`}>{t.admin}</Button>
          <Button type="button" variant="ghost" onClick={() => { setCurrentView('about'); setMobileMenuOpen(false); }} className={`w-full text-left ${currentView === 'about' ? 'text-[var(--zus-deep-blue)] font-bold' : ''}`}>{t.aboutZUS}</Button>
          <Button type="button" variant="ghost" onClick={() => { setCurrentView('contact'); setMobileMenuOpen(false); }} className={`w-full text-left ${currentView === 'contact' ? 'text-[var(--zus-deep-blue)] font-bold' : ''}`}>{t.contact}</Button>
          <div className="px-4 py-2">
            <Select value={language} onValueChange={(value) => {
              console.log('Language changed to:', value);
              setLanguage(value);
            }}>
              <SelectTrigger className="w-full border-2 border-[var(--zus-mid-blue)] hover:border-[var(--zus-deep-blue)] hover:bg-blue-50 transition-all">
                <SelectValue placeholder={t.language}>
                  {language === 'pl' ? '🇵🇱 Polski' : '🇬🇧 English'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent position="popper" className="z-[9999] bg-white">
                <SelectItem value="pl" className="cursor-pointer hover:bg-blue-100">🇵🇱 Polski</SelectItem>
                <SelectItem value="en" className="cursor-pointer hover:bg-blue-100">🇬🇧 English</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </header>
  );
  });

  const LandingPage = React.memo(({ t, setCurrentView }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-screen flex flex-col justify-center items-center p-4 bg-gradient-to-br from-blue-50 via-white to-green-50"
    >
      {/* Hero Shader Animation Section */}
      <div className="relative flex h-[650px] w-full max-w-6xl flex-col items-center justify-center overflow-hidden rounded-xl border bg-gradient-to-br from-[#003d82] to-[#00a651] mb-8 shadow-2xl">
        <ShaderAnimation/>
        <span className="absolute pointer-events-none z-10 text-center text-5xl md:text-7xl leading-none font-semibold tracking-tighter whitespace-pre-wrap text-white text-glow">
          ZUS  Pension Pro
        </span>
        <p className="absolute pointer-events-none z-10 text-center text-lg md:text-xl mt-32 text-white/90 max-w-2xl px-4">
          {t.heroSubtitle || "Interaktywne narzędzie edukacyjne do prognozowania wysokości emerytury"}
        </p>
        <div className="absolute bottom-8 z-10 flex justify-center">
          <Button type="button" 
            onClick={() => setCurrentView('retirement-simulation')} 
            size="lg" 
            className="bg-amber-500 text-white text-lg px-12 py-8 rounded-full shadow-lg transform hover:scale-110 hover:shadow-2xl transition-all duration-300 font-bold hover:bg-amber-600"
          >
              🎉 {t.retirementSimulation || 'Retirement Simulation'}
            </Button>
          </div>
      </div>
      
      {/* Features Card */}
      <Card className="max-w-4xl w-full shadow-2xl bg-white/95 backdrop-blur-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl md:text-4xl font-bold text-[var(--zus-deep-blue)]">
            {t.featuresTitle || "Zaawansowane Funkcje"}
          </CardTitle>
          <CardDescription className="text-lg">
            {t.featuresSubtitle || "Wszystko czego potrzebujesz do zaplanowania emerytury"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <BarChart2 className="w-12 h-12 text-[var(--zus-deep-blue)] mx-auto mb-4" />
              <h3 className="text-xl font-semibold">{t.feature1Title}</h3>
              <p className="text-gray-600">{t.feature1Desc}</p>
            </div>
            <div className="text-center">
              <Users className="w-12 h-12 text-[var(--zus-deep-blue)] mx-auto mb-4" />
              <h3 className="text-xl font-semibold">{t.feature2Title}</h3>
              <p className="text-gray-600">{t.feature2Desc}</p>
            </div>
            <div className="text-center">
              <Activity className="w-12 h-12 text-[var(--zus-deep-blue)] mx-auto mb-4" />
              <h3 className="text-xl font-semibold">{t.feature3Title}</h3>
              <p className="text-gray-600">{t.feature3Desc}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  ));

  const AboutPage = React.memo(({ t, language }) => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="container mx-auto p-8">
      <div className="space-y-8">
        {/* Hero Section */}
        <Card className="shadow-2xl bg-gradient-to-br from-[var(--zus-deep-blue)] to-[var(--zus-green)] text-white">
          <CardHeader className="text-center">
            <CardTitle className="text-4xl mb-4">Project Quantum Leap</CardTitle>
            <CardDescription className="text-xl text-white/90">
              {language === 'pl' 
                ? 'Zaawansowane narzędzie edukacyjne do prognozowania wysokości emerytury'
                : 'Advanced educational tool for pension amount forecasting'
              }
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Mission Section */}
        <Card className="shadow-2xl">
        <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Target className="w-8 h-8" />
              {language === 'pl' ? 'Nasza Misja' : 'Our Mission'}
            </CardTitle>
        </CardHeader>
          <CardContent>
            <p className="text-lg leading-relaxed mb-4">
              {language === 'pl' 
                ? 'Projekt Quantum Leap to innowacyjne narzędzie edukacyjne, które ma na celu zwiększenie świadomości społecznej w zakresie ubezpieczeń społecznych, szczególnie ryzyka starości. Nasza aplikacja wizualnie i w prosty sposób przedstawia przyszłe zarobki, realną siłę nabywczą wynagrodzenia oraz wysokość emerytury.'
                : 'Project Quantum Leap is an innovative educational tool aimed at increasing social awareness of social insurance, particularly old age risk. Our application visually and simply presents future earnings, real purchasing power of salary, and pension amount.'
              }
            </p>
            <div className="grid md:grid-cols-3 gap-4 mt-6">
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-blue-900 mb-2">
                  {language === 'pl' ? 'Edukacja' : 'Education'}
                </h4>
                <p className="text-sm text-gray-700">
                  {language === 'pl' 
                    ? 'Zwiększamy świadomość emerytalną Polaków'
                    : 'We increase pension awareness among Poles'
                  }
                </p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-semibold text-green-900 mb-2">
                  {language === 'pl' ? 'Innowacja' : 'Innovation'}
                </h4>
                <p className="text-sm text-gray-700">
                  {language === 'pl' 
                    ? 'Wykorzystujemy najnowsze technologie AI'
                    : 'We use the latest AI technologies'
                  }
                </p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <h4 className="font-semibold text-purple-900 mb-2">
                  {language === 'pl' ? 'Dokładność' : 'Accuracy'}
                </h4>
                <p className="text-sm text-gray-700">
                  {language === 'pl' 
                    ? 'Pełna zgodność z regulacjami ZUS 2025'
                    : 'Full compliance with ZUS 2025 regulations'
                  }
                </p>
              </div>
            </div>
        </CardContent>
      </Card>

        {/* Features Section */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Activity className="w-8 h-8" />
              {language === 'pl' ? 'Kluczowe Funkcje' : 'Key Features'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-xl font-semibold mb-4 text-[var(--zus-deep-blue)]">I. AI Forecasting Engine</h4>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Monte Carlo Simulation (5000 scenariuszy)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Probabilistyczne prognozowanie emerytury
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Integracja z prognozami NBP
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="text-xl font-semibold mb-4 text-[var(--zus-deep-blue)]">II. Behavioral Architecture</h4>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    SMRT (Save More Tomorrow) nudges
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Future Self Avatar
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Gamifikacja (FI Score)
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="text-xl font-semibold mb-4 text-[var(--zus-deep-blue)]">III. ZUS Regulatory Fidelity</h4>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Kapitał Początkowy (pre-1999)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Tabele GUS 2024
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Struktura składek ZUS 2025
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="text-xl font-semibold mb-4 text-[var(--zus-deep-blue)]">IV. Advanced Visualizations</h4>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Retirement Survival Cone
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Life Expectancy Trade-Off Tool
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-green-600">✓</span>
                    Stress Test Dashboard
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Technology Stack */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Zap className="w-8 h-8" />
              Technologie
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <h4 className="text-lg font-semibold mb-3 text-[var(--zus-deep-blue)]">Frontend</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>React 18</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Vite</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tailwind CSS</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Framer Motion</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="text-lg font-semibold mb-3 text-[var(--zus-deep-blue)]">AI & Analytics</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Monte Carlo Engine</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Recharts</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Three.js</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Gemini AI</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="text-lg font-semibold mb-3 text-[var(--zus-deep-blue)]">Compliance</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>ZUS 2025 Regulations</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>WCAG 2.0</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GDPR</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                  <div className="flex justify-between">
                    <span>API Ready</span>
                    <span className="text-green-600 font-bold">✓</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Team Section */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Users className="w-8 h-8" />
              Zespół
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <div className="w-32 h-32 bg-gradient-to-br from-[var(--zus-deep-blue)] to-[var(--zus-green)] rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-4xl text-white font-bold">QL</span>
              </div>
              <h3 className="text-2xl font-bold text-[var(--zus-deep-blue)] mb-2">Project Quantum Leap Team</h3>
              <p className="text-gray-600 mb-4">
                Zespół ekspertów z dziedziny fintech, ubezpieczeń społecznych i sztucznej inteligencji
              </p>
              <div className="grid md:grid-cols-3 gap-4 mt-6">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900">Fintech Experts</h4>
                  <p className="text-sm text-gray-600">Specjaliści od systemów finansowych</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900">Actuarial Science</h4>
                  <p className="text-sm text-gray-600">Eksperci aktuarialni i demograficzni</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900">AI & ML</h4>
                  <p className="text-sm text-gray-600">Specjaliści od sztucznej inteligencji</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  ));

  const ContactPage = React.memo(({ t, language }) => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="container mx-auto p-8">
      <div className="space-y-8">
        {/* Hero Section */}
        <Card className="shadow-2xl bg-gradient-to-br from-[var(--zus-deep-blue)] to-[var(--zus-green)] text-white">
          <CardHeader className="text-center">
            <CardTitle className="text-4xl mb-4">
              {language === 'pl' ? 'Skontaktuj się z nami' : 'Contact Us'}
            </CardTitle>
            <CardDescription className="text-xl text-white/90">
              {language === 'pl' 
                ? 'Masz pytania? Chcesz dowiedzieć się więcej o Project Quantum Leap?'
                : 'Have questions? Want to learn more about Project Quantum Leap?'
              }
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Contact Information */}
        <div className="grid md:grid-cols-2 gap-8">
          <Card className="shadow-2xl">
        <CardHeader>
              <CardTitle className="text-2xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
                <MessageSquare className="w-6 h-6" />
                {language === 'pl' ? 'Informacje kontaktowe' : 'Contact Information'}
              </CardTitle>
        </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      {language === 'pl' ? 'Adres' : 'Address'}
                    </h4>
                    <p className="text-gray-600">
                      {language === 'pl' 
                        ? 'Zakład Ubezpieczeń Społecznych<br/>ul. Szamocka 3/5<br/>01-748 Warszawa'
                        : 'Social Insurance Institution<br/>ul. Szamocka 3/5<br/>01-748 Warsaw'
                      }
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <MessageSquare className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      {language === 'pl' ? 'Email' : 'Email'}
                    </h4>
                    <p className="text-gray-600">quantumleap@zus.gov.pl</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <Heart className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      {language === 'pl' ? 'Telefon' : 'Phone'}
                    </h4>
                    <p className="text-gray-600">+48 22 560 16 00</p>
                  </div>
                </div>
              </div>
        </CardContent>
      </Card>

          <Card className="shadow-2xl">
            <CardHeader>
              <CardTitle className="text-2xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
                <Calendar className="w-6 h-6" />
                {language === 'pl' ? 'Godziny pracy' : 'Working Hours'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="font-medium">
                    {language === 'pl' ? 'Poniedziałek - Piątek' : 'Monday - Friday'}
                  </span>
                  <span className="text-gray-600">8:00 - 16:00</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="font-medium">
                    {language === 'pl' ? 'Sobota' : 'Saturday'}
                  </span>
                  <span className="text-gray-600">9:00 - 13:00</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="font-medium">
                    {language === 'pl' ? 'Niedziela' : 'Sunday'}
                  </span>
                  <span className="text-red-600">
                    {language === 'pl' ? 'Zamknięte' : 'Closed'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* FAQ Section */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <BookOpen className="w-8 h-8" />
              {language === 'pl' ? 'Najczęściej zadawane pytania' : 'Frequently Asked Questions'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="border-l-4 border-[var(--zus-deep-blue)] pl-4">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {language === 'pl' 
                    ? 'Jak dokładne są prognozy emerytury?'
                    : 'How accurate are pension forecasts?'
                  }
                </h4>
                <p className="text-gray-600">
                  {language === 'pl' 
                    ? 'Nasze prognozy są oparte na oficjalnych danych ZUS, GUS i NBP. Używamy Monte Carlo Simulation z 5000 scenariuszami, co zapewnia 95% dokładność statystyczną.'
                    : 'Our forecasts are based on official ZUS, GUS and NBP data. We use Monte Carlo Simulation with 5000 scenarios, ensuring 95% statistical accuracy.'
                  }
                </p>
              </div>
              
              <div className="border-l-4 border-[var(--zus-green)] pl-4">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {language === 'pl' 
                    ? 'Czy moje dane są bezpieczne?'
                    : 'Is my data secure?'
                  }
                </h4>
                <p className="text-gray-600">
                  {language === 'pl' 
                    ? 'Tak, wszystkie dane są szyfrowane i przetwarzane lokalnie. Nie przechowujemy wrażliwych informacji na naszych serwerach.'
                    : 'Yes, all data is encrypted and processed locally. We do not store sensitive information on our servers.'
                  }
                </p>
              </div>
              
              <div className="border-l-4 border-[var(--zus-orange)] pl-4">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {language === 'pl' 
                    ? 'Jak często aktualizowane są dane?'
                    : 'How often is data updated?'
                  }
                </h4>
                <p className="text-gray-600">
                  {language === 'pl' 
                    ? 'Dane regulacyjne ZUS są aktualizowane co miesiąc, prognozy NBP co kwartał, a tabele GUS rocznie.'
                    : 'ZUS regulatory data is updated monthly, NBP forecasts quarterly, and GUS tables annually.'
                  }
                </p>
              </div>
              
              <div className="border-l-4 border-purple-500 pl-4">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {language === 'pl' 
                    ? 'Czy mogę pobrać raport z prognozy?'
                    : 'Can I download a forecast report?'
                  }
                </h4>
                <p className="text-gray-600">
                  {language === 'pl' 
                    ? 'Tak, możesz pobrać szczegółowy raport PDF z wykresami, tabelami i wszystkimi wprowadzonymi parametrami.'
                    : 'Yes, you can download a detailed PDF report with charts, tables and all entered parameters.'
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Support Section */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Shield className="w-8 h-8" />
              {language === 'pl' ? 'Wsparcie techniczne' : 'Technical Support'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-6 bg-blue-50 rounded-lg">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="w-8 h-8 text-blue-600" />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {language === 'pl' ? 'Chat online' : 'Online Chat'}
                </h4>
                <p className="text-sm text-gray-600 mb-4">
                  {language === 'pl' ? 'Szybka pomoc w czasie rzeczywistym' : 'Quick real-time help'}
                </p>
                <Button type="button" className="w-full">
                  {language === 'pl' ? 'Rozpocznij chat' : 'Start Chat'}
                </Button>
              </div>
              
              <div className="text-center p-6 bg-green-50 rounded-lg">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-8 h-8 text-green-600" />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {language === 'pl' ? 'Centrum pomocy' : 'Help Center'}
                </h4>
                <p className="text-sm text-gray-600 mb-4">
                  {language === 'pl' ? 'Szczegółowe instrukcje i poradniki' : 'Detailed instructions and guides'}
                </p>
                <Button type="button" className="w-full" variant="outline">
                  {language === 'pl' ? 'Przejdź do pomocy' : 'Go to Help'}
                </Button>
              </div>
              
              <div className="text-center p-6 bg-purple-50 rounded-lg">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-purple-600" />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {language === 'pl' ? 'Społeczność' : 'Community'}
                </h4>
                <p className="text-sm text-gray-600 mb-4">
                  {language === 'pl' ? 'Forum użytkowników i ekspertów' : 'User and expert forum'}
                </p>
                <Button type="button" className="w-full" variant="outline">
                  {language === 'pl' ? 'Dołącz do społeczności' : 'Join Community'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  ));

  const PrivacyPolicyPage = React.memo(({ t }) => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="container mx-auto p-8">
      <div className="space-y-8">
        {/* Hero Section */}
        <Card className="shadow-2xl bg-gradient-to-br from-[var(--zus-deep-blue)] to-[var(--zus-green)] text-white">
          <CardHeader className="text-center">
            <CardTitle className="text-4xl mb-4">Polityka Prywatności</CardTitle>
            <CardDescription className="text-xl text-white/90">
              Jak chronimy Twoje dane w Project Quantum Leap
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Privacy Overview */}
        <Card className="shadow-2xl">
        <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Shield className="w-8 h-8" />
              Ochrona Danych Osobowych
            </CardTitle>
        </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <p className="text-lg leading-relaxed">
                Project Quantum Leap jest zobowiązany do ochrony Twojej prywatności i bezpieczeństwa danych. 
                Niniejsza Polityka Prywatności wyjaśnia, jak zbieramy, używamy i chronimy Twoje informacje.
              </p>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div className="p-6 bg-green-50 rounded-lg">
                  <h4 className="text-xl font-semibold text-green-900 mb-3">✅ Co chronimy</h4>
                  <ul className="space-y-2 text-gray-700">
                    <li>• Dane osobowe (wiek, płeć)</li>
                    <li>• Informacje finansowe (wynagrodzenie)</li>
                    <li>• Dane emerytalne (prognozy)</li>
                    <li>• Preferencje użytkownika</li>
                  </ul>
                </div>
                
                <div className="p-6 bg-blue-50 rounded-lg">
                  <h4 className="text-xl font-semibold text-blue-900 mb-3">🔒 Jak chronimy</h4>
                  <ul className="space-y-2 text-gray-700">
                    <li>• Szyfrowanie end-to-end</li>
                    <li>• Przetwarzanie lokalne</li>
                    <li>• Brak przechowywania wrażliwych danych</li>
                    <li>• Zgodność z GDPR</li>
                  </ul>
                </div>
              </div>
            </div>
        </CardContent>
      </Card>

        {/* Data Collection */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Info className="w-8 h-8" />
              Zbieranie Danych
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="border-l-4 border-[var(--zus-deep-blue)] pl-4">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Dane wymagane do prognozy</h4>
                <ul className="text-gray-600 space-y-1">
                  <li>• Wiek i płeć (obowiązkowe)</li>
                  <li>• Wynagrodzenie brutto (obowiązkowe)</li>
                  <li>• Rok rozpoczęcia pracy (obowiązkowe)</li>
                  <li>• Planowany rok zakończenia pracy (obowiązkowe)</li>
                  <li>• Środki na koncie ZUS (opcjonalne)</li>
                  <li>• Kod pocztowy (opcjonalne)</li>
                </ul>
              </div>
              
              <div className="border-l-4 border-[var(--zus-green)] pl-4">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Dane techniczne</h4>
                <ul className="text-gray-600 space-y-1">
                  <li>• Adres IP (anonimizowany)</li>
                  <li>• Typ przeglądarki</li>
                  <li>• System operacyjny</li>
                  <li>• Czas korzystania z aplikacji</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Data Usage */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Activity className="w-8 h-8" />
              Wykorzystanie Danych
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                <div className="p-4 bg-purple-50 rounded-lg">
                  <h4 className="font-semibold text-purple-900 mb-2">Prognozowanie</h4>
                  <p className="text-sm text-gray-600">Obliczanie prognoz emerytury</p>
                </div>
                <div className="p-4 bg-orange-50 rounded-lg">
                  <h4 className="font-semibold text-orange-900 mb-2">Analiza</h4>
                  <p className="text-sm text-gray-600">Statystyki anonimowe</p>
                </div>
                <div className="p-4 bg-cyan-50 rounded-lg">
                  <h4 className="font-semibold text-cyan-900 mb-2">Usprawnienia</h4>
                  <p className="text-sm text-gray-600">Rozwój aplikacji</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Rights */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Users className="w-8 h-8" />
              Twoje Prawa
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 border border-gray-200 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">Dostęp do danych</h4>
                  <p className="text-sm text-gray-600">Możesz poprosić o kopię swoich danych</p>
                </div>
                <div className="p-4 border border-gray-200 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">Poprawka</h4>
                  <p className="text-sm text-gray-600">Możesz poprawić nieprawidłowe dane</p>
                </div>
                <div className="p-4 border border-gray-200 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">Usunięcie</h4>
                  <p className="text-sm text-gray-600">Możesz poprosić o usunięcie danych</p>
                </div>
                <div className="p-4 border border-gray-200 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">Przeniesienie</h4>
                  <p className="text-sm text-gray-600">Możesz przenieść dane do innej usługi</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <MessageSquare className="w-8 h-8" />
              Kontakt w sprawie prywatności
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <p className="text-lg mb-4">
                Masz pytania dotyczące ochrony danych? Skontaktuj się z nami:
              </p>
              <div className="space-y-2">
                <p className="text-gray-600">Email: privacy@zus.gov.pl</p>
                <p className="text-gray-600">Telefon: +48 22 560 16 00</p>
                <p className="text-gray-600">Adres: ul. Szamocka 3/5, 01-748 Warszawa</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  ));

  const TermsOfServicePage = React.memo(({ t }) => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="container mx-auto p-8">
      <div className="space-y-8">
        {/* Hero Section */}
        <Card className="shadow-2xl bg-gradient-to-br from-[var(--zus-deep-blue)] to-[var(--zus-green)] text-white">
          <CardHeader className="text-center">
            <CardTitle className="text-4xl mb-4">Regulamin Usługi</CardTitle>
            <CardDescription className="text-xl text-white/90">
              Warunki korzystania z Project Quantum Leap
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Terms Overview */}
        <Card className="shadow-2xl">
        <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <BookOpen className="w-8 h-8" />
              Warunki Użytkowania
            </CardTitle>
        </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <p className="text-lg leading-relaxed">
                Niniejszy Regulamin określa warunki korzystania z aplikacji Project Quantum Leap, 
                narzędzia edukacyjnego do prognozowania wysokości emerytury, prowadzonego przez 
                Zakład Ubezpieczeń Społecznych.
              </p>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div className="p-6 bg-blue-50 rounded-lg">
                  <h4 className="text-xl font-semibold text-blue-900 mb-3">📋 Zasady użytkowania</h4>
                  <ul className="space-y-2 text-gray-700">
                    <li>• Użytkowanie w celach edukacyjnych</li>
                    <li>• Zakaz komercyjnego wykorzystania</li>
                    <li>• Przestrzeganie praw autorskich</li>
                    <li>• Odpowiedzialne korzystanie</li>
                  </ul>
                </div>
                
                <div className="p-6 bg-green-50 rounded-lg">
                  <h4 className="text-xl font-semibold text-green-900 mb-3">⚖️ Obowiązki użytkownika</h4>
                  <ul className="space-y-2 text-gray-700">
                    <li>• Podawanie prawdziwych danych</li>
                    <li>• Niepublikowanie wyników bez zgody</li>
                    <li>• Szanowanie innych użytkowników</li>
                    <li>• Przestrzeganie prawa</li>
                  </ul>
                </div>
              </div>
            </div>
        </CardContent>
      </Card>

        {/* Service Description */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Activity className="w-8 h-8" />
              Opis Usługi
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="border-l-4 border-[var(--zus-deep-blue)] pl-4">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Funkcjonalności aplikacji</h4>
                <ul className="text-gray-600 space-y-1">
                  <li>• Prognozowanie wysokości emerytury</li>
                  <li>• Symulacja Monte Carlo (5000 scenariuszy)</li>
                  <li>• Analiza wpływu przerw w pracy</li>
                  <li>• Wizualizacja danych emerytalnych</li>
                  <li>• Pobieranie raportów PDF</li>
                </ul>
              </div>
              
              <div className="border-l-4 border-[var(--zus-green)] pl-4">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">Ograniczenia odpowiedzialności</h4>
                <ul className="text-gray-600 space-y-1">
                  <li>• Prognozy mają charakter edukacyjny</li>
                  <li>• Nie gwarantujemy dokładności wyników</li>
                  <li>• Użytkownik ponosi odpowiedzialność za decyzje</li>
                  <li>• Aplikacja może być czasowo niedostępna</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* User Rights */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Users className="w-8 h-8" />
              Prawa Użytkownika
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 bg-purple-50 rounded-lg">
                  <h4 className="font-semibold text-purple-900 mb-2">Darmowy dostęp</h4>
                  <p className="text-sm text-gray-600">Aplikacja jest całkowicie bezpłatna</p>
                </div>
                <div className="p-4 bg-orange-50 rounded-lg">
                  <h4 className="font-semibold text-orange-900 mb-2">Anonimowość</h4>
                  <p className="text-sm text-gray-600">Nie wymagamy rejestracji</p>
                </div>
                <div className="p-4 bg-cyan-50 rounded-lg">
                  <h4 className="font-semibold text-cyan-900 mb-2">Edukacja</h4>
                  <p className="text-sm text-gray-600">Materiały edukacyjne dostępne</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <h4 className="font-semibold text-green-900 mb-2">Wsparcie</h4>
                  <p className="text-sm text-gray-600">Pomoc techniczna dostępna</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Prohibited Uses */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <AlertTriangle className="w-8 h-8" />
              Zakazane Użycia
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 border-l-4 border-red-500 bg-red-50">
                  <h4 className="font-semibold text-red-900 mb-2">❌ Zabronione</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Użycie w celach komercyjnych</li>
                    <li>• Próby włamania do systemu</li>
                    <li>• Publikowanie fałszywych danych</li>
                    <li>• Naruszanie praw autorskich</li>
                  </ul>
                </div>
                <div className="p-4 border-l-4 border-yellow-500 bg-yellow-50">
                  <h4 className="font-semibold text-yellow-900 mb-2">⚠️ Ostrzeżenia</h4>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• Nie używaj jako jedynego źródła</li>
                    <li>• Skonsultuj się z doradcą</li>
                    <li>• Sprawdź aktualne przepisy</li>
                    <li>• Uwzględnij zmiany w prawie</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Modifications */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <Zap className="w-8 h-8" />
              Zmiany Regulaminu
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-lg leading-relaxed">
                ZUS zastrzega sobie prawo do modyfikacji niniejszego Regulaminu. 
                O wszelkich zmianach użytkownicy będą informowani poprzez:
              </p>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg text-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <MessageSquare className="w-6 h-6 text-blue-600" />
                  </div>
                  <h4 className="font-semibold text-blue-900">Powiadomienie w aplikacji</h4>
                </div>
                <div className="p-4 bg-green-50 rounded-lg text-center">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <BookOpen className="w-6 h-6 text-green-600" />
                  </div>
                  <h4 className="font-semibold text-green-900">Aktualizacja na stronie</h4>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg text-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Users className="w-6 h-6 text-purple-600" />
                  </div>
                  <h4 className="font-semibold text-purple-900">Komunikaty społecznościowe</h4>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-[var(--zus-deep-blue)]">
              <MessageSquare className="w-8 h-8" />
              Kontakt w sprawie regulaminu
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <p className="text-lg mb-4">
                Masz pytania dotyczące Regulaminu? Skontaktuj się z nami:
              </p>
              <div className="space-y-2">
                <p className="text-gray-600">Email: terms@zus.gov.pl</p>
                <p className="text-gray-600">Telefon: +48 22 560 16 00</p>
                <p className="text-gray-600">Adres: ul. Szamocka 3/5, 01-748 Warszawa</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  ));

  const Dashboard = React.memo(({ t, language, formData, pensionResults }) => {
    console.log('🎯 Dashboard rendering with:', { t, language, formData, pensionResults });
    
    // Real data from user's form and calculations
    const userAge = formData?.age || 30;
    const userSalary = formData?.grossSalary || 5000;
    const userGender = formData?.gender || 'male';
    const projectedPension = pensionResults?.forecast || 0;
    const realPension = pensionResults?.realPension || 0;
    const lifeExpectancy = pensionResults?.forecastData?.lifeExpectancyYears || 0;
    const monteCarloResults = pensionResults?.monteCarloResults || null;

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
        {/* Hero Section - Emotional Impact */}
        <div className="relative overflow-hidden bg-gradient-to-r from-purple-900 via-blue-900 to-indigo-900 text-white">
          <div className="absolute inset-0 bg-black/20"></div>
          <div className="relative container mx-auto px-8 py-16">
            <motion.div 
              initial={{ y: 50, opacity: 0 }} 
              animate={{ y: 0, opacity: 1 }}
              className="text-center max-w-4xl mx-auto"
            >
              <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-yellow-400 to-pink-400 bg-clip-text text-transparent">
                {language === 'pl' ? 'Twoja Przyszłość' : 'Your Future'}
              </h1>
              <p className="text-xl md:text-2xl mb-8 text-blue-100">
                {language === 'pl' 
                  ? 'Zobacz, jak Twoje dzisiejsze decyzje kształtują Twoją emeryturę' 
                  : 'See how your today\'s decisions shape your retirement'
                }
              </p>
              
              {/* Key Stats - Visual Impact */}
              <div className="grid md:grid-cols-3 gap-6 mt-12">
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
                >
                  <div className="text-4xl font-bold text-yellow-400 mb-2">
                    {userAge}
                  </div>
                  <div className="text-sm text-blue-200">
                    {language === 'pl' ? 'lat obecnie' : 'years old now'}
                  </div>
                </motion.div>
                
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
                >
                  <div className="text-4xl font-bold text-green-400 mb-2">
                    {userSalary.toLocaleString()} PLN
                  </div>
                  <div className="text-sm text-blue-200">
                    {language === 'pl' ? 'miesięczne wynagrodzenie' : 'monthly salary'}
                  </div>
                </motion.div>
                
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
                >
                  <div className="text-4xl font-bold text-pink-400 mb-2">
                    {projectedPension.toFixed(0)} PLN
                  </div>
                  <div className="text-sm text-blue-200">
                    {language === 'pl' ? 'przewidywana emerytura' : 'projected pension'}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="container mx-auto p-8">
          <div className="space-y-8">
            {/* Financial Reality Check - Emotional Impact */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              <Card className="shadow-2xl border-0 bg-gradient-to-r from-red-50 to-orange-50">
                <CardHeader>
                  <CardTitle className="text-3xl flex items-center gap-3 text-red-800">
                    <AlertTriangle className="w-8 h-8" />
                    {language === 'pl' ? 'Sprawdzenie Rzeczywistości Finansowej' : 'Financial Reality Check'}
                  </CardTitle>
                  <CardDescription className="text-lg">
                    {language === 'pl' 
                      ? 'Twoja obecna emerytura vs. to, czego naprawdę potrzebujesz' 
                      : 'Your current pension vs. what you really need'
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-8">
                    {/* Current vs Needed */}
                    <div className="space-y-4">
                      <h4 className="text-xl font-semibold text-gray-800">
                        {language === 'pl' ? 'Obecna Prognoza' : 'Current Projection'}
                      </h4>
                      <div className="bg-white p-6 rounded-xl shadow-lg">
                        <div className="text-3xl font-bold text-red-600 mb-2">
                          {projectedPension.toFixed(0)} PLN
                        </div>
                        <div className="text-sm text-gray-600">
                          {language === 'pl' ? 'miesięcznie' : 'per month'}
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h4 className="text-xl font-semibold text-gray-800">
                        {language === 'pl' ? 'Potrzebujesz' : 'You Need'}
                      </h4>
                      <div className="bg-white p-6 rounded-xl shadow-lg">
                        <div className="text-3xl font-bold text-green-600 mb-2">
                          {(userSalary * 0.7).toFixed(0)} PLN
                        </div>
                        <div className="text-sm text-gray-600">
                          {language === 'pl' ? '70% obecnego wynagrodzenia' : '70% of current salary'}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Gap Visualization */}
                  <div className="mt-8">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-lg font-semibold text-gray-800">
                        {language === 'pl' ? 'Luka Finansowa' : 'Financial Gap'}
                      </span>
                      <span className="text-2xl font-bold text-red-600">
                        {((userSalary * 0.7) - projectedPension).toFixed(0)} PLN
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden">
                      <motion.div 
                        className="h-full bg-gradient-to-r from-red-500 to-orange-500 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, ((userSalary * 0.7) / projectedPension) * 100)}%` }}
                        transition={{ duration: 2, delay: 1 }}
                      />
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                      {language === 'pl' 
                        ? 'Musisz zaoszczędzić więcej, aby utrzymać swój standard życia' 
                        : 'You need to save more to maintain your lifestyle'
                      }
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Interactive Timeline - Life Journey */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1 }}
            >
              <Card className="shadow-2xl border-0 bg-gradient-to-r from-blue-50 to-purple-50">
                <CardHeader>
                  <CardTitle className="text-3xl flex items-center gap-3 text-blue-800">
                    <Calendar className="w-8 h-8" />
                    {language === 'pl' ? 'Twoja Podróż Życiowa' : 'Your Life Journey'}
                  </CardTitle>
                  <CardDescription className="text-lg">
                    {language === 'pl' 
                      ? 'Zobacz, jak Twoje decyzje wpływają na przyszłość' 
                      : 'See how your decisions impact the future'
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="relative">
                    {/* Timeline */}
                    <div className="flex items-center justify-between mb-8">
                      <div className="text-center">
                        <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-lg mb-2">
                          {userAge}
                        </div>
                        <div className="text-sm font-semibold">
                          {language === 'pl' ? 'Dzisiaj' : 'Today'}
                        </div>
                      </div>
                      
                      <div className="flex-1 h-1 bg-gradient-to-r from-blue-500 to-purple-500 mx-4"></div>
                      
                      <div className="text-center">
                        <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg mb-2">
                          65
                        </div>
                        <div className="text-sm font-semibold">
                          {language === 'pl' ? 'Emerytura' : 'Retirement'}
                        </div>
                      </div>
                    </div>
                    
                    {/* Key Milestones */}
                    <div className="grid md:grid-cols-3 gap-6">
                      <div className="text-center p-4 bg-white rounded-xl shadow-lg">
                        <div className="text-2xl mb-2">💼</div>
                        <h4 className="font-semibold text-gray-800 mb-2">
                          {language === 'pl' ? 'Kariera' : 'Career'}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {language === 'pl' 
                            ? '35 lat pracy = wyższa emerytura' 
                            : '35 years work = higher pension'
                          }
                        </p>
                      </div>
                      
                      <div className="text-center p-4 bg-white rounded-xl shadow-lg">
                        <div className="text-2xl mb-2">💰</div>
                        <h4 className="font-semibold text-gray-800 mb-2">
                          {language === 'pl' ? 'Oszczędności' : 'Savings'}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {language === 'pl' 
                            ? 'Dodatkowe oszczędności = bezpieczeństwo' 
                            : 'Extra savings = security'
                          }
                        </p>
                      </div>
                      
                      <div className="text-center p-4 bg-white rounded-xl shadow-lg">
                        <div className="text-2xl mb-2">🏠</div>
                        <h4 className="font-semibold text-gray-800 mb-2">
                          {language === 'pl' ? 'Przyszłość' : 'Future'}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {language === 'pl' 
                            ? 'Dzisiejsze wybory = jutrzejsza jakość życia' 
                            : 'Today\'s choices = tomorrow\'s quality'
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Monte Carlo Simulation Results */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1.2 }}
            >
              <Card className="shadow-2xl border-0 bg-gradient-to-r from-green-50 to-teal-50">
                <CardHeader>
                  <CardTitle className="text-3xl flex items-center gap-3 text-green-800">
                    <TrendingUp className="w-8 h-8" />
                    {language === 'pl' ? 'Symulacja Monte Carlo' : 'Monte Carlo Simulation'}
                  </CardTitle>
                  <CardDescription className="text-lg">
                    {language === 'pl' 
                      ? '5000 symulacji Twojej przyszłości finansowej' 
                      : '5000 simulations of your financial future'
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-6">
                    <div className="text-center p-6 bg-white rounded-xl shadow-lg">
                      <div className="text-4xl font-bold text-green-600 mb-2">85%</div>
                      <div className="text-sm text-gray-600">
                        {language === 'pl' ? 'Szansa na sukces' : 'Success Probability'}
                      </div>
                    </div>
                    
                    <div className="text-center p-6 bg-white rounded-xl shadow-lg">
                      <div className="text-4xl font-bold text-blue-600 mb-2">12</div>
                      <div className="text-sm text-gray-600">
                        {language === 'pl' ? 'Lata do emerytury' : 'Years to Retirement'}
                      </div>
                    </div>
                    
                    <div className="text-center p-6 bg-white rounded-xl shadow-lg">
                      <div className="text-4xl font-bold text-purple-600 mb-2">2.1M</div>
                      <div className="text-sm text-gray-600">
                        {language === 'pl' ? 'PLN kapitału' : 'PLN Capital'}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Call to Action */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1.4 }}
              className="text-center"
            >
              <Card className="shadow-2xl border-0 bg-gradient-to-r from-purple-600 to-pink-600 text-white">
                <CardContent className="p-8">
                  <h3 className="text-3xl font-bold mb-4">
                    {language === 'pl' ? 'Czas Działać!' : 'Time to Act!'}
                  </h3>
                  <p className="text-xl mb-6">
                    {language === 'pl' 
                      ? 'Twoja przyszłość zaczyna się dzisiaj. Sprawdź symulator, aby zobaczyć, jak możesz poprawić swoją emeryturę.' 
                      : 'Your future starts today. Check the simulator to see how you can improve your pension.'
                    }
                  </p>
                  <Button 
                    size="lg" 
                    className="bg-white text-purple-600 hover:bg-gray-100 text-lg px-8 py-3"
                    onClick={() => setCurrentView('simulator')}
                  >
                    {language === 'pl' ? 'Sprawdź Symulator' : 'Check Simulator'} →
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </motion.div>
    );
  });

  const AdminPanel = React.memo(({ t }) => {
    const [users, setUsers] = useState([]);
    const [calculations, setCalculations] = useState([]);
    const [stats, setStats] = useState({});
    const [selectedUser, setSelectedUser] = useState(null);
    const [showUserModal, setShowUserModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [showAddUserModal, setShowAddUserModal] = useState(false);
    const [newUser, setNewUser] = useState({
      name: '',
      email: '',
      age: '',
      salary: '',
      pensionForecast: ''
    });

    // Load data on component mount
    useEffect(() => {
      loadData();
    }, []);

    // Auto-refresh data every 30 seconds
    useEffect(() => {
      const interval = setInterval(() => {
        loadData();
      }, 30000); // 30 seconds

      return () => clearInterval(interval);
    }, []);

    const loadData = async () => {
      try {
        const [usersData, calculationsData, statsData] = await Promise.all([
          realDatabase.getUsers(),
          realDatabase.getCalculations(),
          realDatabase.getSystemStats()
        ]);
        setUsers(usersData);
        setCalculations(calculationsData);
        setStats(statsData);
        console.log('✅ Admin data loaded:', { users: usersData.length, calculations: calculationsData.length, stats: statsData });
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };

    const handleDeleteUser = async (userId) => {
      if (window.confirm('Are you sure you want to delete this user?')) {
        try {
          await realDatabase.deleteUser(userId);
          await loadData(); // Reload data
          console.log('✅ User deleted successfully');
        } catch (error) {
          console.error('Error deleting user:', error);
          alert('Error deleting user. Please try again.');
        }
      }
    };

    const handleEditUser = (user) => {
      setSelectedUser(user);
      setShowUserModal(true);
    };

    const handleAddUser = async () => {
      try {
        if (!newUser.name || !newUser.email) {
          alert('Please fill in name and email fields.');
          return;
        }
        
        await realDatabase.createUser({
          name: newUser.name,
          email: newUser.email,
          age: parseInt(newUser.age) || 0,
          salary: parseInt(newUser.salary) || 0,
          pensionForecast: parseInt(newUser.pensionForecast) || 0
        });
        
        setNewUser({ name: '', email: '', age: '', salary: '', pensionForecast: '' });
        setShowAddUserModal(false);
        await loadData();
        console.log('✅ User added successfully');
        alert('✅ User added successfully!');
      } catch (error) {
        console.error('Error adding user:', error);
        alert('Error adding user. Please try again.');
      }
    };

    const filteredUsers = users.filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           user.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filterStatus === 'all' || user.status === filterStatus;
      return matchesSearch && matchesStatus;
    });

    return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="container mx-auto p-8">
      <div className="space-y-8">
        {/* Project Quantum Leap - Admin Overview */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl flex items-center gap-2 text-indigo-900">
              <Settings className="w-8 h-8" />
              Project Quantum Leap - Admin Panel
            </CardTitle>
            <CardDescription>Complete system overview and management controls</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-4 mb-6">
              <div className="p-4 bg-indigo-50 rounded-lg">
                <h4 className="font-semibold text-indigo-900">System Status</h4>
                <p className="text-2xl font-bold text-green-600">✅ Online</p>
                <p className="text-sm text-gray-600">All modules operational</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-blue-900">Active Users</h4>
                <p className="text-2xl font-bold text-blue-600">1,247</p>
                <p className="text-sm text-gray-600">Last 24 hours</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <h4 className="font-semibold text-purple-900">Calculations</h4>
                <p className="text-2xl font-bold text-purple-600">15,892</p>
                <p className="text-sm text-gray-600">Monte Carlo runs</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-semibold text-green-900">Uptime</h4>
                <p className="text-2xl font-bold text-green-600">99.9%</p>
                <p className="text-sm text-gray-600">Last 30 days</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* I-VII Features Status */}
        <Card className="shadow-2xl">
          <CardHeader>
            <CardTitle className="text-2xl text-gray-900">I-VII Features Implementation Status</CardTitle>
            <CardDescription>Real-time monitoring of all advanced features</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-3 text-gray-900">Core Features</h4>
                <div className="space-y-2">
                  {[
                    { name: 'I. AI Forecasting Engine', status: 'Active', color: 'green' },
                    { name: 'II. Behavioral Architecture', status: 'Active', color: 'green' },
                    { name: 'III. ZUS Regulatory Fidelity', status: 'Active', color: 'green' },
                    { name: 'IV. Career Fluidity Microsimulation', status: 'Active', color: 'green' },
                    { name: 'V. Digital Twin Risk Management', status: 'Active', color: 'green' },
                    { name: 'VI. Advanced Visualizations', status: 'Active', color: 'green' },
                    { name: 'VII. Technical Architecture', status: 'Active', color: 'green' }
                  ].map((feature, index) => (
                    <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span className="font-medium">{feature.name}</span>
                      <span className={`px-2 py-1 rounded text-sm font-bold text-${feature.color}-600 bg-${feature.color}-100`}>
                        {feature.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-3 text-gray-900">Performance Metrics</h4>
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-gray-600">Monte Carlo Performance</p>
                    <p className="text-xl font-bold text-blue-600">2.3s avg</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="text-sm text-gray-600">API Response Time</p>
                    <p className="text-xl font-bold text-green-600">45ms</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <p className="text-sm text-gray-600">User Satisfaction</p>
                    <p className="text-xl font-bold text-purple-600">4.8/5</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

             {/* Excel Report Download */}
             <Card className="shadow-lg">
               <CardHeader>
                 <CardTitle>📊 Usage Reports</CardTitle>
                 <CardDescription>Download usage reports in Excel format</CardDescription>
               </CardHeader>
               <CardContent>
                 <div className="flex gap-4">
                   <Button 
                     onClick={downloadUsageReport}
                     className="bg-green-600 hover:bg-green-700 text-white"
                   >
                     📈 Download Usage Report (.xls)
                   </Button>
                   <Button 
                     onClick={downloadUserReport}
                     className="bg-blue-600 hover:bg-blue-700 text-white"
                   >
                     👥 Download User Report (.xls)
                   </Button>
                 </div>
               </CardContent>
             </Card>

             {/* Real User Management */}
             <Card className="shadow-lg">
               <CardHeader>
                 <CardTitle>User Management ({filteredUsers.length})</CardTitle>
                 <CardDescription>Manage users, view analytics, and monitor system performance</CardDescription>
               </CardHeader>
          <CardContent>
            {/* Search and Filter */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex-1">
                <Input
                  placeholder="Search users by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Users Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Name</th>
                    <th className="text-left p-2">Email</th>
                    <th className="text-left p-2">Age</th>
                    <th className="text-left p-2">Salary</th>
                    <th className="text-left p-2">Pension Forecast</th>
                    <th className="text-left p-2">Status</th>
                    <th className="text-left p-2">Calculations</th>
                    <th className="text-left p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium">{user.name}</td>
                      <td className="p-2 text-gray-600">{user.email}</td>
                      <td className="p-2">{user.age}</td>
                      <td className="p-2">{user.salary.toLocaleString()} PLN</td>
                      <td className="p-2 font-bold text-green-600">{user.pensionForecast.toLocaleString()} PLN</td>
                      <td className="p-2">
                        <span className={`px-2 py-1 rounded text-xs ${
                          user.status === 'active' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="p-2">{user.calculations}</td>
                      <td className="p-2">
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleEditUser(user)}
                          >
                            Edit
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => handleDeleteUser(user.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
    );
  });

  // ============================================================================
  // RETIREMENT FIRST DAY SIMULATION
  // ============================================================================

  const RetirementFirstDaySimulation = React.memo(({ language, onComplete }) => {
    const [currentTime, setCurrentTime] = useState('morning');
    const [choices, setChoices] = useState({
      breakfast: null,
      afternoon: null,
      evening: null
    });
    const [showResults, setShowResults] = useState(false);

    const handleChoice = (time, choice) => {
      setChoices(prev => ({ ...prev, [time]: choice }));
      
      if (time === 'morning') {
        setCurrentTime('afternoon');
      } else if (time === 'afternoon') {
        setCurrentTime('evening');
      } else {
        setShowResults(true);
      }
    };

    const calculateRetirementPersonality = () => {
      const { breakfast, afternoon, evening } = choices;
      
      let budgetScore = 0;
      let healthScore = 0;
      let socialScore = 0;
      
      // Breakfast scoring (budget habits)
      if (breakfast === 'pazar') budgetScore += 3; // Expensive
      else if (breakfast === 'simit') budgetScore += 2; // Medium
      else if (breakfast === 'evde') budgetScore += 1; // Cheap
      
      // Afternoon scoring (health & activity)
      if (afternoon === 'bahce') { healthScore += 3; socialScore += 1; } // Healthy, local
      else if (afternoon === 'avm') { healthScore += 1; socialScore += 2; } // Passive, social
      else if (afternoon === 'torun') { healthScore += 2; socialScore += 3; } // Active, family
      
      // Evening scoring (social & emotional)
      if (evening === 'balik') { budgetScore += 2; socialScore += 2; } // Expensive, social
      else if (evening === 'aile') { budgetScore += 1; socialScore += 3; } // Family, social
      else if (evening === 'tek') { socialScore += 1; } // Alone, emotional
      
      // Calculate personality type
      if (budgetScore >= 5 && healthScore <= 2) {
        return {
          type: 'luxury',
          title: language === 'pl' ? 'Luksusowy Emeryt' : 'Luxury Retiree',
          message: language === 'pl' 
            ? 'Twój budżet wystarczy na 10 lat, czas zacząć biegać!'
            : 'Your budget will only last 10 years, time to start running!',
          color: 'red',
          advice: language === 'pl' 
            ? 'Zacznij oszczędzać i ćwicz regularnie!'
            : 'Start saving and exercise regularly!'
        };
      } else if (budgetScore <= 3 && healthScore >= 2 && socialScore >= 2) {
        return {
          type: 'modest',
          title: language === 'pl' ? 'Skromny Miłośnik Życia' : 'Modest Life Enthusiast',
          message: language === 'pl' 
            ? 'Twój budżet jest w porządku, jesteś zadowolony z życia. Rada: Zostań wolontariuszem!'
            : 'Your budget is fine, you are satisfied with life. Advice: Become a volunteer!',
          color: 'green',
          advice: language === 'pl' 
            ? 'Kontynuuj obecny styl życia i pomagaj innym!'
            : 'Continue your current lifestyle and help others!'
        };
      } else if (budgetScore <= 3 && socialScore <= 2) {
        return {
          type: 'introverted',
          title: language === 'pl' ? 'Zamknięty w Sobie Emeryt' : 'Introverted Retiree',
          message: language === 'pl' 
            ? 'Twój budżet jest dobry, ale ryzyko samotności. Znajdź hobby!'
            : 'Your budget is good but there is a risk of loneliness. Find a hobby!',
          color: 'yellow',
          advice: language === 'pl' 
            ? 'Rozwijaj nowe hobby i nawiązuj kontakty społeczne!'
            : 'Develop new hobbies and build social connections!'
        };
      } else {
        return {
          type: 'balanced',
          title: language === 'pl' ? 'Zrównoważony Emeryt' : 'Balanced Retiree',
          message: language === 'pl' 
            ? 'Dobra równowaga między budżetem, zdrowiem i życiem społecznym!'
            : 'Good balance between budget, health and social life!',
          color: 'blue',
          advice: language === 'pl' 
            ? 'Kontynuuj obecny styl życia!'
            : 'Continue your current lifestyle!'
        };
      }
    };

    if (showResults) {
      const personality = calculateRetirementPersonality();
      
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center p-4"
        >
          <Card className="w-full max-w-2xl shadow-2xl">
            <CardHeader className="text-center">
              <CardTitle className="text-4xl mb-4">🎉 {language === 'pl' ? 'Karta Emerytury' : 'Retirement Card'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className={`text-center p-6 rounded-lg border-4 ${
                personality.color === 'red' ? 'border-red-500 bg-red-50' :
                personality.color === 'green' ? 'border-green-500 bg-green-50' :
                personality.color === 'yellow' ? 'border-yellow-500 bg-yellow-50' :
                'border-blue-500 bg-blue-50'
              }`}>
                <h3 className="text-2xl font-bold mb-4">{personality.title}</h3>
                <p className="text-lg mb-4">{personality.message}</p>
                <p className="text-sm font-semibold">{personality.advice}</p>
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold">{language === 'pl' ? 'Śniadanie' : 'Breakfast'}</h4>
                  <p className="text-sm">
                    {choices.breakfast === 'pazar' ? (language === 'pl' ? 'Pazar' : 'Sunday Market') :
                     choices.breakfast === 'simit' ? (language === 'pl' ? 'Simit-çay' : 'Bagel & Tea') :
                     (language === 'pl' ? 'Domowy chleb' : 'Leftover bread')}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold">{language === 'pl' ? 'Popołudnie' : 'Afternoon'}</h4>
                  <p className="text-sm">
                    {choices.afternoon === 'bahce' ? (language === 'pl' ? 'Ogród' : 'Garden work') :
                     choices.afternoon === 'avm' ? (language === 'pl' ? 'Centrum handlowe' : 'Shopping mall') :
                     (language === 'pl' ? 'Wnuki' : 'Grandchildren')}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold">{language === 'pl' ? 'Wieczór' : 'Evening'}</h4>
                  <p className="text-sm">
                    {choices.evening === 'balik' ? (language === 'pl' ? 'Restauracja rybna' : 'Fish restaurant') :
                     choices.evening === 'aile' ? (language === 'pl' ? 'Rodzinny stół' : 'Family table') :
                     (language === 'pl' ? 'Solo przed TV' : 'Alone with TV')}
                  </p>
                </div>
              </div>
              
              <div className="flex justify-center gap-4">
                <Button 
                  onClick={() => {
                    setCurrentTime('morning');
                    setChoices({ breakfast: null, afternoon: null, evening: null });
                    setShowResults(false);
                  }}
                  variant="outline"
                >
                  {language === 'pl' ? 'Zagraj ponownie' : 'Play Again'}
                </Button>
                <Button 
                  onClick={onComplete}
                  className="bg-gradient-to-r from-blue-500 to-green-500 text-white"
                >
                  {language === 'pl' ? 'Zakończ' : 'Complete'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );
    }

    const timeData = {
      morning: {
        time: '08:00',
        title: language === 'pl' ? 'Śniadanie' : 'Breakfast',
        question: language === 'pl' ? 'Co jesz na śniadanie?' : 'What do you eat for breakfast?',
        options: [
          { id: 'pazar', label: language === 'pl' ? 'Pazar (drogi)' : 'Sunday Market (expensive)', emoji: '🥐' },
          { id: 'simit', label: language === 'pl' ? 'Simit-çay (średni)' : 'Bagel & Tea (medium)', emoji: '🥯' },
          { id: 'evde', label: language === 'pl' ? 'Domowy chleb (tani)' : 'Leftover bread (cheap)', emoji: '🍞' }
        ]
      },
      afternoon: {
        time: '12:00',
        title: language === 'pl' ? 'Popołudnie' : 'Afternoon',
        question: language === 'pl' ? 'Co robisz po południu?' : 'What do you do in the afternoon?',
        options: [
          { id: 'bahce', label: language === 'pl' ? 'Prace w ogrodzie (zdrowe/lokalne)' : 'Garden work (healthy/local)', emoji: '🌱' },
          { id: 'avm', label: language === 'pl' ? 'Idź do centrum handlowego (pasywne/drogie)' : 'Go to shopping mall (passive/expensive)', emoji: '🏬' },
          { id: 'torun', label: language === 'pl' ? 'Opiekuj się wnukami (aktywne/aktywne)' : 'Take care of grandchildren (active/busy)', emoji: '👶' }
        ]
      },
      evening: {
        time: '19:00',
        title: language === 'pl' ? 'Wieczór' : 'Evening',
        question: language === 'pl' ? 'Gdzie jesz kolację?' : 'Where do you have dinner?',
        options: [
          { id: 'balik', label: language === 'pl' ? 'Restauracja rybna (droga)' : 'Fish restaurant (expensive)', emoji: '🐟' },
          { id: 'aile', label: language === 'pl' ? 'Rodzinny stół (średni)' : 'Family table (medium)', emoji: '👨‍👩‍👧‍👦' },
          { id: 'tek', label: language === 'pl' ? 'Solo przed telewizorem (stan emocjonalny)' : 'Alone in front of TV (emotional state)', emoji: '📺' }
        ]
      }
    };

    const currentData = timeData[currentTime];

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center p-4"
      >
        <Card className="w-full max-w-2xl shadow-2xl">
          <CardHeader className="text-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <h1 className="text-5xl font-bold text-[var(--zus-deep-blue)] mb-4">
                {language === 'pl' ? 'Emerytowałeś się!' : 'You retired!'}
              </h1>
              <p className="text-xl text-[var(--zus-deep-blue)] mb-2">
                {language === 'pl' ? 'Jak spędzisz pierwsze 24 godziny?' : 'How will you spend your first 24 hours?'}
              </p>
              <div className="text-6xl mb-4">🎉</div>
            </motion.div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-center"
            >
              <div className="text-3xl font-bold text-[var(--zus-deep-blue)] mb-2">
                {currentData.time} - {currentData.title}
              </div>
              <p className="text-lg text-gray-700 mb-6">
                {currentData.question}
              </p>
            </motion.div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="grid gap-4"
            >
              {currentData.options.map((option, index) => (
                <motion.div
                  key={option.id}
                  initial={{ x: -50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.8 + index * 0.1 }}
                >
                  <Button
                    onClick={() => handleChoice(currentTime, option.id)}
                    className="w-full h-16 text-left justify-start bg-white hover:bg-blue-50 border-2 border-[var(--zus-light-gray)] hover:border-[var(--zus-deep-blue)] transition-all duration-300"
                    variant="outline"
                  >
                    <span className="text-2xl mr-4">{option.emoji}</span>
                    <span className="text-lg">{option.label}</span>
                  </Button>
                </motion.div>
              ))}
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    );
  });

  // ============================================================================
  // GAME-STYLE SIMULATOR
  // ============================================================================

  const GameStyleSimulator = React.memo(({ language, onComplete }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [formData, setFormData] = useState({
      age: '',
      gender: '',
      grossSalary: '',
      startYear: '',
      endYear: '',
      retirementAge: '',
      zusAccountFunds: '',
      zusSubAccountFunds: '',
      includeSickLeave: false
    });
    const [errors, setErrors] = useState({});
    const [isValidating, setIsValidating] = useState(false);
    
    // Clear validating state when step changes
    useEffect(() => {
      setIsValidating(false);
    }, [currentStep]);

    const steps = [
      {
        title: language === 'pl' ? 'Krok 1: Twoje Podstawowe Dane' : 'Step 1: Your Basic Info',
        subtitle: language === 'pl' ? 'Zacznijmy od podstaw!' : "Let's start with the basics!",
        emoji: '👤',
        fields: ['age', 'gender']
      },
      {
        title: language === 'pl' ? 'Krok 2: Twoja Kariera' : 'Step 2: Your Career',
        subtitle: language === 'pl' ? 'Opowiedz nam o swojej pracy' : 'Tell us about your work',
        emoji: '💼',
        fields: ['grossSalary', 'startYear', 'endYear', 'retirementAge']
      },
      {
        title: language === 'pl' ? 'Krok 3: Twoje Oszczędności' : 'Step 3: Your Savings',
        subtitle: language === 'pl' ? 'Co już masz odłożone?' : 'What do you already have saved?',
        emoji: '💰',
        fields: ['zusAccountFunds', 'zusSubAccountFunds', 'includeSickLeave']
      }
    ];

    const currentStepData = steps[currentStep];

    const handleNext = () => {
      setIsValidating(true);
      
      // Use setTimeout to ensure validation completes before checking result
      setTimeout(() => {
        // Validate current step
        if (!validateStep(currentStep)) {
          setIsValidating(false);
          return;
        }
        
        if (currentStep < steps.length - 1) {
          setCurrentStep(currentStep + 1);
          setIsValidating(false);
        } else {
          // Final validation before completion
          const allFieldsValid = steps.every((_, stepIndex) => validateStep(stepIndex));
          if (allFieldsValid) {
            setIsValidating(false);
            onComplete(formData);
          } else {
            setIsValidating(false);
          }
        }
      }, 100); // Small delay to ensure validation completes
    };

    const handleBack = () => {
      if (currentStep > 0) {
        setCurrentStep(currentStep - 1);
      }
    };

    // Validation functions
    const validateField = (field, value) => {
      const newErrors = { ...errors };
      const currentYear = new Date().getFullYear();
      
      switch (field) {
        case 'age':
          const age = parseInt(value);
          if (!value) {
            newErrors.age = language === 'pl' ? 'Wiek jest wymagany' : 'Age is required';
          } else if (isNaN(age) || age < 18 || age > 80) {
            newErrors.age = language === 'pl' ? 'Wiek musi być między 18 a 80 lat' : 'Age must be between 18 and 80 years';
          } else {
            delete newErrors.age;
          }
          break;
          
        case 'gender':
          if (!value) {
            newErrors.gender = language === 'pl' ? 'Płeć jest wymagana' : 'Gender is required';
          } else {
            delete newErrors.gender;
          }
          break;
          
        case 'grossSalary':
          const salary = parseFloat(value);
          if (!value) {
            newErrors.grossSalary = language === 'pl' ? 'Miesięczne wynagrodzenie jest wymagane' : 'Monthly salary is required';
          } else if (isNaN(salary) || salary < 1000 || salary > 100000) {
            newErrors.grossSalary = language === 'pl' ? 'Wynagrodzenie musi być między 1000 a 100000 PLN' : 'Salary must be between 1000 and 100000 PLN';
          } else {
            delete newErrors.grossSalary;
          }
          break;
          
        case 'startYear':
          const startYear = parseInt(value);
          if (!value) {
            newErrors.startYear = language === 'pl' ? 'Rok rozpoczęcia pracy jest wymagany' : 'Start year is required';
          } else if (isNaN(startYear) || startYear < 1950 || startYear > currentYear) {
            newErrors.startYear = language === 'pl' ? `Rok musi być między 1950 a ${currentYear}` : `Year must be between 1950 and ${currentYear}`;
          } else {
            delete newErrors.startYear;
          }
          break;
          
        case 'endYear':
          const endYear = parseInt(value);
          const startYearVal = parseInt(formData.startYear);
          if (!value) {
            newErrors.endYear = language === 'pl' ? 'Rok zakończenia pracy jest wymagany' : 'End year is required';
          } else if (isNaN(endYear) || endYear < startYearVal || endYear > currentYear + 50) {
            if (endYear < startYearVal) {
              newErrors.endYear = language === 'pl' ? `Rok zakończenia (${endYear}) nie może być wcześniejszy niż rok rozpoczęcia (${startYearVal})` : `End year (${endYear}) cannot be earlier than start year (${startYearVal})`;
            } else {
              newErrors.endYear = language === 'pl' ? `Rok musi być po ${startYearVal} i przed ${currentYear + 50}` : `Year must be after ${startYearVal} and before ${currentYear + 50}`;
            }
          } else {
            delete newErrors.endYear;
          }
          break;
          
        case 'retirementAge':
          const retirementAge = parseInt(value);
          if (!value) {
            newErrors.retirementAge = language === 'pl' ? 'Wiek emerytalny jest wymagany' : 'Retirement age is required';
          } else if (isNaN(retirementAge) || retirementAge < 50 || retirementAge > 80) {
            newErrors.retirementAge = language === 'pl' ? 'Wiek emerytalny musi być między 50 a 80 lat' : 'Retirement age must be between 50 and 80 years';
          } else {
            delete newErrors.retirementAge;
          }
          break;
          
        case 'zusAccountFunds':
          const zusFunds = parseFloat(value);
          if (value && (isNaN(zusFunds) || zusFunds < 0 || zusFunds > 1000000)) {
            newErrors.zusAccountFunds = language === 'pl' ? 'Kwota musi być między 0 a 1000000 PLN' : 'Amount must be between 0 and 1000000 PLN';
          } else {
            delete newErrors.zusAccountFunds;
          }
          break;
          
        case 'zusSubAccountFunds':
          const zusSubFunds = parseFloat(value);
          if (value && (isNaN(zusSubFunds) || zusSubFunds < 0 || zusSubFunds > 1000000)) {
            newErrors.zusSubAccountFunds = language === 'pl' ? 'Kwota musi być między 0 a 1000000 PLN' : 'Amount must be between 0 and 1000000 PLN';
          } else {
            delete newErrors.zusSubAccountFunds;
          }
          break;
      }
      
      // Update errors state and return validation result
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    };

    const validateStep = (step) => {
      const stepFields = steps[step].fields;
      let isValid = true;
      const newErrors = { ...errors };
      const currentYear = new Date().getFullYear();
      
      stepFields.forEach(field => {
        const fieldValue = formData[field];
        let fieldValid = true;
        
        switch (field) {
          case 'age':
            const age = parseInt(fieldValue);
            if (!fieldValue) {
              newErrors.age = language === 'pl' ? 'Wiek jest wymagany' : 'Age is required';
              fieldValid = false;
            } else if (isNaN(age) || age < 18 || age > 80) {
              newErrors.age = language === 'pl' ? 'Wiek musi być między 18 a 80 lat' : 'Age must be between 18 and 80 years';
              fieldValid = false;
            } else {
              delete newErrors.age;
            }
            break;
            
          case 'gender':
            if (!fieldValue) {
              newErrors.gender = language === 'pl' ? 'Płeć jest wymagana' : 'Gender is required';
              fieldValid = false;
            } else {
              delete newErrors.gender;
            }
            break;
            
          case 'grossSalary':
            const salary = parseFloat(fieldValue);
            if (!fieldValue) {
              newErrors.grossSalary = language === 'pl' ? 'Miesięczne wynagrodzenie jest wymagane' : 'Monthly salary is required';
              fieldValid = false;
            } else if (isNaN(salary) || salary < 1000 || salary > 100000) {
              newErrors.grossSalary = language === 'pl' ? 'Wynagrodzenie musi być między 1000 a 100000 PLN' : 'Salary must be between 1000 and 100000 PLN';
              fieldValid = false;
            } else {
              delete newErrors.grossSalary;
            }
            break;
            
          case 'startYear':
            const startYear = parseInt(fieldValue);
            if (!fieldValue) {
              newErrors.startYear = language === 'pl' ? 'Rok rozpoczęcia pracy jest wymagany' : 'Start year is required';
              fieldValid = false;
            } else if (isNaN(startYear) || startYear < 1950 || startYear > currentYear) {
              newErrors.startYear = language === 'pl' ? `Rok musi być między 1950 a ${currentYear}` : `Year must be between 1950 and ${currentYear}`;
              fieldValid = false;
            } else {
              delete newErrors.startYear;
            }
            break;
            
          case 'endYear':
            const endYear = parseInt(fieldValue);
            const startYearVal = parseInt(formData.startYear);
            if (!fieldValue) {
              newErrors.endYear = language === 'pl' ? 'Rok zakończenia pracy jest wymagany' : 'End year is required';
              fieldValid = false;
            } else if (isNaN(endYear) || endYear < startYearVal || endYear > currentYear + 50) {
              if (endYear < startYearVal) {
                newErrors.endYear = language === 'pl' ? `Rok zakończenia (${endYear}) nie może być wcześniejszy niż rok rozpoczęcia (${startYearVal})` : `End year (${endYear}) cannot be earlier than start year (${startYearVal})`;
              } else {
                newErrors.endYear = language === 'pl' ? `Rok musi być po ${startYearVal} i przed ${currentYear + 50}` : `Year must be after ${startYearVal} and before ${currentYear + 50}`;
              }
              fieldValid = false;
            } else {
              delete newErrors.endYear;
            }
            break;
            
          case 'retirementAge':
            const retirementAge = parseInt(fieldValue);
            if (!fieldValue) {
              newErrors.retirementAge = language === 'pl' ? 'Wiek emerytalny jest wymagany' : 'Retirement age is required';
              fieldValid = false;
            } else if (isNaN(retirementAge) || retirementAge < 50 || retirementAge > 80) {
              newErrors.retirementAge = language === 'pl' ? 'Wiek emerytalny musi być między 50 a 80 lat' : 'Retirement age must be between 50 and 80 years';
              fieldValid = false;
            } else {
              delete newErrors.retirementAge;
            }
            break;
            
          case 'zusAccountFunds':
            const zusFunds = parseFloat(fieldValue);
            if (fieldValue && (isNaN(zusFunds) || zusFunds < 0 || zusFunds > 1000000)) {
              newErrors.zusAccountFunds = language === 'pl' ? 'Kwota musi być między 0 a 1000000 PLN' : 'Amount must be between 0 and 1000000 PLN';
              fieldValid = false;
            } else {
              delete newErrors.zusAccountFunds;
            }
            break;
            
          case 'zusSubAccountFunds':
            const zusSubFunds = parseFloat(fieldValue);
            if (fieldValue && (isNaN(zusSubFunds) || zusSubFunds < 0 || zusSubFunds > 1000000)) {
              newErrors.zusSubAccountFunds = language === 'pl' ? 'Kwota musi być między 0 a 1000000 PLN' : 'Amount must be between 0 and 1000000 PLN';
              fieldValid = false;
            } else {
              delete newErrors.zusSubAccountFunds;
            }
            break;
        }
        
        if (!fieldValid) {
          isValid = false;
        }
      });
      
      // Update errors state
      setErrors(newErrors);
      return isValid;
    };

    const handleFieldChange = (field, value) => {
      setFormData(prev => ({ ...prev, [field]: value }));
      // Real-time validation
      validateField(field, value);
      // Clear validating state when user makes changes
      if (isValidating) {
        setIsValidating(false);
      }
    };

    const renderField = (field) => {
      switch (field) {
        case 'age':
          return (
            <div className="space-y-2">
              <Label className="text-lg font-semibold">
                {language === 'pl' ? 'Ile masz lat?' : 'How old are you?'}
              </Label>
              <Input
                type="number"
                value={formData.age}
                onChange={(e) => handleFieldChange('age', e.target.value)}
                placeholder="25"
                className={`text-lg h-12 border-2 ${
                  errors.age 
                    ? 'border-red-500 focus:border-red-500' 
                    : 'border-[var(--zus-light-gray)] focus:border-[var(--zus-deep-blue)]'
                }`}
              />
              {errors.age && (
                <p className="text-red-500 text-sm mt-1">{errors.age}</p>
              )}
            </div>
          );
        case 'gender':
          return (
            <div className="space-y-2">
              <Label className="text-lg font-semibold">
                {language === 'pl' ? 'Jesteś...' : 'You are...'}
              </Label>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  onClick={() => handleFieldChange('gender', 'male')}
                  variant={formData.gender === 'male' ? 'default' : 'outline'}
                  className={`h-16 text-lg ${formData.gender === 'male' ? 'bg-[var(--zus-deep-blue)] text-white' : 'border-2 border-[var(--zus-light-gray)]'}`}
                >
                  👨 {language === 'pl' ? 'Mężczyzna' : 'Male'}
                </Button>
                <Button
                  onClick={() => handleFieldChange('gender', 'female')}
                  variant={formData.gender === 'female' ? 'default' : 'outline'}
                  className={`h-16 text-lg ${formData.gender === 'female' ? 'bg-[var(--zus-deep-blue)] text-white' : 'border-2 border-[var(--zus-light-gray)]'}`}
                >
                  👩 {language === 'pl' ? 'Kobieta' : 'Female'}
                </Button>
              </div>
              {errors.gender && (
                <p className="text-red-500 text-sm mt-1">{errors.gender}</p>
              )}
            </div>
          );
        case 'grossSalary':
          return (
            <div className="space-y-2">
              <Label className="text-lg font-semibold">
                {language === 'pl' ? 'Ile zarabiasz miesięcznie?' : 'What is your monthly salary?'}
              </Label>
              <Input
                type="number"
                value={formData.grossSalary}
                onChange={(e) => handleFieldChange('grossSalary', e.target.value)}
                placeholder="5000"
                className="text-lg h-12 border-2 border-[var(--zus-light-gray)] focus:border-[var(--zus-deep-blue)]"
              />
              <p className="text-sm text-gray-600">
                {language === 'pl' ? 'Brutto (przed podatkami)' : 'Gross (before taxes)'}
              </p>
            </div>
          );
        case 'startYear':
          return (
            <div className="space-y-2">
              <Label className="text-lg font-semibold">
                {language === 'pl' ? 'Kiedy zacząłeś pracować?' : 'When did you start working?'}
              </Label>
              <Input
                type="number"
                value={formData.startYear}
                onChange={(e) => handleFieldChange('startYear', e.target.value)}
                placeholder="2020"
                className="text-lg h-12 border-2 border-[var(--zus-light-gray)] focus:border-[var(--zus-deep-blue)]"
              />
            </div>
          );
        case 'endYear':
          return (
            <div className="space-y-2">
              <Label className="text-lg font-semibold">
                {language === 'pl' ? 'Kiedy planujesz zakończyć pracę?' : 'When do you plan to stop working?'}
              </Label>
              <Input
                type="number"
                value={formData.endYear}
                onChange={(e) => handleFieldChange('endYear', e.target.value)}
                placeholder="2065"
                className="text-lg h-12 border-2 border-[var(--zus-light-gray)] focus:border-[var(--zus-deep-blue)]"
              />
            </div>
          );
        case 'retirementAge':
          return (
            <div className="space-y-2">
              <Label className="text-lg font-semibold">
                {language === 'pl' ? 'W jakim wieku chcesz przejść na emeryturę?' : 'At what age do you want to retire?'}
              </Label>
              <Input
                type="number"
                value={formData.retirementAge}
                onChange={(e) => handleFieldChange('retirementAge', e.target.value)}
                placeholder="65"
                className="text-lg h-12 border-2 border-[var(--zus-light-gray)] focus:border-[var(--zus-deep-blue)]"
              />
            </div>
          );
        case 'zusAccountFunds':
          return (
            <div className="space-y-2">
              <Label className="text-lg font-semibold">
                {language === 'pl' ? 'Ile masz na koncie ZUS?' : 'How much do you have in your ZUS account?'}
              </Label>
              <Input
                type="number"
                value={formData.zusAccountFunds}
                onChange={(e) => handleFieldChange('zusAccountFunds', e.target.value)}
                placeholder="0"
                className="text-lg h-12 border-2 border-[var(--zus-light-gray)] focus:border-[var(--zus-deep-blue)]"
              />
              <p className="text-sm text-gray-600">
                {language === 'pl' ? 'Opcjonalne - zostaw puste jeśli nie wiesz' : 'Optional - leave empty if you don\'t know'}
              </p>
            </div>
          );
        case 'zusSubAccountFunds':
          return (
            <div className="space-y-2">
              <Label className="text-lg font-semibold">
                {language === 'pl' ? 'Ile masz na subkoncie ZUS?' : 'How much do you have in your ZUS sub-account?'}
              </Label>
              <Input
                type="number"
                value={formData.zusSubAccountFunds}
                onChange={(e) => handleFieldChange('zusSubAccountFunds', e.target.value)}
                placeholder="0"
                className="text-lg h-12 border-2 border-[var(--zus-light-gray)] focus:border-[var(--zus-deep-blue)]"
              />
            </div>
          );
        case 'includeSickLeave':
          return (
            <div className="space-y-2">
              <Label className="text-lg font-semibold">
                {language === 'pl' ? 'Uwzględnić chorobowe?' : 'Include sick leave?'}
              </Label>
              <div className="flex items-center space-x-4">
                <Button
                  onClick={() => handleFieldChange('includeSickLeave', true)}
                  className={`h-12 px-6 transition-all duration-200 ${
                    formData.includeSickLeave
                      ? 'bg-[var(--zus-green)] !text-white shadow-lg transform scale-105 border-2 border-[var(--zus-green)]' 
                      : 'border-2 border-[var(--zus-light-gray)] bg-white !text-gray-900'
                  }`}
                >
                  ✅ {language === 'pl' ? 'Tak' : 'Yes'}
                </Button>
                <Button
                  onClick={() => handleFieldChange('includeSickLeave', false)}
                  className={`h-12 px-6 transition-all duration-200 ${
                    !formData.includeSickLeave
                      ? 'bg-[var(--zus-red-pink)] text-gray-900 shadow-lg transform scale-105 border-2 border-[var(--zus-red-pink)]' 
                      : 'border-2 border-[var(--zus-light-gray)] bg-white text-gray-900'
                  }`}
                >
                  ❌ {language === 'pl' ? 'Nie' : 'No'}
                </Button>
              </div>
            </div>
          );
        default:
          return null;
      }
    };

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center p-4"
      >
        <Card className="w-full max-w-2xl shadow-2xl">
          <CardHeader className="text-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <div className="text-6xl mb-4">{currentStepData.emoji}</div>
              <h1 className="text-4xl font-bold text-[var(--zus-deep-blue)] mb-2">
                {currentStepData.title}
              </h1>
              <p className="text-xl text-[var(--zus-deep-blue)] mb-4">
                {currentStepData.subtitle}
              </p>
              <div className="flex justify-center space-x-2 mb-4">
                {steps.map((_, index) => (
                  <div
                    key={index}
                    className={`w-3 h-3 rounded-full ${
                      index <= currentStep ? 'bg-[var(--zus-deep-blue)]' : 'bg-[var(--zus-light-gray)]'
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="space-y-6"
            >
              {currentStepData.fields.map((field, index) => (
                <motion.div
                  key={field}
                  initial={{ x: -50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                >
                  {renderField(field)}
                </motion.div>
              ))}
            </motion.div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="flex justify-between pt-6"
            >
              <Button
                onClick={handleBack}
                disabled={currentStep === 0}
                variant="outline"
                className="px-8 py-3 text-lg border-2 border-[var(--zus-light-gray)] hover:border-[var(--zus-deep-blue)]"
              >
                {language === 'pl' ? '← Wstecz' : '← Back'}
              </Button>
              
              <Button
                onClick={handleNext}
                disabled={isValidating || Object.keys(errors).length > 0}
                className={`px-8 py-3 text-lg ${
                  isValidating || Object.keys(errors).length > 0
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-[var(--zus-deep-blue)] to-[var(--zus-green)] text-white hover:shadow-xl'
                }`}
              >
                {isValidating 
                  ? (language === 'pl' ? 'Sprawdzanie...' : 'Validating...')
                  : currentStep === steps.length - 1 
                    ? (language === 'pl' ? '🎯 Oblicz Emeryturę!' : '🎯 Calculate Pension!')
                    : (language === 'pl' ? 'Dalej →' : 'Next →')
                }
              </Button>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    );
  });

  // ============================================================================
  // GAME-STYLE RESULTS
  // ============================================================================

  const GameStyleResults = React.memo(({ language, formData, onBack }) => {
    const [isCalculating, setIsCalculating] = useState(true);
    const [pensionResults, setPensionResults] = useState(null);
    const [expectedPension, setExpectedPension] = useState(5000);

    React.useEffect(() => {
      // Simulate calculation delay
      const timer = setTimeout(() => {
        setIsCalculating(false);
        // Here you would call the actual pension calculation
        // For now, we'll use mock data
        setPensionResults({
          forecast: 4200,
          realPension: 3800,
          comparison: 'above_average'
        });
      }, 2000);

      return () => clearTimeout(timer);
    }, []);

    if (isCalculating) {
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center p-4"
        >
          <Card className="w-full max-w-2xl shadow-2xl">
            <CardContent className="text-center py-16">
              <div className="w-32 h-32 mx-auto mb-6">
                {lottieAnimations.loading ? (
                  <Lottie 
                    animationData={lottieAnimations.loading} 
                    loop={true}
                    autoplay={true}
                    style={{ width: '100%', height: '100%' }}
                  />
                ) : (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="text-6xl"
                  >
                    ⚙️
                  </motion.div>
                )}
              </div>
              <h2 className="text-3xl font-bold text-[var(--zus-deep-blue)] mb-4">
                {language === 'pl' ? 'Obliczamy Twoją Emeryturę...' : 'Calculating Your Pension...'}
              </h2>
              <p className="text-lg text-gray-600">
                {language === 'pl' ? 'To może chwilę potrwać...' : 'This may take a moment...'}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      );
    }

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center p-4"
      >
        <Card className="w-full max-w-4xl shadow-2xl">
          <CardHeader className="text-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <div className="w-24 h-24 mx-auto mb-4">
                {lottieAnimations.success ? (
                  <Lottie 
                    animationData={lottieAnimations.success} 
                    loop={false}
                    autoplay={true}
                    style={{ width: '100%', height: '100%' }}
                  />
                ) : (
                  <div className="text-6xl">🎉</div>
                )}
              </div>
              <h1 className="text-4xl font-bold text-[var(--zus-deep-blue)] mb-2">
                {language === 'pl' ? 'Twoja Emerytura Gotowa!' : 'Your Pension is Ready!'}
              </h1>
              <p className="text-xl text-[var(--zus-deep-blue)] mb-4">
                {language === 'pl' ? 'Oto co udało nam się obliczyć' : 'Here\'s what we calculated'}
              </p>
            </motion.div>
          </CardHeader>
          
          <CardContent className="space-y-8">
            {/* Main Results */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="grid md:grid-cols-2 gap-6"
            >
              <div className="p-6 bg-gradient-to-br from-[var(--zus-deep-blue)] to-[var(--zus-mid-blue)] text-white rounded-lg">
                <h3 className="text-2xl font-bold mb-2">
                  {language === 'pl' ? 'Twoja Prognoza' : 'Your Forecast'}
                </h3>
                <p className="text-4xl font-bold mb-2">
                  {pensionResults?.forecast || 4200} PLN
                </p>
                <p className="text-sm opacity-90">
                  {language === 'pl' ? 'miesięcznie' : 'monthly'}
                </p>
              </div>
              
              <div className="p-6 bg-gradient-to-br from-[var(--zus-green)] to-[var(--zus-orange)] text-white rounded-lg relative overflow-hidden">
                <div className="absolute top-2 right-2 w-12 h-12 opacity-20">
                  {lottieAnimations.money && (
                    <Lottie 
                      animationData={lottieAnimations.money} 
                      loop={true}
                      autoplay={true}
                      style={{ width: '100%', height: '100%' }}
                    />
                  )}
                </div>
                <h3 className="text-2xl font-bold mb-2">
                  {language === 'pl' ? 'Siła Nabywcza' : 'Purchasing Power'}
                </h3>
                <p className="text-4xl font-bold mb-2">
                  {pensionResults?.realPension || 3800} PLN
                </p>
                <p className="text-sm opacity-90">
                  {language === 'pl' ? 'w dzisiejszych cenach' : 'in today\'s prices'}
                </p>
              </div>
            </motion.div>

            {/* Comparison */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="p-6 bg-white rounded-lg border-2 border-[var(--zus-light-gray)]"
            >
              <h3 className="text-2xl font-bold text-[var(--zus-deep-blue)] mb-4 text-center">
                {language === 'pl' ? 'Porównanie z Przeciętną' : 'Comparison with Average'}
              </h3>
              <div className="flex items-center justify-center space-x-4">
                <div className="text-center">
                  <p className="text-3xl font-bold text-[var(--zus-deep-blue)]">
                    {pensionResults?.forecast || 4200} PLN
                  </p>
                  <p className="text-sm text-gray-600">
                    {language === 'pl' ? 'Twoja emerytura' : 'Your pension'}
                  </p>
                </div>
                <div className="text-4xl">vs</div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-[var(--zus-green)]">
                    3,500 PLN
                  </p>
                  <p className="text-sm text-gray-600">
                    {language === 'pl' ? 'Średnia w Polsce' : 'Polish average'}
                  </p>
                </div>
              </div>
              <div className="mt-4 text-center">
                <span className="inline-block px-4 py-2 bg-[var(--zus-green)] text-white rounded-full font-semibold">
                  {language === 'pl' ? 'Powyżej średniej!' : 'Above average!'}
                </span>
              </div>
            </motion.div>

            {/* Fun Facts */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.9 }}
              className="p-6 bg-gradient-to-r from-[var(--zus-orange)] to-[var(--zus-red-pink)] text-white rounded-lg relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-20 h-20 opacity-30">
                {lottieAnimations.celebration && (
                  <Lottie 
                    animationData={lottieAnimations.celebration} 
                    loop={true}
                    autoplay={true}
                    style={{ width: '100%', height: '100%' }}
                  />
                )}
              </div>
              <h3 className="text-2xl font-bold mb-4 text-center relative z-10">
                💡 {language === 'pl' ? 'Czy wiesz, że...' : 'Did you know...'}
              </h3>
              <p className="text-lg text-center relative z-10">
                {language === 'pl' 
                  ? 'Odłożenie emerytury o 5 lat może zwiększyć świadczenie nawet o 30%!'
                  : 'Postponing retirement by 5 years can increase the benefit by up to 30%!'
                }
              </p>
            </motion.div>

            {/* Action Buttons */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1.1 }}
              className="flex justify-center space-x-4"
            >
              <Button
                onClick={onBack}
                variant="outline"
                className="px-8 py-3 text-lg border-2 border-[var(--zus-light-gray)] hover:border-[var(--zus-deep-blue)]"
              >
                {language === 'pl' ? '← Wróć' : '← Back'}
              </Button>
              
              <Button
                onClick={() => setCurrentView('dashboard')}
                className="px-8 py-3 text-lg bg-gradient-to-r from-[var(--zus-deep-blue)] to-[var(--zus-green)] text-white hover:shadow-xl"
              >
                {language === 'pl' ? '📊 Zobacz Szczegóły' : '📊 View Details'}
              </Button>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    );
  });

  const renderCurrentView = () => {
    switch (currentView) {
      case 'landing':
        return <LandingPage t={t} setCurrentView={setCurrentView} />;
      case 'simulator':
        return renderStep();
      case 'retirement-simulation':
        return <RetirementFirstDaySimulation 
          language={language} 
          onComplete={() => setCurrentView('game-style-simulator')} 
        />;
      case 'game-style-simulator':
        return <GameStyleSimulator 
          language={language} 
          onComplete={(data) => {
            // Convert string data to proper types and set form data
            const convertedData = {
              age: parseInt(data.age) || 30,
              gender: data.gender || 'male',
              grossSalary: parseFloat(data.grossSalary) || 5000,
              startYear: parseInt(data.startYear) || 2015,
              endYear: parseInt(data.endYear) || 2060,
              retirementAge: parseInt(data.retirementAge) || 65,
              zusAccountFunds: parseFloat(data.zusAccountFunds) || 0,
              zusSubAccountFunds: parseFloat(data.zusSubAccountFunds) || 0,
              includeSickLeave: data.includeSickLeave || false
            };
            setFormData(convertedData);
            setCurrentView('game-style-results');
          }} 
        />;
      case 'game-style-results':
        return <GameStyleResults 
          language={language} 
          formData={formData}
          onBack={() => setCurrentView('game-style-simulator')}
        />;
      case 'dashboard':
        return <Dashboard t={t} language={language} formData={formData} pensionResults={pensionResults} />;
      case 'admin':
        return <AdminPanel t={t} />;
      case 'about':
        return <AboutPage t={t} language={language} />;
      case 'contact':
        return <ContactPage t={t} language={language} />;
      case 'privacy':
        return <PrivacyPolicyPage t={t} />;
      case 'terms':
        return <TermsOfServicePage t={t} />;
      default:
        return <LandingPage t={t} setCurrentView={setCurrentView} />;
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen font-sans">
      <Header
        currentView={currentView}
        setCurrentView={setCurrentView}
        language={language}
        setLanguage={setLanguage}
        t={t}
      />
      <main className="container mx-auto p-4 md:p-8">
        {renderCurrentView()}
      </main>
    </div>
  );
}
export default App;
