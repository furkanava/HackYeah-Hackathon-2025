import { useMemo } from 'react';
import { translations } from '../translations';

export const useTranslation = (language = 'pl') => {
  const t = useMemo(() => translations[language] || translations.pl, [language]);
  return { t };
};
