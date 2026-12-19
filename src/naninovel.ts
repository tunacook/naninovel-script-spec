import * as path from "path";

const ALLOWED_EXTENSIONS = [".nani"];

// https://naninovel.com/ja/guide/naninovel-scripts

/**
 * Naninovelのラベル構文であるかどうか
 * @param line
 */
export function isLabelLine(line: string): boolean {
  return line.trimStart().startsWith("#");
}

/**
 * Naninovelのスクリプト構文であるかどうか
 * @param line
 */
export function isCommandLine(line: string): boolean {
  return line.trimStart().startsWith("@");
}

/**
 * Naninovelのコメント構文であるかどうか
 * @param line
 */
export function isCommentLine(line: string): boolean {
  return line.trimStart().startsWith(";");
}

/**
 * ラベル行（`# name`）のラベル名を返す。ラベル行でなければ null
 * @param line
 */
export function labelName(line: string): string | null {
  if (!isLabelLine(line)) return null;
  return line.trim().slice(1).trim();
}

/** コマンド行を分けたもの */
export interface NaninovelCommand {
  /** コマンド名（`@` を除き、小文字にしたもの。Naninovel のコマンド名は大文字・小文字を区別しない） */
  name: string;
  /** 引数（空白で区切ったもの。`"..."` と `{...}` の中の空白では区切らない） */
  args: string[];
}

/**
 * コマンドの引数を空白で区切る。`"..."` と `{...}` の中の空白では区切らない
 * @param s `@command` より後ろの文字列
 */
export function splitCommandArgs(s: string): string[] {
  const tokens: string[] = [];
  let cur = "";
  let quote = false;
  let brace = 0;
  for (const ch of s) {
    if (ch === '"') quote = !quote;
    else if (!quote && ch === "{") brace++;
    else if (!quote && ch === "}") brace = Math.max(0, brace - 1);
    if (/\s/.test(ch) && !quote && brace === 0) {
      if (cur) tokens.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur) tokens.push(cur);
  return tokens;
}

/**
 * コマンド行（`@back roof_001 time:0 !wait`）をコマンド名と引数に分ける。コマンド行でなければ null
 * @param line
 */
export function parseCommand(line: string): NaninovelCommand | null {
  if (!isCommandLine(line)) return null;
  const m = line.trim().match(/^@(\S+)\s*(.*)$/);
  if (!m || m[1] === undefined) return null;
  return { name: m[1].toLowerCase(), args: splitCommandArgs(m[2] ?? "") };
}

/**
 * 名前付き引数（`time:0` の `0`）の値を返す。引数名は大文字・小文字を区別しない。なければ null
 * @param command
 * @param key 引数名（`time` など）
 */
export function namedArg(
  command: NaninovelCommand,
  key: string,
): string | null {
  const prefix = key.toLowerCase() + ":";
  const found = command.args.find((a) => a.toLowerCase().startsWith(prefix));
  return found === undefined ? null : found.slice(prefix.length);
}

/**
 * 名前なし引数（`@back roof_001` の `roof_001`）を返す。
 * 最初の引数が `name:value` や `!flag` / `flag!` の形なら名前なし引数はないので null
 * @param command
 */
export function namelessArg(command: NaninovelCommand): string | null {
  const first = command.args[0];
  if (first === undefined || /^\w+:/.test(first) || /^!\w+$|^\w+!$/.test(first))
    return null;
  return first;
}

export function isExtNani(fullPath: string): boolean {
  return ALLOWED_EXTENSIONS.includes(path.extname(fullPath).toLowerCase());
}

/**
 * セリフ構文の場合に話者IDを除外してセリフ文章だけを返す セリフ構文でない場合はなにもしない
 * @param line
 */
export function trimAuthor(line: string): string {
  const colonIndex = line.indexOf(":");
  if (colonIndex === -1) return line;
  return line.slice(colonIndex + 1).trim();
}

export function trimBracket(line: string): string {
  return line.replace(/<[^>]*>/g, "");
}

export function trimSquareBrackets(line: string): string {
  // /\[.*?\]/g は、[ から始まり ] で終わるまでのあらゆる文字列を
  // 「非貪欲（最短マッチ）*?」で検索し、見つかった部分を一括で削除します
  return line.replace(/\[.*?\]/g, "");
}

export function trimRuby(line: string): string {
  // 正規表現で <ruby="...">...</ruby> を検出
  // キャプチャ:
  //   group1 -> ルビ ("・"など)
  //   group2 -> タグ内の文字 ("彼"など)
  const regex = /<ruby="([^"]*)">(.*?)<\/ruby>/g;

  // 置換ロジック:
  //   - group2(ベース文字) + 改行 + group1(ルビ)
  return line.replace(regex, (_match, rubyValue, baseText) => {
    // 好みに応じて結合の仕方を変えてOK
    // ここでは改行区切りにしている
    return `${baseText}${rubyValue}`;
  });
}

/**
 * <br>タグのみをトリミングする
 * @param line
 */
export function trimBrTag(line: string): string {
  return line.replace(/<br\s*\/?>/gi, "");
}

/**
 * <fg="...">...</fg>タグから中身のテキストのみを抽出する
 * @param line
 */
export function trimFgTag(line: string): string {
  return line.replace(/<fg="[^"]*">(.*?)<\/fg>/g, "$1");
}

/**
 * Naninovelの構文であるかどうか Naninovel構文であればスキップする
 */
export function isSkipNaninovelSyntax(line: string): boolean {
  if (isCommandLine(line)) return true;
  if (isCommentLine(line)) return true;
  return isLabelLine(line);
}
