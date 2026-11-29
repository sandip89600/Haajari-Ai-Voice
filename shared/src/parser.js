import { getBusinessDateIST, shiftBusinessDate } from './businessRules.js';

const DEVANAGARI_DIGITS = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const WORD_NUMBERS = [
  ['five thousand', 5000], ['पांच हजार', 5000], ['पाँच हजार', 5000], ['पाच हजार', 5000],
  ['two thousand', 2000], ['दो हजार', 2000], ['दोन हजार', 2000],
  ['one thousand', 1000], ['a thousand', 1000], ['एक हजार', 1000], ['हजार', 1000],
  ['five hundred', 500], ['पांच सौ', 500], ['पाँच सौ', 500], ['पाचशे', 500],
  ['four hundred', 400], ['चार सौ', 400], ['चारशे', 400],
  ['three hundred', 300], ['तीन सौ', 300], ['तीनशे', 300],
  ['two hundred', 200], ['दो सौ', 200], ['दोनशे', 200],
  ['one hundred', 100], ['एक सौ', 100], ['शंभर', 100], ['सौ', 100],
  ['fifty', 50], ['पचास', 50], ['पन्नास', 50],
];

/**
 * Normalize transcript: Devanagari digits to ASCII, lowercase, strip extra punctuation.
 */
