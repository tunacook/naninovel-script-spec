import {
  isExtNani,
  trimAuthor,
  trimBracket,
  trimBrTag,
  trimFgTag,
  trimSquareBrackets,
  trimRuby,
  isCommandLine,
  isLabelLine,
  isCommentLine,
  labelName,
  splitCommandArgs,
  parseCommand,
  namedArg,
  namelessArg,
} from "../src/naninovel";

describe("trimAuthor test", () => {
  test("セリフの場合は話者IDを除外して返す", async () => {
    const lineContent = "レイチェル: んー……それはそうなんだけどさ。";
    const res = trimAuthor(lineContent);
    expect(res).toBe("んー……それはそうなんだけどさ。");
  });

  test("セリフでない文章の場合はそのまま返す", async () => {
    const lineContent = "んー……それはそうなんだけどさ。";
    const res = trimAuthor(lineContent);
    expect(res).toBe("んー……それはそうなんだけどさ。");
  });
});

describe("isExtNani test", () => {
  test(".naniのファイルパスが渡された", async () => {
    const filePath = "hoge/huga.nani";
    const res = isExtNani(filePath);
    expect(res).toBe(true);
  });

  test(".txtのファイルパスが渡された", async () => {
    const filePath = "hoge/huga.txt";
    const res = isExtNani(filePath);
    expect(res).toBe(false);
  });

  test("ディレクトリパスが渡された", async () => {
    const filePath = "hoge/huga";
    const res = isExtNani(filePath);
    expect(res).toBe(false);
  });
});

describe("trimBracket test", () => {
  test("<br>をトリミングする", async () => {
    const res = trimBracket("<br>");
    expect(res).toBe("");
  });
});

describe("trimBrTag test", () => {
  test("<br>をトリミングする", async () => {
    const res = trimBrTag("<br>");
    expect(res).toBe("");
  });

  test("他のタグは残す", async () => {
    const res = trimBrTag("テキスト<span>重要</span><br>続き");
    expect(res).toBe("テキスト<span>重要</span>続き");
  });
});

describe("trimFgTag test", () => {
  test('<fg="1011_001">目眩</fg>をトリミングする', async () => {
    const res = trimFgTag('<fg="1011_001">目眩</fg>');
    expect(res).toBe("目眩");
  });

  test("複数のfgタグをトリミングする", async () => {
    const res = trimFgTag(
      'テキスト<fg="color1">重要</fg>な<fg="color2">部分</fg>です',
    );
    expect(res).toBe("テキスト重要な部分です");
  });

  test("fgタグが含まれていない場合はそのまま返す", async () => {
    const res = trimFgTag("普通のテキストです");
    expect(res).toBe("普通のテキストです");
  });
});

describe("trimSquareBrackets test", () => {
  test("[br]をトリミングする", async () => {
    const res = trimSquareBrackets("[br]");
    expect(res).toBe("");
  });
});

describe("trimRuby test", () => {
  test("rubyタグをトリミングする", async () => {
    const res = trimRuby('<ruby="・">彼</ruby><ruby="・">女</ruby>');
    expect(res).toBe("彼・女・");
  });
});

describe("行の種別 test", () => {
  test("コマンド行", () => {
    expect(isCommandLine("@back roof_001")).toBe(true);
    expect(isCommandLine("    @stopBgm")).toBe(true);
    expect(isCommandLine("レイチェル: @じゃない")).toBe(false);
  });

  test("ラベル行", () => {
    expect(isLabelLine("# LEVEL_foo_RETURN")).toBe(true);
    expect(isLabelLine("  #start")).toBe(true);
    expect(isLabelLine("@goto #start")).toBe(false);
  });

  test("コメント行", () => {
    expect(isCommentLine("; lint-disable-next-line vignette")).toBe(true);
    expect(isCommentLine("  ;コメント")).toBe(true);
    expect(isCommentLine("地の文。")).toBe(false);
  });
});

describe("labelName test", () => {
  test("ラベル名を返す", () => {
    expect(labelName("# LEVEL_foo_RETURN")).toBe("LEVEL_foo_RETURN");
    expect(labelName("  #start  ")).toBe("start");
  });

  test("ラベル行でなければ null", () => {
    expect(labelName("@goto #start")).toBeNull();
  });
});

describe("splitCommandArgs test", () => {
  test("空白で区切る", () => {
    expect(splitCommandArgs("roof_001  time:0 !wait")).toEqual([
      "roof_001",
      "time:0",
      "!wait",
    ]);
  });

  test('"..." と {...} の中の空白では区切らない', () => {
    expect(
      splitCommandArgs('"選択肢 その一" goto:#a if:{a == 1 && b}'),
    ).toEqual(['"選択肢 その一"', "goto:#a", "if:{a == 1 && b}"]);
  });

  test("空文字なら空配列", () => {
    expect(splitCommandArgs("")).toEqual([]);
  });
});

describe("parseCommand test", () => {
  test("コマンド名を小文字にして引数と分ける", () => {
    expect(
      parseCommand("  @Camera set:VignetteWhiteController.true time:0 !wait"),
    ).toEqual({
      name: "camera",
      args: ["set:VignetteWhiteController.true", "time:0", "!wait"],
    });
  });

  test("引数のないコマンド", () => {
    expect(parseCommand("@stopBgm")).toEqual({ name: "stopbgm", args: [] });
  });

  test("コマンド行でなければ null", () => {
    expect(parseCommand("レイチェル: こんにちは。")).toBeNull();
    expect(parseCommand("; @back black")).toBeNull();
  });
});

describe("namedArg test", () => {
  const command = { name: "back", args: ["roof_001", "Time:0", "id:Still"] };

  test("引数名は大文字・小文字を区別しない", () => {
    expect(namedArg(command, "time")).toBe("0");
    expect(namedArg(command, "ID")).toBe("Still");
  });

  test("なければ null", () => {
    expect(namedArg(command, "visible")).toBeNull();
  });
});

describe("namelessArg test", () => {
  test("最初の引数を返す", () => {
    expect(
      namelessArg({ name: "back", args: ["roof_001.DropFade", "time:1"] }),
    ).toBe("roof_001.DropFade");
  });

  test("最初の引数が名前付き・フラグなら null", () => {
    expect(namelessArg({ name: "camera", args: ["set:A.true"] })).toBeNull();
    expect(namelessArg({ name: "back", args: ["!wait"] })).toBeNull();
    expect(namelessArg({ name: "back", args: ["wait!"] })).toBeNull();
    expect(namelessArg({ name: "stopbgm", args: [] })).toBeNull();
  });
});
