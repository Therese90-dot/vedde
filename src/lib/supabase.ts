import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

const hasUrl = Boolean(supabaseUrl);
const hasAnonKey = Boolean(supabaseAnonKey);
const hasPlaceholderKey =
  !supabaseAnonKey ||
  supabaseAnonKey.includes('lim_inn') ||
  supabaseAnonKey.includes('...');

function isValidSupabaseUrl(url: string | undefined) {
  if (!url) {
    return false;
  }

  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === 'https:' && parsedUrl.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

export const supabaseConfig = {
  hasUrl,
  hasAnonKey,
  hasPlaceholderKey,
  isValidUrl: isValidSupabaseUrl(supabaseUrl),
  urlHost: supabaseUrl ? new URL(supabaseUrl).host : null,
  anonKeyLength: supabaseAnonKey?.length ?? 0,
};

export const hasSupabaseConfig =
  supabaseConfig.hasUrl &&
  supabaseConfig.hasAnonKey &&
  supabaseConfig.isValidUrl &&
  !supabaseConfig.hasPlaceholderKey;

export const supabaseConfigError = !supabaseConfig.hasUrl
  ? 'VITE_SUPABASE_URL mangler i .env.local.'
  : !supabaseConfig.isValidUrl
    ? 'VITE_SUPABASE_URL er ikke en gyldig Supabase URL.'
    : !supabaseConfig.hasAnonKey
      ? 'VITE_SUPABASE_ANON_KEY mangler i .env.local.'
      : supabaseConfig.hasPlaceholderKey
        ? 'VITE_SUPABASE_ANON_KEY ser ut som en placeholder eller trunkert nøkkel.'
        : null;

if (import.meta.env.DEV) {
  console.info('[Supabase env]', {
    urlExists: supabaseConfig.hasUrl,
    urlHost: supabaseConfig.urlHost,
    anonKeyExists: supabaseConfig.hasAnonKey,
    anonKeyLength: supabaseConfig.anonKeyLength,
    ready: hasSupabaseConfig,
  });
}

export const supabase = hasSupabaseConfig && supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
