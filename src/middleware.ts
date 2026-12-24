import { defineMiddleware } from 'astro:middleware';
import { loadDefaultJapaneseParser } from 'budoux';

const parser = loadDefaultJapaneseParser();

// Corrections to the parser: a long name it keeps whole, award names, and phrases it cuts in the wrong place.
const phrases = (text: string) =>
  parser
    .parse(text)
    .join('<wbr>')
    .replaceAll('東京学園中等部', '東京学園<wbr>中等部')
    .replaceAll('参画プロジェクトメンバー', '参画<wbr>プロジェクト<wbr>メンバー')
    .replaceAll('東京都クリエイティブ賞', '東京都<wbr>クリエイティブ賞')
    .replaceAll('全国大会優秀賞受賞', '<wbr>全国大会<wbr>優秀賞<wbr>受賞')
    .replaceAll('アイデア提案書', 'アイデア<wbr>提案書')
    .replaceAll('と<wbr>して', 'として')
    .replaceAll('作る<wbr>会', '作る会');

// Browsers may break Japanese between any two characters. This marks the gaps between phrases with
// <wbr>, and `word-break: keep-all` in global.css stops lines from breaking anywhere else.
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  if (!response.headers.get('content-type')?.includes('text/html')) return response;

  const html = (await response.text()).replace(
    /<(script|style|title|svg)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->|<[^>]*>|[^<]+/g,
    (part) => (part[0] !== '<' && /[぀-ヿ一-鿿]/.test(part) ? phrases(part) : part)
  );
  return new Response(html, response);
});