export function normalizeTranscript(raw = '') {
  let text = String(raw).trim();
  text = text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] || ch);
  text = text.replace(/[“”"'’‘।.,!?]/g, ' ');
  text = text.replace(/\s+/g, ' ').trim().toLowerCase();
  return text;
}

/**
 * Extract integer rupees amount from normalized text.
 * Returns { amountPaise, invalidNegative }
 */
export function extractAmountPaise(normalizedText) {
  const negMatch = normalizedText.match(/-\s*(\d+)/);
  if (negMatch) {
    return { amountPaise: null, invalidNegative: true };
  }

  // Match digits near currency or standalone numbers (excluding dates like 2026)
  const numMatches = [...normalizedText.matchAll(/\b(\d{1,6})\b/g)].map((m) => Number(m[1]));
  const validNum = numMatches.find((n) => n > 0 && n < 1000000 && !(n >= 2020 && n <= 2035));
  if (validNum) {
    return { amountPaise: Math.round(validNum * 100), invalidNegative: false };
  }

  for (const [phrase, val] of WORD_NUMBERS) {
    if (normalizedText.includes(phrase)) {
      return { amountPaise: val * 100, invalidNegative: false };
    }
  }

  return { amountPaise: null, invalidNegative: false };
}

/**
 * Resolve business date from transcript (defaults to today in Asia/Kolkata).
 */
export function extractBusinessDate(normalizedText, today = getBusinessDateIST()) {
  if (
    normalizedText.includes('yesterday') ||
    normalizedText.includes('कल') ||
    normalizedText.includes('काल')
  ) {
    return shiftBusinessDate(today, -1);
  }
  return today;
}

/**
 * Match worker(s) within the active site.
 * Prefers full name match over partial first-name alias match.
 */
export function resolveWorkersInSite(normalizedText, siteWorkers = []) {
  const activeWorkers = siteWorkers.filter((w) => w.active !== false);

  // 1. Exact full name match
  const fullMatches = activeWorkers.filter((w) =>
    normalizedText.includes(w.name.toLowerCase())
  );
  if (fullMatches.length > 0) return fullMatches;

  // 2. Alias match (longest aliases first, avoiding single-word ambiguity if full alias matches)
  const matched = [];
  for (const w of activeWorkers) {
    const aliases = Array.isArray(w.aliases) ? w.aliases : [];
    const hit = aliases.some((alias) => {
      const a = alias.toLowerCase().trim();
      if (!a) return false;
      // Word boundary check for ASCII, substring for Devanagari
      if (/^[a-z0-9\s]+$/.test(a)) {
        const escaped = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(normalizedText);
      }
      return normalizedText.includes(a);
    });
    if (hit) matched.push(w);
  }
  return matched;
}

/**
 * Parse a voice/text command into a structured preview, read-only query, or clarification.
 * Never mutates state.
 */
export function parseCommand({ transcript, locale = 'hi-IN', siteId, workers = [], today = getBusinessDateIST(), selectedWorkerId = null }) {
  const normalized = normalizeTranscript(transcript);
  if (!normalized) {
    return {
      status: 'clarification',
      clarificationType: 'unclear_command',
      messageKey: 'voice.clarify.empty',
      transcript,
    };
  }

  const businessDate = extractBusinessDate(normalized, today);

  // 1. Check read-only attendance summary query
  const isSummaryQuery =
    /(कितने|किती|how many|count|summary|total)/.test(normalized) &&
    /(मजदूर|कामगार|workers|present|उपस्थित|हजर|attendance|हाजिरी|हजेरी)/.test(normalized);

  if (isSummaryQuery) {
    return {
      status: 'query',
      queryType: 'attendance_summary',
      siteId,
      date: businessDate,
      locale,
      transcript,
    };
  }

  // Resolve worker (either pre-selected from disambiguation or matched from text)
  const siteWorkers = workers.filter((w) => w.siteId === siteId && w.active !== false);
  let matchedWorkers = [];
  if (selectedWorkerId) {
    const found = siteWorkers.find((w) => w.id === selectedWorkerId);
    if (found) matchedWorkers = [found];
  }
  if (matchedWorkers.length === 0) {
    matchedWorkers = resolveWorkersInSite(normalized, siteWorkers);
  }

  // 2. Check read-only worker record / advance history query
  const isHistoryQuery =
    /(history|record|records|show|check|दिखाओ|दाखवा|बताओ|सांगा|हिस्ट्री)/.test(normalized) &&
    !/(lagao|लगाओ|लावा|mark|add|दर्ज|दिए|record करो)/.test(normalized);

  if (isHistoryQuery) {
    if (matchedWorkers.length === 0) {
      return {
        status: 'clarification',
        clarificationType: 'unknown_worker',
        messageKey: 'voice.clarify.unknownWorker',
        transcript,
      };
    }
    if (matchedWorkers.length > 1) {
      return {
        status: 'clarification',
        clarificationType: 'duplicate_worker',
        messageKey: 'voice.clarify.duplicateWorker',
        candidates: matchedWorkers.map((w) => ({
          id: w.id,
          name: w.name,
          profession: w.profession,
          dailyWagePaise: w.dailyWagePaise,
        })),
        transcript,
      };
    }
    return {
      status: 'query',
      queryType: 'worker_records',
      siteId,
      workerId: matchedWorkers[0].id,
      worker: matchedWorkers[0],
      date: businessDate,
      locale,
      transcript,
    };
  }

  // 3. Write intents: attendance and/or advance/wage_payment
  const actions = [];

  // Attendance intent detection
  const hasHalfDay = /(half day|half-day|हाफ डे|आधा दिन|अर्धा दिवस)/.test(normalized);
  const hasAbsent = /(absent|गैरहजर|अनुपस्थित|नहीं आया|नाही आला|छुट्टी)/.test(normalized);
  const hasPresent = /(present|हाजिरी|हजेरी|उपस्थित|हजर|aaya|आया|attendance)/.test(normalized);

  if (hasHalfDay) {
    actions.push({ type: 'attendance', status: 'half_day' });
  } else if (hasAbsent) {
    actions.push({ type: 'attendance', status: 'absent' });
  } else if (hasPresent) {
    actions.push({ type: 'attendance', status: 'present' });
  }

  // Payment/Advance intent detection
  const hasWagePayment = /(wage payment|pagaar|पगार|salary|वेतन|settlement)/.test(normalized);
  const hasAdvance = /(advance|एडवांस|अ‍ॅडव्हान्स|उचल|खर्ची|kharchi|rupees|रुपये|रुपए|₹|\brs\b)/.test(normalized);

  if (hasWagePayment || hasAdvance) {
    const { amountPaise, invalidNegative } = extractAmountPaise(normalized);
    if (invalidNegative || !amountPaise || amountPaise <= 0) {
      return {
        status: 'clarification',
        clarificationType: 'missing_amount',
        messageKey: invalidNegative ? 'voice.clarify.negativeAmount' : 'voice.clarify.missingAmount',
        transcript,
      };
    }
    actions.push({
      type: hasWagePayment ? 'wage_payment' : 'advance',
      amountPaise,
    });
  }

  if (actions.length === 0) {
    return {
      status: 'clarification',
      clarificationType: 'unclear_command',
      messageKey: 'voice.clarify.unclearCommand',
      transcript,
    };
  }

  // Worker resolution check
  if (matchedWorkers.length === 0) {
    return {
      status: 'clarification',
      clarificationType: 'unknown_worker',
      messageKey: 'voice.clarify.unknownWorker',
      transcript,
    };
  }

  if (matchedWorkers.length > 1) {
    return {
      status: 'clarification',
      clarificationType: 'duplicate_worker',
      messageKey: 'voice.clarify.duplicateWorker',
      candidates: matchedWorkers.map((w) => ({
        id: w.id,
        name: w.name,
        profession: w.profession,
        dailyWagePaise: w.dailyWagePaise,
      })),
      transcript,
    };
  }

  const worker = matchedWorkers[0];

  return {
    status: 'preview',
    command: {
      siteId,
      workerId: worker.id,
      date: businessDate,
      actions,
      source: 'voice',
      locale,
    },
    worker: {
      id: worker.id,
      name: worker.name,
      profession: worker.profession,
      dailyWagePaise: worker.dailyWagePaise,
    },
    transcript,
  };
}

/**
 * Parse explicit confirm / cancel phrases while preview is active.
 */
export function parseConfirmOrCancel(transcript = '') {
  const norm = normalizeTranscript(transcript);
  if (!norm) return null;
  if (/(cancel|discard|stop|no|रद्द|कैंसल|नहीं|नाही|नको)/.test(norm)) {
    return 'cancel';
  }
  if (/(confirm|save|yes|ok|okay|हाँ|हां|जी|कन्फर्म|सेव|हो|होय|पुष्टी)/.test(norm)) {
    return 'confirm';
  }
  return null;
}
