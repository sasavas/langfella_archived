import { environment } from '../../../environments/environment';

export const APP_CONSTANTS = {
  translation: {
    maxSelectionLength: environment.maxTranslationSelectionLength,
    targetLanguageCode: environment.defaultTargetLanguage,
    defaultSpeechLanguage: environment.defaultSpeechLanguage,
    maxLengthErrorMessage: `The selected translation content cannot be longer than ${environment.maxTranslationSelectionLength} characters.`,
    maxLengthInlineMessage: `The maximum character length for translation is ${environment.maxTranslationSelectionLength}.`,
  },
  words: {
    emptyListErrorMessage: 'Word list is empty.',
  },
} as const;

