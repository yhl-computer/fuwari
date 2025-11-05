import { getCollection } from "astro:content";
import cncut from "cncut";
import sanitizeHtml from "sanitize-html";
import MarkdownIt from "markdown-it";

const parser = new MarkdownIt();
const cutter = cncut();

// 去除HTML标签和Markdown格式
function cleanContent(content: string): string {
  // 先将Markdown转换为HTML
  const html = parser.render(content);
  // 去除HTML标签
  const text = sanitizeHtml(html, { allowedTags: [] });
  // 去除多余的空格和换行
  return text.replace(/\s+/g, " ").trim();
}

// 分词并统计词频
export async function getWordFrequency(): Promise<{ word: string; count: number }[]> {
  const allBlogPosts = await getCollection("posts", ({ data }) => {
    return import.meta.env.PROD ? data.draft !== true : true;
  });

  const wordCount: { [key: string]: number } = {};

  for (const post of allBlogPosts) {
    const content = typeof post.body === "string" ? post.body : String(post.body || "");
    const cleanedContent = cleanContent(content);
    
    // 分词
    const words = cutter.cut(cleanedContent);
    
    // 统计词频
    for (const word of words) {
      // 过滤掉长度小于2的词
      if (word.length < 2) continue;
      
      if (wordCount[word]) {
        wordCount[word]++;
      } else {
        wordCount[word] = 1;
      }
    }
  }

  // 转换为数组并按词频排序
  const wordFrequency = Object.entries(wordCount)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    // 只保留前100个词
    .slice(0, 100);

  return wordFrequency;
}